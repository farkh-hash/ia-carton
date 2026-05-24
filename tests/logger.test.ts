import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import { createLogger, readLastLogs } from '../src/logger/index.js';

const TEST_LOG_DIR = 'tests/fixtures/logs-test';

describe('Logger', () => {
  it('createLogger retourne un objet avec les méthodes attendues', () => {
    const log = createLogger('test-module');
    expect(typeof log.info).toBe('function');
    expect(typeof log.warn).toBe('function');
    expect(typeof log.error).toBe('function');
    expect(typeof log.success).toBe('function');
    expect(typeof log.debug).toBe('function');
  });

  it('log.info ne lève pas d\'exception', () => {
    const log = createLogger('test');
    expect(() => log.info('message de test')).not.toThrow();
  });

  it('log.error ne lève pas d\'exception', () => {
    const log = createLogger('test');
    expect(() => log.error('erreur de test')).not.toThrow();
  });

  it('log.success ne lève pas d\'exception', () => {
    const log = createLogger('test');
    expect(() => log.success('succès')).not.toThrow();
  });
});

describe('readLastLogs', () => {
  it('retourne un tableau (même vide si pas de log)', () => {
    const lines = readLastLogs(10);
    expect(Array.isArray(lines)).toBe(true);
  });

  it('limite le nombre de lignes retournées', () => {
    const lines = readLastLogs(5);
    expect(lines.length).toBeLessThanOrEqual(5);
  });
});
