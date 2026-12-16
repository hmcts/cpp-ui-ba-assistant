import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { FakeSessionService } from '@cpp/core';

// Not @cpp/core's own fake-session interceptor: it only acts on URLs containing
// localhost/devccm/steccm, this app calls relative URLs, and the chat stream uses fetch, which
// no Angular interceptor sees. FakeSessionService exists only in the development build.
export const fakeSessionHeaders = (
  fakeSession: FakeSessionService | null
): Record<string, string> => {
  const userId = fakeSession?.getUserId();
  return userId ? { CJSCPPUID: userId } : {};
};

export const fakeSessionUserInterceptor: HttpInterceptorFn = (req, next) => {
  const headers = fakeSessionHeaders(inject(FakeSessionService, { optional: true }));
  return next(Object.keys(headers).length ? req.clone({ setHeaders: headers }) : req);
};
