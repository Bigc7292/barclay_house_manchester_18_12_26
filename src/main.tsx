import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

import { emitGmpQuotaExceededIfMatched, isGoogleMapsQuotaError } from './utils/mapsQuota';

// Tier 1 Demo Key Quota Defense: register early global auth/quota handlers before React render
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const checkArgsForQuota = (args: unknown[]) => {
  const matchedArg = args.find((arg) => isGoogleMapsQuotaError(arg));
  if (matchedArg !== undefined) {
    emitGmpQuotaExceededIfMatched(matchedArg);
    return;
  }
  emitGmpQuotaExceededIfMatched(args.map((arg) => String(arg)).join(' '));
};

const origError = console.error;
console.error = (...args: unknown[]) => {
  origError.apply(console, args);
  checkArgsForQuota(args);
};

const origWarn = console.warn;
console.warn = (...args: unknown[]) => {
  origWarn.apply(console, args);
  checkArgsForQuota(args);
};

window.addEventListener('error', (event) => {
  emitGmpQuotaExceededIfMatched(event.error ?? event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  emitGmpQuotaExceededIfMatched(event.reason);
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
