import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { BaApiService } from '../../../core/services/ba-api.service';
import { StreamEvent } from '../../../shared/model/api.model';
import { Answer, AskOptions, Exchange } from '../model/chat.model';
import { applyStreamEvent, pendingAnswer, settleAnswer } from '../utils/apply-stream-event';
import { conversationHistory } from '../utils/conversation-history';

@Injectable({ providedIn: 'root' })
export class ConversationService {
  private readonly api = inject(BaApiService);
  private readonly exchangeList = signal<Exchange[]>([]);
  private stream?: Subscription;
  private nextId = 1;

  readonly exchanges = this.exchangeList.asReadonly();
  readonly isEmpty = computed(() => this.exchangeList().length === 0);
  readonly busy = computed(() => this.exchangeList().some((e) => e.answer.streaming));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stream?.unsubscribe());
  }

  ask(question: string, options: AskOptions): void {
    const text = question.trim();
    if (!text || this.busy()) return;
    this.start(text, options, this.exchangeList(), false);
  }

  // Only the conversation before that question is sent, so the deeper answer is not anchored on
  // the shallower one.
  reaskInDepth(exchangeId: number, persona: string | undefined): void {
    const all = this.exchangeList();
    const index = all.findIndex((e) => e.id === exchangeId);
    if (index < 0 || this.busy()) return;
    this.start(all[index].question, { persona, depth: 'deep' }, all.slice(0, index), true);
  }

  newSession(): void {
    this.stream?.unsubscribe();
    this.stream = undefined;
    this.exchangeList.set([]);
  }

  private start(question: string, options: AskOptions, before: Exchange[], reasked: boolean): void {
    const id = this.nextId++;
    const answer: Answer = { ...pendingAnswer(options.depth), persona: options.persona };
    const messages = [...conversationHistory(before), { role: 'user' as const, content: question }];

    this.exchangeList.update((all) => [...all, { id, question, reasked, answer }]);
    this.stream = this.api
      .chat({ messages, persona: options.persona, depth: options.depth })
      .subscribe({
        next: (event: StreamEvent) => this.updateAnswer(id, (a) => applyStreamEvent(a, event)),
        error: (err: unknown) =>
          this.updateAnswer(id, (a) => ({
            ...a,
            error: err instanceof Error ? err.message : String(err),
            streaming: false
          })),
        complete: () => this.updateAnswer(id, settleAnswer)
      });
  }

  private updateAnswer(id: number, change: (answer: Answer) => Answer): void {
    this.exchangeList.update((all) =>
      all.map((e) => (e.id === id ? { ...e, answer: change(e.answer) } : e))
    );
  }
}
