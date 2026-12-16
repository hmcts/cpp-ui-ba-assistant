// The backend's title is the doc's first heading as written, Markdown and prefix included, and
// the router matches on it; so it is cleaned up here, for display only.
export const kbDocTitle = (title: string): string =>
  title
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`/g, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    // "Knowledge Base: …" and "07 — …": the number is already in the file name.
    .replace(/^Knowledge Base:\s*/i, '')
    .replace(/^\d+\s*[—–-]\s+/, '')
    .trim();
