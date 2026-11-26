import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
});

if (!("matchMedia" in window)) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  });
}

if (!("ResizeObserver" in window)) {
  class ResizeObserverPolyfill implements ResizeObserver {
    observe = vi.fn((_target: Element, _options?: ResizeObserverOptions): void => {
      void _target;
      void _options;
    });
    unobserve = vi.fn((_target: Element): void => {
      void _target;
    });
    disconnect = vi.fn((): void => {});
  }

  Object.defineProperty(window, "ResizeObserver", {
    writable: true,
    value: ResizeObserverPolyfill,
  });
}

if (!("IntersectionObserver" in window)) {
  class IntersectionObserverPolyfill implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin = "";
    readonly thresholds: ReadonlyArray<number> = [];
    observe = vi.fn((_target: Element): void => {
      void _target;
    });
    unobserve = vi.fn((_target: Element): void => {
      void _target;
    });
    disconnect = vi.fn((): void => {});
    takeRecords = vi.fn((): IntersectionObserverEntry[] => []);
  }

  Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    value: IntersectionObserverPolyfill,
  });
}
