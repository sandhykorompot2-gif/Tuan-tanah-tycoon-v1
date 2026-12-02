import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Tier 1 Demo Key & Referer/Auth Defense (Maps JS API & Tile Quota Listener)
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const MAPS_ERROR_PATTERNS = [
  'OverQuotaMapError',
  'QuotaExceededError',
  'RefererNotAllowedMapError',
  'InvalidKeyMapError',
  'BillingNotEnabledMapError',
  'ApiNotActivatedMapError',
  'Google Maps JavaScript API error',
  'Google Maps JavaScript API warning',
];

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (MAPS_ERROR_PATTERNS.some((p) => msg.includes(p))) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
