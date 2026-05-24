import { appendFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const AUDIT_LOG_DIR = 'data/logs';
const AUDIT_LOG_PATH = join(AUDIT_LOG_DIR, 'audit.log');

// ── Rate Limiter (token bucket) ───────────────────────────────────────────
export class RateLimiter {
  private tokens: number;
  private lastRefill: number;

  constructor(
    private readonly maxTokens: number,
    private readonly refillPerSecond: number
  ) {
    this.tokens = maxTokens;
    this.lastRefill = Date.now();
  }

  canConsume(count = 1): boolean {
    this.refill();
    if (this.tokens >= count) {
      this.tokens -= count;
      return true;
    }
    return false;
  }

  remaining(): number {
    this.refill();
    return Math.floor(this.tokens);
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.maxTokens, this.tokens + elapsed * this.refillPerSecond);
    this.lastRefill = now;
  }

  reset(): void {
    this.tokens = this.maxTokens;
    this.lastRefill = Date.now();
  }
}

// ── Audit Log ─────────────────────────────────────────────────────────────
export interface AuditEntry {
  timestamp: string;
  action: string;
  actor?: string;
  platform?: string;
  episodeId?: number;
  result?: 'success' | 'failure' | 'mock';
  details?: Record<string, unknown>;
}

export function auditLog(entry: Omit<AuditEntry, 'timestamp'>): void {
  try {
    mkdirSync(AUDIT_LOG_DIR, { recursive: true });
    const record: AuditEntry = { timestamp: new Date().toISOString(), ...entry };
    appendFileSync(AUDIT_LOG_PATH, JSON.stringify(record) + '\n', 'utf-8');
  } catch { /* ignore in tests */ }
}

// ── API Key Validation ────────────────────────────────────────────────────
const KEY_PATTERNS: Record<string, RegExp> = {
  openai:      /^sk-[A-Za-z0-9]{20,}$/,
  elevenlabs:  /^[a-f0-9]{32}$/i,
  replicate:   /^r8_[A-Za-z0-9]{32,}$/,
  runway:      /^[A-Za-z0-9_-]{20,}$/,
  youtube:     /^ya29\.[A-Za-z0-9._-]+$/,
};

export function validateApiKey(provider: string, key: string): { valid: boolean; reason?: string } {
  if (!key || key.trim().length === 0) return { valid: false, reason: 'Clé vide' };
  const pattern = KEY_PATTERNS[provider.toLowerCase()];
  if (!pattern) return { valid: true }; // Unknown provider — accept
  if (!pattern.test(key)) return { valid: false, reason: `Format invalide pour ${provider}` };
  return { valid: true };
}

// ── Input Sanitization ────────────────────────────────────────────────────
export function sanitizeInput(input: string): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[<>&"'`]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c] ?? c))
    .trim()
    .slice(0, 2000);
}

export function sanitizeFilePath(p: string): string {
  return p.replace(/\.\.\//g, '').replace(/[<>:"|?*]/g, '_');
}

// ── Platform credential validators ────────────────────────────────────────
export function validatePlatformConfig(platform: string, config: Record<string, unknown>): string[] {
  const warnings: string[] = [];
  const required: Record<string, string[]> = {
    youtube:   ['accessToken'],
    tiktok:    ['accessToken'],
    instagram: ['accessToken', 'accountId'],
    twitter:   ['apiKey', 'apiSecret', 'accessToken'],
    facebook:  ['accessToken', 'accountId'],
  };
  const fields = required[platform] ?? [];
  for (const field of fields) {
    if (!config[field]) warnings.push(`${platform}: champ requis manquant — ${field}`);
  }
  return warnings;
}
