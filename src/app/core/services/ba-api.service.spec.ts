import { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { CppHttp, FakeSessionService } from '@cpp/core';
import { firstValueFrom, lastValueFrom, of, throwError, toArray } from 'rxjs';
import { ChatRequest } from '../../shared/model/api.model';
import { BaApiService, FETCH, FetchFn } from './ba-api.service';
import { RuntimeConfigService } from './runtime-config.service';

const encoder = new TextEncoder();

const streamingResponse = (chunks: string[]): Response => {
  const stream = new NodeReadableStream<Uint8Array>({
    start: (controller) => {
      chunks.forEach((c) => controller.enqueue(encoder.encode(c)));
      controller.close();
    }
  });
  const res: Partial<Response> = {
    ok: true,
    status: 200,
    // jsdom has no ReadableStream; Node's is the same WHATWG stream under different typings.
    body: stream as unknown as ReadableStream<Uint8Array>,
    text: () => Promise.resolve('')
  };
  return res as Response;
};

const refusedResponse = (status: number, text: string): Response => {
  const res: Partial<Response> = {
    ok: false,
    status,
    body: null,
    text: () => Promise.resolve(text)
  };
  return res as Response;
};

const question: ChatRequest = {
  messages: [{ role: 'user', content: 'What does a results requirement touch?' }],
  depth: 'standard'
};

describe('BaApiService', () => {
  let query: jest.Mock;
  let fetchFn: jest.MockedFunction<FetchFn>;

  // apiRoot: the environment's, as RuntimeConfigService gives it ('' when there is no file).
  const setUp = (fakeSession?: FakeSessionService, apiRoot = ''): BaApiService => {
    query = jest.fn();
    fetchFn = jest.fn<Promise<Response>, Parameters<FetchFn>>();
    const runtime: Partial<RuntimeConfigService> = { baseUrl: apiRoot };
    const providers = [
      { provide: CppHttp, useValue: { query } },
      { provide: FETCH, useValue: fetchFn },
      { provide: RuntimeConfigService, useValue: runtime }
    ];
    TestBed.configureTestingModule({
      providers: fakeSession
        ? [...providers, { provide: FakeSessionService, useValue: fakeSession }]
        : providers
    });
    return TestBed.inject(BaApiService);
  };

  describe('knowledgeBase', () => {
    it("returns the catalogue docs from the API route's kb (CppHttp puts the apiRoot in front)", async () => {
      const api = setUp();
      const docs = [{ file: '05-results.md', title: 'Results', summary: 's' }];
      query.mockReturnValue(of({ docs }));

      await expect(firstValueFrom(api.knowledgeBase())).resolves.toEqual(docs);
      expect(query).toHaveBeenCalledWith({
        url: '/cpp-context-ai-assisted-business-analyst/api/kb',
        requestType: 'application/json'
      });
    });

    it('returns no docs when the catalogue cannot be loaded', async () => {
      const api = setUp();
      query.mockReturnValue(throwError(() => new Error('503')));
      await expect(firstValueFrom(api.knowledgeBase())).resolves.toEqual([]);
    });
  });

  describe('config', () => {
    it("returns the server config from the API route's config", async () => {
      const api = setUp();
      const config = {
        defaults: {
          answerModel: 'a',
          kbOnlyModel: 'k',
          routerModel: 'r',
          maxTokens: 1,
          maxToolIters: 2
        }
      };
      query.mockReturnValue(of(config));

      await expect(firstValueFrom(api.config())).resolves.toEqual(config);
      expect(query).toHaveBeenCalledWith({
        url: '/cpp-context-ai-assisted-business-analyst/api/config',
        requestType: 'application/json'
      });
    });

    it('returns null when the config cannot be loaded', async () => {
      const api = setUp();
      query.mockReturnValue(throwError(() => new Error('network down')));
      await expect(firstValueFrom(api.config())).resolves.toBeNull();
      query.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 500, error: { error: 'boom' } }))
      );
      await expect(firstValueFrom(api.config())).resolves.toBeNull();
    });

    it.each([401, 403, 503])(
      "returns the API's message when it turns the user away (%i)",
      async (status) => {
        const api = setUp();
        query.mockReturnValue(
          throwError(() => new HttpErrorResponse({ status, error: { error: `refused ${status}` } }))
        );
        await expect(firstValueFrom(api.config())).resolves.toEqual({
          refused: `refused ${status}`
        });
      }
    );
  });

  describe('designPdf', () => {
    it("posts the design to the API route's designs/pdf and returns the PDF", async () => {
      const api = setUp();
      const pdf = new Uint8Array([37, 80, 68, 70]).buffer;
      const res: Partial<Response> = {
        ok: true,
        status: 200,
        arrayBuffer: () => Promise.resolve(pdf)
      };
      fetchFn.mockResolvedValue(res as Response);

      await expect(firstValueFrom(api.designPdf({ title: 'T' }))).resolves.toBe(pdf);
      const [url, init] = fetchFn.mock.calls[0];
      expect(url).toBe('/cpp-context-ai-assisted-business-analyst/api/designs/pdf');
      expect(init.method).toBe('POST');
      expect(JSON.parse(init.body as string)).toEqual({ design: { title: 'T' } });
    });

    it("fails with the API's message when the design does not check", async () => {
      const api = setUp();
      fetchFn.mockResolvedValue(
        refusedResponse(
          422,
          JSON.stringify({ error: 'The design does not check against the PDK.' })
        )
      );
      await expect(firstValueFrom(api.designPdf({}))).rejects.toThrow(
        'The design does not check against the PDK.'
      );
    });
  });

  describe('conversationPdf', () => {
    it("posts the Markdown to the API route's conversations/pdf and returns the PDF", async () => {
      const api = setUp();
      const pdf = new Uint8Array([37, 80, 68, 70]).buffer;
      const res: Partial<Response> = {
        ok: true,
        status: 200,
        arrayBuffer: () => Promise.resolve(pdf)
      };
      fetchFn.mockResolvedValue(res as Response);

      await expect(firstValueFrom(api.conversationPdf('# Hi'))).resolves.toBe(pdf);
      const [url, init] = fetchFn.mock.calls[0];
      expect(url).toBe('/cpp-context-ai-assisted-business-analyst/api/conversations/pdf');
      expect(JSON.parse(init.body as string)).toEqual({ markdown: '# Hi' });
    });
  });

  describe('chat', () => {
    it('posts only the messages and depth when no persona is chosen', async () => {
      const api = setUp();
      fetchFn.mockResolvedValue(streamingResponse([]));

      await lastValueFrom(api.chat(question), { defaultValue: null });

      const [url, init] = fetchFn.mock.calls[0];
      expect(url).toBe('/cpp-context-ai-assisted-business-analyst/api/chat');
      expect(init.method).toBe('POST');
      expect(JSON.parse(String(init.body))).toEqual({
        messages: question.messages,
        depth: 'standard'
      });
      expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    });

    it("posts behind the environment's apiRoot on the CPP front end", async () => {
      const api = setUp(undefined, '/api');
      fetchFn.mockResolvedValue(streamingResponse([]));

      await lastValueFrom(api.chat(question), { defaultValue: null });

      expect(fetchFn.mock.calls[0][0]).toBe(
        '/api/cpp-context-ai-assisted-business-analyst/api/chat'
      );
    });

    it('sends the persona, and the simulated user in development', async () => {
      const session: Partial<FakeSessionService> = { getUserId: () => 'user-1' };
      const api = setUp(session as FakeSessionService);
      fetchFn.mockResolvedValue(streamingResponse([]));

      await lastValueFrom(api.chat({ ...question, persona: 'developer' }), { defaultValue: null });

      const [, init] = fetchFn.mock.calls[0];
      expect(JSON.parse(String(init.body))).toEqual({
        messages: question.messages,
        depth: 'standard',
        persona: 'developer'
      });
      expect(init.headers).toEqual({ 'Content-Type': 'application/json', CJSCPPUID: 'user-1' });
    });

    it('emits each event as it arrives, across chunk boundaries, then completes', async () => {
      const api = setUp();
      fetchFn.mockResolvedValue(
        streamingResponse([
          'data: {"type":"meta","selected":[],"routerReasoning":"r","tier":"kb-only"}\n\ndata: {"type":"del',
          'ta","text":"Hi"}\n\n: ping\n\n',
          'data: {"type":"done","usage":{"output_tokens":3}}\n\n'
        ])
      );

      const events = await lastValueFrom(api.chat(question).pipe(toArray()));

      expect(events.map((e) => e.type)).toEqual(['meta', 'delta', 'done']);
      expect(events[1]).toEqual({ type: 'delta', text: 'Hi' });
    });

    it("turns a refused request into one error event with the API's message", async () => {
      const api = setUp();
      fetchFn.mockResolvedValue(
        refusedResponse(403, '{"error":"You are not in an allowed group."}')
      );

      const events = await lastValueFrom(api.chat(question).pipe(toArray()));

      expect(events).toEqual([{ type: 'error', message: 'You are not in an allowed group.' }]);
    });

    it('errors on a network failure', async () => {
      const api = setUp();
      fetchFn.mockRejectedValue(new TypeError('Failed to fetch'));

      await expect(lastValueFrom(api.chat(question))).rejects.toThrow('Failed to fetch');
    });

    it('aborts the request when the subscriber leaves', async () => {
      const api = setUp();
      let signal: AbortSignal | null | undefined;
      fetchFn.mockImplementation((_url, init) => {
        signal = init.signal;
        return new Promise<Response>((_resolve, reject) =>
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError'))
          )
        );
      });
      const error = jest.fn();

      const subscription = api.chat(question).subscribe({ error });
      subscription.unsubscribe();
      await Promise.resolve();

      expect(signal?.aborted).toBe(true);
      expect(error).not.toHaveBeenCalled();
    });
  });
});
