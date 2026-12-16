import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { BaApiService } from '../../../core/services/ba-api.service';
import { DesignArtifact } from '../../../shared/model/api.model';
import { DesignPdf } from '../model/chat.model';

// Each design is printed once, when its answer shows it, and kept (bytes for the viewer, an object
// URL for the download) until the session ends: the server keeps nothing, so printing again would
// mean another Chromium render.
@Injectable({ providedIn: 'root' })
export class DesignPdfService {
  private readonly api = inject(BaApiService);
  private readonly state = signal<Record<string, DesignPdf>>({});
  private readonly requests = new Map<string, Subscription>();

  readonly pdfs = this.state.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clear());
  }

  load(artifact: DesignArtifact): void {
    if (this.state()[artifact.id]) return;
    this.set(artifact.id, { status: 'loading' });
    this.requests.set(
      artifact.id,
      this.api.designPdf(artifact.design).subscribe({
        next: (pdf) => {
          const href = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
          this.set(artifact.id, { status: 'ready', data: new Uint8Array(pdf), href });
        },
        error: (err: unknown) =>
          this.set(artifact.id, {
            status: 'error',
            error: err instanceof Error ? err.message : String(err)
          })
      })
    );
  }

  clear(): void {
    for (const request of this.requests.values()) request.unsubscribe();
    this.requests.clear();
    for (const pdf of Object.values(this.state())) if (pdf.href) URL.revokeObjectURL(pdf.href);
    this.state.set({});
  }

  private set(id: string, pdf: DesignPdf): void {
    this.state.update((all) => ({ ...all, [id]: pdf }));
  }
}
