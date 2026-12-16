import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CppApplicationLayoutComponent, HeaderNavItem } from '@cpp/application';
import { PdkPaddingDirective } from '@cpp/pdk';
import { RuntimeConfigService } from './core/services/runtime-config.service';

// [activity] is deliberately not bound: it is a full-page "Page loading" overlay, shown only on
// first open (index.html), never for an API call or a streaming answer.
@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CppApplicationLayoutComponent, PdkPaddingDirective, RouterOutlet],
  template: `
    <cpp-application-layout
      serviceName="Crime AI-Assisted Business Analyst"
      serviceLink="/ba-ai-assisted/"
      phaseType="alpha"
      accessibilityLink="/accessibility"
      [headerNavItems]="headerNavItems()"
    >
      <section pdk-padding-top="6">
        <router-outlet />
      </section>
    </cpp-application-layout>
  `
})
export class AppComponent {
  private readonly runtime = inject(RuntimeConfigService);

  // The IDAM links come from the environment's app.override.config.json, with the other apps' titles.
  readonly headerNavItems = computed<HeaderNavItem[]>(() => {
    const config = this.runtime.config();
    return [
      ...(config?.idamProfilePage ? [{ title: 'Your Account', href: config.idamProfilePage }] : []),
      ...(config?.idamLogoutPage ? [{ title: 'Sign out', href: config.idamLogoutPage }] : [])
    ];
  });
}
