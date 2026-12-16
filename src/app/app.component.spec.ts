import { Component, input, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CppApplicationLayoutComponent } from '@cpp/application';
import { AppComponent } from './app.component';
import { RuntimeConfig, RuntimeConfigService } from './core/services/runtime-config.service';
import { appRoutes } from './app-routes';
import { chatRoutes } from './features/chat/chat.routes';

// The real CPP layout needs the users-groups store and services.
@Component({ selector: 'cpp-application-layout', template: '<ng-content />' })
class LayoutStubComponent {
  readonly serviceName = input('');
  readonly serviceLink = input('');
  readonly phaseType = input('');
  readonly accessibilityLink = input('');
  readonly headerNavItems = input<unknown[]>([]);
  readonly activity = input(false);
}

describe('AppComponent', () => {
  const render = (runtime: RuntimeConfig | null = null) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: RuntimeConfigService, useValue: { config: signal(runtime) } }
      ]
    });
    TestBed.overrideComponent(AppComponent, {
      remove: { imports: [CppApplicationLayoutComponent] },
      add: { imports: [LayoutStubComponent] }
    });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('never shows the layout\'s "Page loading" overlay: not for API calls, not for a streaming answer', () => {
    const layout = render().debugElement.query(By.directive(LayoutStubComponent));
    expect((layout.componentInstance as LayoutStubComponent).activity()).toBe(false);
  });

  const navItems = (runtime: RuntimeConfig | null) =>
    (
      render(runtime).debugElement.query(By.directive(LayoutStubComponent))
        .componentInstance as LayoutStubComponent
    ).headerNavItems();

  it("links the user's IDAM account and sign-out from the environment's config, each only when set", () => {
    expect(
      navItems({ idamProfilePage: '/idam/manageaccount', idamLogoutPage: '/gateway/SPInitiatedSLO' })
    ).toEqual([
      { title: 'Your Account', href: '/idam/manageaccount' },
      { title: 'Sign out', href: '/gateway/SPInitiatedSLO' }
    ]);
  });

  it('shows no account links without the config (local development)', () => {
    expect(navItems(null)).toEqual([]);
  });

  it('links the service name to the app under its base path, not the site root', () => {
    const layout = render().debugElement.query(By.directive(LayoutStubComponent));
    expect((layout.componentInstance as LayoutStubComponent).serviceLink()).toBe('/ba-ai-assisted/');
  });

  it('routes the page inside the CPP layout', () => {
    const fixture = render();

    expect(
      fixture.nativeElement.querySelector('cpp-application-layout router-outlet')
    ).not.toBeNull();
  });
});

describe('routes', () => {
  it('loads the chat page at the root, and sends any other path there', async () => {
    const root = appRoutes[0];
    expect(root.path).toBe('');
    await expect(root.loadChildren?.()).resolves.toBe(chatRoutes);
    expect(appRoutes[1]).toEqual({ path: '**', redirectTo: '' });
  });

  it('gives the chat page its title and container', async () => {
    const { ChatContainer } = await import('./features/chat/containers/chat/chat.container');
    expect(chatRoutes[0].title).toBe('Ask a question | Crime AI-Assisted Business Analyst');
    await expect(chatRoutes[0].loadComponent?.()).resolves.toBe(ChatContainer);
  });
});
