import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { CppHttp, FakeSessionService } from '@cpp/core';
import { Observable, catchError, map, of } from 'rxjs';
import {
  AppConfig,
  ChatRequest,
  KbDocMeta,
  KnowledgeCatalog,
  StreamEvent
} from '../../shared/model/api.model';
import { fakeSessionHeaders } from '../http/fake-session-user';
import { apiErrorMessage } from '../utils/api-error';
import { readSseFrames } from '../utils/sse-frames';
import { RuntimeConfigService } from './runtime-config.service';

export type FetchFn = (input: string, init: RequestInit) => Promise<Response>;

/** The API turned the user away (401 not signed in, 403 not in an allowed group, 503 the access check is down): its message. */
export interface AccessRefusal {
  refused: string;
}

const ACCESS_STATUSES = [401, 403, 503];

const refusalOf = (err: unknown): AccessRefusal | null =>
  err instanceof HttpErrorResponse && ACCESS_STATUSES.includes(err.status)
    ? {
        refused: apiErrorMessage(
          err.status,
          typeof err.error === 'string' ? err.error : JSON.stringify(err.error ?? '')
        )
      }
    : null;

export const FETCH = new InjectionToken<FetchFn>('FETCH', {
  providedIn: 'root',
  factory: () => (input, init) => fetch(input, init)
});

// The API's own path. On the CPP front end it is called behind the environment's apiRoot (`/api`),
// which CppHttp puts in front of its calls and the fetch calls take from RuntimeConfigService.
export const API_ROOT = '/cpp-context-ai-assisted-business-analyst/api';

@Injectable({ providedIn: 'root' })
export class BaApiService {
  private readonly http = inject(CppHttp);
  private readonly fetch = inject(FETCH);
  private readonly fakeSession = inject(FakeSessionService, { optional: true });
  private readonly runtime = inject(RuntimeConfigService);

  knowledgeBase(): Observable<KbDocMeta[]> {
    return this.http
      .query<KnowledgeCatalog>({ url: `${API_ROOT}/kb`, requestType: 'application/json' })
      .pipe(
        map((catalog) => catalog?.docs ?? []),
        catchError(() => of([]))
      );
  }

  // A refusal is returned, not swallowed: without it the page shows empty settings and no reason
  // until the first question fails.
  config(): Observable<AppConfig | AccessRefusal | null> {
    return this.http
      .query<AppConfig>({ url: `${API_ROOT}/config`, requestType: 'application/json' })
      .pipe(catchError((err: unknown) => of(refusalOf(err))));
  }

  designPdf(design: Record<string, unknown>): Observable<ArrayBuffer> {
    return this.postForPdf(`${this.runtime.baseUrl}${API_ROOT}/designs/pdf`, { design });
  }

  conversationPdf(markdown: string): Observable<ArrayBuffer> {
    return this.postForPdf(`${this.runtime.baseUrl}${API_ROOT}/conversations/pdf`, { markdown });
  }

  // fetch, as for the chat: the fake-session header must be added by hand, and the body is a PDF.
  private postForPdf(url: string, body: unknown): Observable<ArrayBuffer> {
    return new Observable<ArrayBuffer>((subscriber) => {
      const abort = new AbortController();
      this.fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...fakeSessionHeaders(this.fakeSession) },
        body: JSON.stringify(body),
        signal: abort.signal
      })
        .then(async (res) => {
          if (!res.ok)
            throw new Error(apiErrorMessage(res.status, await res.text().catch(() => '')));
          subscriber.next(await res.arrayBuffer());
          subscriber.complete();
        })
        .catch((err: unknown) => {
          if (!abort.signal.aborted) subscriber.error(err);
        });
      return () => abort.abort();
    });
  }

  // fetch, not CppHttp or EventSource: CppHttp buffers the whole body and EventSource is GET-only.
  chat(request: ChatRequest): Observable<StreamEvent> {
    const body: ChatRequest = { messages: request.messages, depth: request.depth };
    if (request.persona) body.persona = request.persona;

    return new Observable<StreamEvent>((subscriber) => {
      const abort = new AbortController();

      const run = async (): Promise<void> => {
        const res = await this.fetch(`${this.runtime.baseUrl}${API_ROOT}/chat`, {
          method: 'POST',
          // fetch bypasses the HttpClient interceptors, so the simulated user is added here.
          headers: { 'Content-Type': 'application/json', ...fakeSessionHeaders(this.fakeSession) },
          body: JSON.stringify(body),
          signal: abort.signal
        });

        if (!res.ok || !res.body) {
          const text = await res.text().catch(() => '');
          subscriber.next({ type: 'error', message: apiErrorMessage(res.status, text) });
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let pending = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const { events, rest } = readSseFrames(pending + decoder.decode(value, { stream: true }));
          pending = rest;
          for (const event of events) {
            if (subscriber.closed) return;
            subscriber.next(event);
          }
        }
      };

      run().then(
        () => subscriber.complete(),
        (err: unknown) => {
          // An abort is the subscriber leaving (new session, newer question), not a failure.
          if (!abort.signal.aborted) subscriber.error(err);
        }
      );

      return () => abort.abort();
    });
  }
}
