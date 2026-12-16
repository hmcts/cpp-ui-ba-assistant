import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RuntimeConfigService } from './runtime-config.service';

describe('RuntimeConfigService', () => {
  const setUp = () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(RuntimeConfigService);
    return { service, http: TestBed.inject(HttpTestingController) };
  };

  it("reads the environment's app.override.config.json beside index.html", () => {
    const { service, http } = setUp();
    expect(service.config()).toBeNull();
    http.expectOne('app.override.config.json').flush({ idamLogoutPage: '/gateway/SPInitiatedSLO' });
    expect(service.config()).toEqual({ idamLogoutPage: '/gateway/SPInitiatedSLO' });
  });

  it('is empty, not an error, when the file is not there', () => {
    const { service, http } = setUp();
    http.expectOne('app.override.config.json').flush('', { status: 404, statusText: 'Not Found' });
    expect(service.config()).toBeNull();
  });
});
