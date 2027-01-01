import type { MeResponse } from './types';

export declare const DIVISION_DISTRICTS: Record<string, string[]>;

export interface DemoAccount {
  key: string;
  label: string;
  subtitle: string;
  me: MeResponse;
}

export declare const DEMO_ACCOUNTS: DemoAccount[];
export declare function isDemoAllowed(): boolean;
export declare function getDemoRoleKey(): string | null;
export declare function setDemoRoleKey(key: string | null): void;
export declare function isDemoActive(): boolean;
export declare function getDemoAccount(): DemoAccount | null;
export declare function handleDemoRequest(method: string, rawPath: string, body?: unknown): Promise<any> | any;
export declare function syncLiveDemoImages(): Promise<void>;
