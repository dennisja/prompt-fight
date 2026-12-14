import "@testing-library/jest-dom";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Mock ResizeObserver for Radix UI components
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Mock PointerEvent for Radix UI
if (!global.PointerEvent) {
  class PointerEvent extends MouseEvent {
    constructor(type: string, options: PointerEventInit = {}) {
      super(type, options);
    }
  }
  global.PointerEvent = PointerEvent as typeof global.PointerEvent;
}

// Suppress jsdom navigation warnings
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

console.error = (...args: unknown[]) => {
  const message = String(args[0]);
  // Suppress jsdom navigation warnings
  if (message.includes("Not implemented: navigation")) {
    return;
  }
  originalConsoleError(...args);
};

console.warn = (...args: unknown[]) => {
  const message = String(args[0]);
  // Suppress jsdom navigation warnings
  if (message.includes("Not implemented: navigation")) {
    return;
  }
  originalConsoleWarn(...args);
};
