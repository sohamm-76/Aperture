export type Severity = "critical" | "high" | "medium" | "low" | "info";

export interface ScanTarget {
  baseUrl: string;
  endpoints?: string[];
  headers?: Record<string, string>;
  timeout?: number;
}

export interface AiFix {
  explanation: string; // why this is exploitable, in plain English
  fix: string;         // concrete steps tailored to the stack
  code?: string;       // example patch
}

export interface Vulnerability {
  id: string;
  name: string;
  severity: Severity;
  endpoint: string;
  description: string;
  evidence: string;
  remediation: string;
  aiFix?: AiFix;       // filled in by src/ai/remediation.ts when --ai is used
}

export interface ScanResult {
  target: string;
  scannedAt: string;
  duration: number;
  vulnerabilities: Vulnerability[];
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
}

export interface Scanner {
  id: string;
  name: string;
  description: string;
  run(target: ScanTarget): Promise<Vulnerability[]>;
}
