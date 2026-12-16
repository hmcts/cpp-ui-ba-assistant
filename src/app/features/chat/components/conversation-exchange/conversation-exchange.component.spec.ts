import { TestBed } from '@angular/core/testing';
import { Exchange } from '../../model/chat.model';
import { exchangeOf } from '../../testing/fixtures';
import { ConversationExchangeComponent } from './conversation-exchange.component';

jest.mock('mermaid', () => ({
  __esModule: true,
  default: { initialize: jest.fn(), render: jest.fn().mockResolvedValue({ svg: '<svg></svg>' }) }
}));

describe('ConversationExchangeComponent', () => {
  const render = (exchange: Exchange, inputs: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(ConversationExchangeComponent);
    fixture.componentRef.setInput('exchange', exchange);
    Object.entries(inputs).forEach(([k, v]) => fixture.componentRef.setInput(k, v));
    const reasked: number[] = [];
    fixture.componentInstance.reask.subscribe((id) => reasked.push(id));
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const text = host.textContent?.replace(/\s+/g, ' ') ?? '';
    const reaskButton = Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Re-ask in depth'
    );
    return { host, text, reasked, reaskButton };
  };

  it('shows the question as a heading and the answer below it', () => {
    const { host } = render(
      exchangeOf('What is listing?', { content: 'Listing **schedules** hearings.' })
    );
    expect(host.querySelector('pdk-inset-text h2')?.textContent).toBe('What is listing?');
    expect(host.querySelector('pdk-inset-text')?.textContent).toContain('Your question');
    expect(host.querySelector('answer-body strong')?.textContent).toBe('schedules');
  });

  it('keeps the line breaks of a multi-line question, and nothing more', () => {
    const { host } = render(exchangeOf('Given a case\nWhen it is listed'));
    expect(host.querySelector('h2')?.textContent).toBe('Given a case\nWhen it is listed');
  });

  it('uses inset text only for the question', () => {
    const { host } = render(exchangeOf('Q', { content: 'A', notices: ['Held back.'] }));
    expect(host.querySelectorAll('pdk-inset-text')).toHaveLength(1);
  });

  it('says it is working until the first words arrive', () => {
    expect(
      render(exchangeOf('Q', { streaming: true })).host.querySelector('[role="status"]')
    ).not.toBeNull();
    expect(
      render(exchangeOf('Q', { streaming: true, content: 'Start' })).host.querySelector(
        '[role="status"]'
      )
    ).toBeNull();
  });

  it('shows the lookups, the reasoning and the notices when there are some', () => {
    const { host } = render(
      exchangeOf('Q', {
        content: 'A',
        tools: [{ label: 'read r/p', status: 'done' }],
        thinking: 'Checked the listener.',
        notices: ['2 documents were held back for space.']
      })
    );
    expect(host.querySelector('tool-activity')).not.toBeNull();
    expect(host.querySelector('details .reasoning')?.textContent).toBe('Checked the listener.');
    expect(host.querySelector('pdk-alert')?.textContent).toContain(
      '2 documents were held back for space.'
    );
  });

  it('shows an error apart from the answer', () => {
    const { host } = render(
      exchangeOf('Q', { content: 'Partial', error: 'The model is unavailable.' })
    );
    expect(host.querySelector('pdk-warning-text')?.textContent).toContain(
      'The model is unavailable.'
    );
    expect(host.querySelector('answer-body')?.textContent).not.toContain('unavailable');
  });

  it('shows the tokens used', () => {
    const { text } = render(
      exchangeOf('Q', {
        content: 'A',
        usage: { input_tokens: 1200, output_tokens: 300, cache_read_input_tokens: null }
      })
    );
    expect(text).toContain('Tokens: 1200 in · 300 out · 0 read from cache');
  });

  it('offers to re-ask a finished answer in depth, and emits its id', () => {
    const { reaskButton, reasked } = render(exchangeOf('Q', { content: 'A' }, { id: 7 }));
    reaskButton?.click();
    expect(reasked).toEqual([7]);
  });

  it('does not offer to re-ask an answer that is streaming or already in depth', () => {
    expect(render(exchangeOf('Q', { streaming: true })).reaskButton).toBeUndefined();
    expect(render(exchangeOf('Q', { depth: 'deep' })).reaskButton).toBeUndefined();
  });

  it('disables re-asking while another answer streams', () => {
    expect(render(exchangeOf('Q', { content: 'A' }), { busy: true }).reaskButton?.disabled).toBe(
      true
    );
  });
});
