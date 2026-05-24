import { describe, it, expect } from 'vitest';
import {
  RateLimiter,
  validateApiKey,
  sanitizeInput,
  sanitizeFilePath,
  validatePlatformConfig,
} from '../src/security/index.js';

describe('RateLimiter', () => {
  it('allows requests within limit', () => {
    const rl = new RateLimiter(5, 10);
    expect(rl.canConsume(1)).toBe(true);
    expect(rl.canConsume(1)).toBe(true);
  });

  it('blocks when tokens exhausted', () => {
    const rl = new RateLimiter(2, 0);
    rl.canConsume(1);
    rl.canConsume(1);
    expect(rl.canConsume(1)).toBe(false);
  });

  it('remaining decreases as tokens consumed', () => {
    const rl = new RateLimiter(10, 0);
    const before = rl.remaining();
    rl.canConsume(3);
    expect(rl.remaining()).toBe(before - 3);
  });

  it('reset restores full capacity', () => {
    const rl = new RateLimiter(5, 0);
    rl.canConsume(5);
    rl.reset();
    expect(rl.remaining()).toBe(5);
  });
});

describe('validateApiKey', () => {
  it('rejects empty key', () => {
    const result = validateApiKey('youtube', '');
    expect(result.valid).toBe(false);
    expect(result.reason).toBeTruthy();
  });

  it('rejects too short key', () => {
    const result = validateApiKey('youtube', 'abc');
    expect(result.valid).toBe(false);
  });

  it('accepts a plausible token', () => {
    const result = validateApiKey('youtube', 'ya29.A0ARrdaM-a-valid-looking-token-12345678');
    expect(result.valid).toBe(true);
  });

  it('rejects key with invalid characters', () => {
    const result = validateApiKey('youtube', '<script>alert(1)</script>');
    expect(result.valid).toBe(false);
  });
});

describe('sanitizeInput', () => {
  it('strips HTML tags', () => {
    const cleaned = sanitizeInput('<b>hello</b>');
    expect(cleaned).not.toContain('<b>');
    expect(cleaned).toContain('hello');
  });

  it('strips script tags', () => {
    const cleaned = sanitizeInput('<script>alert("xss")</script>');
    expect(cleaned).not.toContain('<script>');
  });

  it('limits to 2000 chars', () => {
    const long = 'a'.repeat(3000);
    const cleaned = sanitizeInput(long);
    expect(cleaned.length).toBeLessThanOrEqual(2000);
  });

  it('keeps normal text intact', () => {
    const text = 'Saphir le chat';
    expect(sanitizeInput(text)).toBe(text);
  });
});

describe('sanitizeFilePath', () => {
  it('removes path traversal', () => {
    const path = sanitizeFilePath('../../../etc/passwd');
    expect(path).not.toContain('..');
  });

  it('returns a string for any input', () => {
    const path = sanitizeFilePath('file name.mp4');
    expect(typeof path).toBe('string');
  });
});

describe('validatePlatformConfig', () => {
  it('returns errors for empty youtube config', () => {
    const errors = validatePlatformConfig('youtube', {});
    expect(errors.length).toBeGreaterThan(0);
  });

  it('returns no errors for valid youtube config', () => {
    const errors = validatePlatformConfig('youtube', {
      accessToken: 'ya29.valid-token-example-123456789',
    });
    expect(errors).toHaveLength(0);
  });

  it('returns errors for empty tiktok config', () => {
    const errors = validatePlatformConfig('tiktok', { accessToken: undefined });
    expect(errors.length).toBeGreaterThan(0);
  });
});
