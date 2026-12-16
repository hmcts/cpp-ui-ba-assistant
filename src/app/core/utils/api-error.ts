// The API's own `{ error }` message; else a non-JSON body's text (a proxy's error page); never
// raw JSON.
export const apiErrorMessage = (status: number, body: string): string => {
  const fallback = `Request failed (${status})`;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return body.trim() || fallback;
  }
  if (parsed && typeof parsed === 'object' && 'error' in parsed) {
    const error = (parsed as { error: unknown }).error;
    if (typeof error === 'string' && error) return error;
  }
  return fallback;
};
