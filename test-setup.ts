import { TextDecoder, TextEncoder } from 'node:util';

// jsdom 20 has no TextDecoder, which the chat stream uses.
if (typeof globalThis.TextDecoder === 'undefined') {
  Object.assign(globalThis, { TextDecoder, TextEncoder });
}

// jsdom has no layout: the app scrolls the window, and pdk-resize measures computed styles.
const noop = (): void => undefined;

Object.defineProperty(window, 'scrollTo', { value: noop, writable: true });
Object.defineProperty(Element.prototype, 'scrollTo', { value: noop, writable: true });

Object.defineProperty(window, 'getComputedStyle', {
  value: () => ({ getPropertyValue: () => '' }),
  writable: false
});

// pdf.js needs canvas and workers, which jsdom lacks: every spec gets a stand-in viewer.
jest.mock('ng2-pdf-viewer', () =>
  jest.requireActual('./src/app/features/chat/testing/pdf-viewer.stub')
);
