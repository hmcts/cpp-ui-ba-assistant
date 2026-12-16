import { Injectable, computed, inject, signal } from '@angular/core';
import { readStored, writeStored } from '../../../core/utils/local-storage';
import { ANSWER_DEPTHS, AnswerDepth, PersonaOption } from '../../../shared/model/api.model';
import { ServerSettingsService } from './server-settings.service';

export const PERSONA_STORAGE_KEY = 'cpp-ba-assistant.persona';
export const DEPTH_STORAGE_KEY = 'cpp-ba-assistant.depth';

const storedDepth = (): AnswerDepth =>
  ANSWER_DEPTHS.find((d) => d === readStored(DEPTH_STORAGE_KEY)) ?? 'standard';

@Injectable({ providedIn: 'root' })
export class PreferencesService {
  private readonly settings = inject(ServerSettingsService);
  private readonly chosenPersona = signal(readStored(PERSONA_STORAGE_KEY));
  private readonly chosenDepth = signal<AnswerDepth>(storedDepth());

  // Empty while the config loads or when the server offers none: the request then carries no
  // persona and the server answers as its default.
  readonly persona = computed(() => {
    const offered = this.settings.personas();
    const candidates = [this.chosenPersona(), this.settings.defaultPersona(), offered[0]?.id];
    return candidates.find((id) => !!id && offered.some((p) => p.id === id)) ?? '';
  });

  readonly personaOption = computed<PersonaOption | undefined>(() =>
    this.settings.personas().find((p) => p.id === this.persona())
  );

  readonly depth = this.chosenDepth.asReadonly();

  setPersona(id: string): void {
    this.chosenPersona.set(id);
    writeStored(PERSONA_STORAGE_KEY, id);
  }

  setDepth(depth: AnswerDepth): void {
    this.chosenDepth.set(depth);
    writeStored(DEPTH_STORAGE_KEY, depth);
  }
}
