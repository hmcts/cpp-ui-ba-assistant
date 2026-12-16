import { kbDocTitle } from './kb-doc-title';

describe('kbDocTitle', () => {
  it('drops the "Knowledge Base:" prefix and the code markers', () => {
    expect(kbDocTitle('Knowledge Base: `cpp-context-results` — legacy CQRS backend context')).toBe(
      'cpp-context-results — legacy CQRS backend context'
    );
  });

  it('drops the document-number prefix, whatever the dash', () => {
    expect(kbDocTitle('07 — `cpp-context-listing` (the court-listing / scheduling spine)')).toBe(
      'cpp-context-listing (the court-listing / scheduling spine)'
    );
    expect(kbDocTitle('12 – cpp-ui-defence (CPS/Defence Case-Access UI)')).toBe(
      'cpp-ui-defence (CPS/Defence Case-Access UI)'
    );
    expect(kbDocTitle('48 - Results Entry')).toBe('Results Entry');
  });

  it('removes bold markers and keeps link text', () => {
    expect(kbDocTitle('**Hearing** and [results](https://example.org)')).toBe(
      'Hearing and results'
    );
  });

  it('keeps titles that are titles, not prefixes', () => {
    expect(kbDocTitle('CPP Knowledge Base — Overview & Business-Analyst Guide')).toBe(
      'CPP Knowledge Base — Overview & Business-Analyst Guide'
    );
    expect(kbDocTitle('Prosecution Case File — Business Knowledge')).toBe(
      'Prosecution Case File — Business Knowledge'
    );
    expect(kbDocTitle('2026 plans — 10 — x')).toBe('2026 plans — 10 — x');
  });
});
