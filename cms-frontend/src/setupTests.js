// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/dom';
import { TextDecoder, TextEncoder } from 'node:util';
import { vi } from 'vitest';

// Large route suites run alongside expensive jsdom transforms on Windows and CI.
// Give asynchronous React Query updates and lazy route imports time to settle.
configure({ asyncUtilTimeout: 5000 });

if (typeof globalThis.TextEncoder === 'undefined') {
  globalThis.TextEncoder = TextEncoder;
  globalThis.TextDecoder = TextDecoder;
}

Object.defineProperty(window, 'scrollTo', {
  value: vi.fn(),
  writable: true,
});
