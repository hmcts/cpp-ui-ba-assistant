import { EnvironmentProviders } from '@angular/core';

export interface Environment {
  production: boolean;
  providers: EnvironmentProviders[];
}
