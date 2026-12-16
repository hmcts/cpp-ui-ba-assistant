import { apiErrorMessage } from './api-error';

describe('apiErrorMessage', () => {
  it("shows the API's own { error } message", () => {
    expect(apiErrorMessage(403, '{"error":"You are not in an allowed group."}')).toBe(
      'You are not in an allowed group.'
    );
  });

  it('falls back to the body text when it is not JSON', () => {
    expect(apiErrorMessage(502, 'Bad gateway\n')).toBe('Bad gateway');
  });

  it('falls back to the status when there is no usable message', () => {
    expect(apiErrorMessage(500, '')).toBe('Request failed (500)');
    expect(apiErrorMessage(500, '{"error":""}')).toBe('Request failed (500)');
    expect(apiErrorMessage(500, '{"detail":"x"}')).toBe('Request failed (500)');
  });
});
