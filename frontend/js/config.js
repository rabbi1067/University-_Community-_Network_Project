// UCN Frontend Config
// Uses same-origin '/api/v1' by default so Nginx / Vercel reverse proxy
// handles cookies securely with zero cross-origin issues.
export const API_BASE = window.UCN_API_BASE || '/api/v1';
export const REQUEST_TIMEOUT_MS = 60000;

// Official Southeast University Department Codes (Single Source of Truth)
export const SEU_DEPARTMENTS = [
  'CSE', 'ICT', 'SWE', 'EEE', 'ARCH', 'TEX',
  'PHR', 'BBA', 'LAW', 'ENG', 'BNG', 'ECO',
];
