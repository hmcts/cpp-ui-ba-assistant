import { readStored, writeStored } from './local-storage';

describe('local storage helpers', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('reads back what was written, and nothing for an unknown key', () => {
    writeStored('k', 'v');
    expect(readStored('k')).toBe('v');
    expect(readStored('missing')).toBeUndefined();
  });

  it('carries on when storage is blocked', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => writeStored('k', 'v')).not.toThrow();
    expect(readStored('k')).toBeUndefined();
  });
});
