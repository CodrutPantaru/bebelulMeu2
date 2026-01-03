// Cypress support file for global configuration

// Suppress Angular development mode warning
const originalWarn = console.warn;
beforeEach(() => {
  console.warn = (...args) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Angular is running in development mode')
    ) {
      return;
    }
    originalWarn.call(console, ...args);
  };
});

afterEach(() => {
  console.warn = originalWarn;
});
