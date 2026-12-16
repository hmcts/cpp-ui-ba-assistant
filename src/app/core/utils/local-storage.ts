// Storage can be blocked (private window, policy): reads give nothing, writes are dropped.
export const readStored = (key: string): string | undefined => {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
};

export const writeStored = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // blocked: the choice still applies to this visit
  }
};
