export const API_BASE = (window as unknown as { UCN_API_BASE?: string }).UCN_API_BASE || '/api/v1';
export const REQUEST_TIMEOUT_MS = 45000;

export const SEU_DEPARTMENTS = [
  'CSE', 'ICT', 'SWE', 'EEE', 'ARCH', 'TEX',
  'PHR', 'BBA', 'LAW', 'ENG', 'BNG', 'ECO',
] as const;

export const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] as const;

export const DEVELOPER_SOCIALS = [
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/fazleyrabbi1067/' },
  { name: 'GitHub', url: 'https://github.com/rabbi1067' },
  { name: 'X', url: 'https://x.com/FazleRabbi56251' },
  { name: 'Facebook', url: 'https://www.facebook.com/fazleyrabbi1067/' },
] as const;
