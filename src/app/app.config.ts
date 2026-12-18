import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZoneChangeDetection
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideCppCoreHttpServices, withCppHttpOverrides } from '@cpp/core';
import { provideCPPApplicationEnvironment } from '@cpp/application';
import { provideUserGroupsEnvironmentContext } from '@cpp/users-groups';
import { environment } from '../environments/environment';
import { appRoutes } from './app-routes';
import { fakeSessionUserInterceptor } from './core/http/fake-session-user';
import { RuntimeConfigService } from './core/services/runtime-config.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    // The environment's apiRoot must be known before the first API call.
    provideAppInitializer(() => inject(RuntimeConfigService).load()),
    provideRouter(appRoutes),
    // Only because @cpp/application and @cpp/users-groups need a root store; the app's own state is
    // signals in services.
    provideStore({}),
    provideEffects([]),
    provideCppCoreHttpServices(
      withCppHttpOverrides(RuntimeConfigService),
      fakeSessionUserInterceptor
    ),
    ...environment.providers,
    provideUserGroupsEnvironmentContext(),
    provideCPPApplicationEnvironment({ production: false })
  ]
};
