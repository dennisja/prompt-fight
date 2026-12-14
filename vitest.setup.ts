import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (!global.PointerEvent) {
  class PointerEvent extends MouseEvent {
    constructor(type: string, options: PointerEventInit = {}) {
      super(type, options);
    }
  }
  global.PointerEvent = PointerEvent as typeof global.PointerEvent;
}

const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

// jsdom logs noisy unimplemented navigation errors on anchor clicks during tests.
console.error = (...args: unknown[]) => {
  const message = String(args[0]);
  if (message.includes("Not implemented: navigation")) {
    return;
  }
  originalConsoleError(...args);
};

console.warn = (...args: unknown[]) => {
  const message = String(args[0]);
  if (message.includes("Not implemented: navigation")) {
    return;
  }
  originalConsoleWarn(...args);
};
