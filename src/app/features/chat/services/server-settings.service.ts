import { Injectable, Signal, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AccessRefusal, BaApiService } from '../../../core/services/ba-api.service';
import { AppConfig, KbDocMeta, PersonaOption, ServerConfig } from '../../../shared/model/api.model';

@Injectable({ providedIn: 'root' })
export class ServerSettingsService {
  private readonly api = inject(BaApiService);

  private readonly response: Signal<AppConfig | AccessRefusal | null | undefined> = toSignal(
    this.api.config()
  );
  /** `undefined` while loading; `null` when it could not be loaded. */
  readonly config = computed<AppConfig | null | undefined>(() => {
    const r = this.response();
    return r && 'refused' in r ? null : r;
  });
  /** The API's message when it turned the user away. */
  readonly refusal = computed<string | undefined>(() => {
    const r = this.response();
    return r && 'refused' in r ? r.refused : undefined;
  });
  readonly docs: Signal<KbDocMeta[]> = toSignal(this.api.knowledgeBase(), { initialValue: [] });

  readonly loaded = computed(() => this.config() !== undefined);
  readonly serverConfig = computed<ServerConfig | null>(() => this.config()?.defaults ?? null);
  readonly personas = computed<PersonaOption[]>(() => this.config()?.personas ?? []);
  readonly defaultPersona = computed(() => this.config()?.defaultPersona);

  personaLabel(id: string | undefined): string | undefined {
    if (!id) return undefined;
    return this.personas().find((p) => p.id === id)?.label ?? id;
  }
}
