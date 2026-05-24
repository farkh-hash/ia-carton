import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import { VOICE_PROVIDERS, getVoiceProvider } from '../src/providers/voice/index.js';
import type { VoiceGenParams, ProviderConfig } from '../src/providers/types.js';

const TEST_DIR = 'tests/fixtures/voice-out';

const baseParams: VoiceGenParams = {
  text: 'Saphir regarde le pigeon depuis son balcon avec convoitise.',
  episodeId: 1,
  sceneId: 1,
  outputDir: TEST_DIR,
  language: 'fr',
};

const noKeyConfig: ProviderConfig = {};
const withKeyConfig: ProviderConfig = { apiKey: 'fake-elevenlabs-key' };

describe('VOICE_PROVIDERS registry', () => {
  it('contient 3 providers', () => {
    expect(VOICE_PROVIDERS).toHaveLength(3);
  });

  it('IDs uniques', () => {
    const ids = VOICE_PROVIDERS.map(p => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('getVoiceProvider retourne elevenlabs par défaut', () => {
    const p = getVoiceProvider('unknown');
    expect(p.id).toBe('elevenlabs');
  });

  it('getVoiceProvider retourne xtts par son id', () => {
    const p = getVoiceProvider('xtts');
    expect(p.id).toBe('xtts');
  });

  it('getVoiceProvider retourne bark par son id', () => {
    const p = getVoiceProvider('bark');
    expect(p.id).toBe('bark');
  });
});

describe('ElevenLabsProvider — mode offline', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('isAvailable retourne false sans clé', () => {
    const p = getVoiceProvider('elevenlabs');
    expect(p.isAvailable(noKeyConfig)).toBe(false);
  });

  it('isAvailable retourne true avec clé', () => {
    const p = getVoiceProvider('elevenlabs');
    expect(p.isAvailable(withKeyConfig)).toBe(true);
  });

  it('génère un placeholder texte sans clé', async () => {
    const p = getVoiceProvider('elevenlabs');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.isPlaceholder).toBe(true);
    expect(asset.type).toBe('voice');
    expect(existsSync(asset.localPath)).toBe(true);
  });

  it('le placeholder contient le texte de narration', async () => {
    const p = getVoiceProvider('elevenlabs');
    const asset = await p.generate(baseParams, noKeyConfig);
    const { readFileSync } = await import('fs');
    const content = readFileSync(asset.localPath, 'utf-8');
    expect(content).toContain(baseParams.text);
  });
});

describe('XTTSProvider — mode offline', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('génère un placeholder sans serveur local', async () => {
    const p = getVoiceProvider('xtts');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.isPlaceholder).toBe(true);
  });
});

describe('BarkProvider — mode offline', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('génère un placeholder sans serveur local', async () => {
    const p = getVoiceProvider('bark');
    const asset = await p.generate(baseParams, noKeyConfig);
    expect(asset.isPlaceholder).toBe(true);
  });
});
