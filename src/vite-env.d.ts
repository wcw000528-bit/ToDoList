/// <reference types="vite/client" />

import type { TodoApi } from './shared/types';

declare global {
  interface Window {
    todo: TodoApi;
  }
}

export {};
