import { HttpClient } from '@angular/common/http';
import { Injectable, Signal, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';

/** The part of an environment's `app.override.config.json` this app reads (the other cpp-ui-* apps' file). */
export interface RuntimeConfig {
  idamProfilePage?: string;
  idamLogoutPage?: string;
}

// Deployed beside index.html per environment, as for the other cpp-ui-* apps, and git-ignored locally.
// Unlike them, start-up does not wait for it and a missing file is not an error: without it the
// header simply has no account links (local development).
@Injectable({ providedIn: 'root' })
export class RuntimeConfigService {
  private readonly http = inject(HttpClient);

  readonly config: Signal<RuntimeConfig | null> = toSignal(
    this.http.get<RuntimeConfig>('app.override.config.json').pipe(catchError(() => of(null))),
    { initialValue: null }
  );
}
