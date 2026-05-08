import { isDevMode } from '@angular/core';

export const devLog = (...args: unknown[]): void => {
  if (isDevMode()) console.log(...args);
};

export const devWarn = (...args: unknown[]): void => {
  if (isDevMode()) console.warn(...args);
};
