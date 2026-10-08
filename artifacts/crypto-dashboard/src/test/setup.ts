import "@testing-library/jest-dom/vitest";

window.HTMLElement.prototype.scrollIntoView = () => {};

Object.defineProperty(globalThis, "ResizeObserver", {
  configurable: true,
  value: class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
});