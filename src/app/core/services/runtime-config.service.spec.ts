import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RuntimeConfigService } from './runtime-config.service';

describe('RuntimeConfigService', () => {
  const setUp = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const service = TestBed.inject(RuntimeConfigService);
    return { service, http: TestBed.inject(HttpTestingController) };
  };

  it("reads the environment's app.override.config.json beside index.html", async () => {
    const { service, http } = setUp();
    expect(service.config()).toBeNull();
    const loading = service.load();
    http
      .expectOne('app.override.config.json')
      .flush({ apiRoot: '/api', idamLogoutPage: '/gateway/SPInitiatedSLO' });
    await loading;
    expect(service.config()).toEqual({
      apiRoot: '/api',
      idamLogoutPage: '/gateway/SPInitiatedSLO'
    });
  });

  it("puts the environment's apiRoot in front of the API calls, without a trailing slash", async () => {
    const { service, http } = setUp();
    const loading = service.load();
    http.expectOne('app.override.config.json').flush({ apiRoot: '/api/' });
    await loading;
    expect(service.baseUrl).toBe('/api');
  });

  it('is empty, not an error, when the file is not there: the calls go unprefixed', async () => {
    const { service, http } = setUp();
    const loading = service.load();
    http.expectOne('app.override.config.json').flush('', { status: 404, statusText: 'Not Found' });
    await loading;
    expect(service.config()).toBeNull();
    expect(service.baseUrl).toBe('');
  });
});
