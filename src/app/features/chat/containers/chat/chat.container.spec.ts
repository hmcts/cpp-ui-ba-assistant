import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { BaApiService } from '../../../../core/services/ba-api.service';
import { AppConfig, ChatRequest, StreamEvent } from '../../../../shared/model/api.model';
import { SampleQuestion } from '../../model/sample-question';
import { ChatContainer, SAMPLE_QUESTIONS } from './chat.container';

jest.mock('mermaid', () => ({
  __esModule: true,
  default: { initialize: jest.fn(), render: jest.fn().mockResolvedValue({ svg: '<svg></svg>' }) }
}));

const CONFIG: AppConfig = {
  provider: 'foundry-claude',
  defaults: { answerModel: 'a', kbOnlyModel: 'k', routerModel: 'r', maxTokens: 1, maxToolIters: 2 },
  personas: [
    { id: 'business-analyst', label: 'Business analyst', description: 'ba' },
    { id: 'developer', label: 'Developer', description: 'dev' }
  ],
  defaultPersona: 'business-analyst'
};

describe('ChatContainer', () => {
  let fixture: ComponentFixture<ChatContainer>;
  let requests: ChatRequest[];
  let stream: Subject<StreamEvent>;
  let host: HTMLElement;
  let designPdf: jest.Mock;
  let conversationPdf: Subject<ArrayBuffer>;

  const text = (): string => host.textContent?.replace(/\s+/g, ' ') ?? '';
  const exchanges = (): NodeListOf<Element> => host.querySelectorAll('conversation-exchange');
  const send = (event: StreamEvent): void => {
    stream.next(event);
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.clear();
    requests = [];
    designPdf = jest.fn(() => new Subject<ArrayBuffer>());
    conversationPdf = new Subject<ArrayBuffer>();
    const api: Partial<BaApiService> = {
      designPdf,
      conversationPdf: jest.fn(() => conversationPdf),
      config: () => of(CONFIG),
      knowledgeBase: () => of([]),
      chat: (request: ChatRequest) => {
        requests.push(request);
        stream = new Subject<StreamEvent>();
        return stream.asObservable();
      }
    };
    TestBed.configureTestingModule({ providers: [{ provide: BaApiService, useValue: api }] });
    jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    fixture = TestBed.createComponent(ChatContainer);
    fixture.detectChanges();
    host = fixture.nativeElement;
  });

  afterEach(() => jest.restoreAllMocks());

  it('offers sample questions and puts the one picked in the question box', () => {
    expect(host.querySelector('sample-questions')).not.toBeNull();
    (host.querySelector('sample-questions button') as HTMLButtonElement).click();
    expect(fixture.componentInstance.draft()).toBe(SAMPLE_QUESTIONS[0].text);
  });

  it('switches "Answer as" to the persona a sample question is written for', () => {
    const setPersona = jest.spyOn(fixture.componentInstance.prefs, 'setPersona');
    const wireframe = SAMPLE_QUESTIONS.find((q) => q.text.startsWith('Create a wireframe'));
    expect(wireframe?.persona).toBe('ux-designer');
    fixture.componentInstance.pickSample(wireframe as SampleQuestion);
    expect(setPersona).toHaveBeenCalledWith('ux-designer');
    expect(fixture.componentInstance.draft()).toBe(wireframe?.text);
  });

  it('asks as the default persona at the chosen depth, then streams the answer in', () => {
    fixture.componentInstance.prefs.setDepth('quick');
    fixture.componentInstance.draft.set('What is listing?');
    fixture.componentInstance.ask('What is listing?');
    fixture.detectChanges();

    expect(requests).toEqual([
      {
        messages: [{ role: 'user', content: 'What is listing?' }],
        persona: 'business-analyst',
        depth: 'quick'
      }
    ]);
    expect(fixture.componentInstance.draft()).toBe('');
    expect(host.querySelector('sample-questions')).toBeNull();
    expect(exchanges()).toHaveLength(1);

    send({
      type: 'meta',
      selected: ['07-listing.md'],
      routerReasoning: 'r',
      tier: 'kb-only',
      persona: 'business-analyst',
      depth: 'quick'
    });
    send({ type: 'delta', text: 'Listing schedules hearings.' });
    send({ type: 'done', usage: { output_tokens: 5 } });
    stream.complete();
    fixture.detectChanges();

    expect(text()).toContain('Listing schedules hearings.');
    expect(text()).toContain('Business analyst');
    expect(text()).toContain('07-listing.md');
  });

  it('shows on the badge what the answer actually did once it ends, replacing the planned tier', () => {
    fixture.componentInstance.ask('Q1');
    fixture.detectChanges();
    // Planned: source tools were on offer.
    send({ type: 'meta', selected: [], routerReasoning: 'r', tier: 'needs-source', persona: 'business-analyst', depth: 'standard' });
    send({ type: 'delta', text: 'Answered from the KB.' });
    expect(text()).toContain('Checked the code');
    // Actual: no source or git tool was called.
    send({ type: 'done', usage: { output_tokens: 5 }, tier: 'kb-only' });
    stream.complete();
    fixture.detectChanges();
    expect(text()).toContain('Knowledge base only');
    expect(text()).not.toContain('Checked the code');
  });

  it('re-asks a question in depth with the conversation before it', () => {
    fixture.componentInstance.ask('Q1');
    send({ type: 'delta', text: 'A1' });
    stream.complete();
    fixture.detectChanges();

    const id = fixture.componentInstance.conversation.exchanges()[0].id;
    fixture.componentInstance.reaskInDepth(id);
    fixture.detectChanges();

    expect(requests[1]).toEqual({
      messages: [{ role: 'user', content: 'Q1' }],
      persona: 'business-analyst',
      depth: 'deep'
    });
    expect(exchanges()).toHaveLength(2);
  });

  it('prints a screen design as soon as the answer brings it, and shows it under the answer', () => {
    fixture.componentInstance.ask('Design a plea screen');
    fixture.detectChanges();
    const design = { title: 'Record a plea' };
    send({
      type: 'artifact',
      artifact: { kind: 'screen-design', id: 'a1', title: 'Record a plea', screens: 2, design }
    });
    expect(designPdf).toHaveBeenCalledWith(design);
    expect(host.querySelector('design-preview h3')?.textContent?.trim()).toBe(
      'Screen design: Record a plea'
    );
    expect(text()).toContain('Drawing the screen design');
  });

  it('exports the finished conversation as Markdown, or as a PDF the server prints from it', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:export');
    URL.revokeObjectURL = jest.fn();
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const button = (label: string): HTMLButtonElement =>
      Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === label
      ) as HTMLButtonElement;
    const read = (blob: Blob): Promise<string> =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsText(blob);
      });
    expect(button('Export as Markdown').disabled).toBe(true);

    fixture.componentInstance.ask('What is listing?');
    fixture.detectChanges();
    send({ type: 'delta', text: 'Listing schedules hearings.' });
    send({ type: 'done' });
    stream.complete();
    fixture.detectChanges();

    button('Export as Markdown').click();
    const markdownLink = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(markdownLink.download).toMatch(
      /^ba-assistant-conversation-\d{4}-\d{2}-\d{2}-\d{4}\.md$/
    );
    const markdownFile = (URL.createObjectURL as jest.Mock).mock.calls[0][0] as Blob;
    expect(markdownFile.type).toBe('text/markdown;charset=utf-8');
    const markdown = await read(markdownFile);
    expect(markdown).toContain('## Question 1\n\nWhat is listing?');

    button('Export as PDF').click();
    fixture.detectChanges();
    const api = TestBed.inject(BaApiService) as jest.Mocked<BaApiService>;
    expect(api.conversationPdf).toHaveBeenCalledWith(
      markdown.replace(/Exported on .*?\./, (m) => m)
    );
    expect(button('Exporting…').disabled).toBe(true);
    conversationPdf.next(new Uint8Array([37, 80, 68, 70]).buffer);
    fixture.detectChanges();
    const pdfLink = click.mock.instances[1] as unknown as HTMLAnchorElement;
    expect(pdfLink.download).toMatch(/\.pdf$/);
    expect(((URL.createObjectURL as jest.Mock).mock.calls[1][0] as Blob).type).toBe(
      'application/pdf'
    );
    expect(button('Export as PDF').disabled).toBe(false);
  });

  it('says why a PDF export failed, and clears it for a new session', () => {
    fixture.componentInstance.ask('Q');
    fixture.detectChanges();
    send({ type: 'delta', text: 'A' });
    send({ type: 'done' });
    stream.complete();
    fixture.componentInstance.exportConversation('pdf');
    conversationPdf.error(new Error('No Chromium found'));
    fixture.detectChanges();
    expect(text()).toContain('The conversation could not be exported as a PDF: No Chromium found');
    fixture.componentInstance.newSession();
    fixture.detectChanges();
    expect(text()).not.toContain('could not be exported');
  });

  it('starts a new session: clears the conversation and the question box', () => {
    fixture.componentInstance.ask('Q1');
    fixture.componentInstance.draft.set('half-typed');
    fixture.componentInstance.newSession();
    fixture.detectChanges();

    expect(exchanges()).toHaveLength(0);
    expect(fixture.componentInstance.draft()).toBe('');
    expect(stream.observed).toBe(false);
  });

  it('shows the current persona and depth under the question box', () => {
    const tags = (): (string | undefined)[] =>
      Array.from(host.querySelectorAll('question-composer .asking-with pdk-tag')).map((t) =>
        t.textContent?.trim()
      );
    expect(tags()).toEqual(['Business analyst', 'Standard']);
    fixture.componentInstance.prefs.setPersona('developer');
    fixture.componentInstance.prefs.setDepth('quick');
    fixture.detectChanges();
    expect(tags()).toEqual(['Developer', 'Quick']);
  });

  it('asks as the persona the user picked in the settings', () => {
    fixture.componentInstance.prefs.setPersona('developer');
    fixture.componentInstance.ask('Q');
    expect(requests[0].persona).toBe('developer');
  });
});

describe('ChatContainer, when the API turns the user away', () => {
  it("says why at the top of the page, in the API's words", () => {
    const api: Partial<BaApiService> = {
      config: () => of({ refused: 'Your CPP account is not in a group that may use the BA assistant.' }),
      knowledgeBase: () => of([])
    };
    TestBed.configureTestingModule({ providers: [{ provide: BaApiService, useValue: api }] });
    const fixture = TestBed.createComponent(ChatContainer);
    fixture.detectChanges();
    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Your CPP account is not in a group that may use the BA assistant.');
  });
});
