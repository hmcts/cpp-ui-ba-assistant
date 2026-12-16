import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FakeSessionService } from '@cpp/core';
import { fakeSessionHeaders, fakeSessionUserInterceptor } from './fake-session-user';

const sessionFor = (userId: string | undefined): FakeSessionService => {
  const session: Partial<FakeSessionService> = { getUserId: () => userId as string };
  return session as FakeSessionService;
};

describe('fakeSessionHeaders', () => {
  it('sends the simulated user as CJSCPPUID in development', () => {
    expect(fakeSessionHeaders(sessionFor('a085e359-6069-4694-8820-7810e7dfe762'))).toEqual({
      CJSCPPUID: 'a085e359-6069-4694-8820-7810e7dfe762'
    });
  });

  it('adds nothing in production, where no fake session is provided', () => {
    expect(fakeSessionHeaders(null)).toEqual({});
  });

  it('adds nothing when the fake session has no user', () => {
    expect(fakeSessionHeaders(sessionFor(undefined))).toEqual({});
  });
});

describe('fakeSessionUserInterceptor', () => {
  const request = (fakeSession?: FakeSessionService) => {
    const providers = [
      provideHttpClient(withInterceptors([fakeSessionUserInterceptor])),
      provideHttpClientTesting()
    ];
    TestBed.configureTestingModule({
      providers: fakeSession
        ? [...providers, { provide: FakeSessionService, useValue: fakeSession }]
        : providers
    });
    TestBed.inject(HttpClient).get('/api/kb').subscribe();
    const http = TestBed.inject(HttpTestingController);
    const sent = http.expectOne('/api/kb');
    sent.flush({});
    http.verify();
    return sent.request.headers;
  };

  it('adds the simulated user to every HttpClient call in development', () => {
    expect(request(sessionFor('user-1')).get('CJSCPPUID')).toBe('user-1');
  });

  it('leaves the call alone in production', () => {
    expect(request().has('CJSCPPUID')).toBe(false);
  });
});
