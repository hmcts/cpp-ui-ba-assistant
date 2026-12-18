import { HttpClient } from '@angular/common/http';
import { Injectable, Signal, inject, signal } from '@angular/core';
import { CppHttpConfig } from '@cpp/core';
import { catchError, firstValueFrom, of } from 'rxjs';

/** The part of an environment's `app.override.config.json` this app reads (the other cpp-ui-* apps' file). */
export interface RuntimeConfig {
  apiRoot?: string;
  idamProfilePage?: string;
  idamLogoutPage?: string;
}

// Deployed beside index.html per environment, as for the other cpp-ui-* apps, and git-ignored locally.
// It is loaded before start-up (app.config.ts) and is CppHttp's config, as in cpp-ui-ai-intelligence:
// `apiRoot` (`/api` on the CPP front end, which forwards `/api/<path>` to the stack's services with the
// signed-in user) goes in front of every API call. Unlike the other apps a missing file is not an
// error: local development has none, so the calls reach the dev server's proxy unprefixed and the
// header has no account links.
@Injectable({ providedIn: 'root' })
export class RuntimeConfigService implements CppHttpConfig {
  private readonly http = inject(HttpClient);
  private readonly loaded = signal<RuntimeConfig | null>(null);

  readonly config: Signal<RuntimeConfig | null> = this.loaded.asReadonly();

  /** What goes in front of an API path: the environment's `apiRoot` without a trailing slash, or nothing. */
  get baseUrl(): string {
    return (this.loaded()?.apiRoot ?? '').replace(/\/+$/, '');
  }

  load(): Promise<void> {
    return firstValueFrom(
      this.http.get<RuntimeConfig>('app.override.config.json').pipe(catchError(() => of(null)))
    ).then((config) => this.loaded.set(config));
  }
}
