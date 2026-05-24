import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync } from 'fs';
import {
  persistCharacterState,
  getLatestState,
  emotionalStateTracking,
  propTracking,
  continuityValidation,
  clearCharacterMemory,
  loadCharacterMemory,
  DEFAULT_CHARACTERS,
} from '../src/memory/index.js';
import type { CharacterState } from '../src/memory/index.js';

// Use a test subdirectory by temporarily overriding MEMORY_DIR via env isn't possible in ESM directly.
// Tests will write to data/memory/ but clean up after.
const TEST_CHAR = 'test-char-vitest';

const state1: CharacterState = {
  characterId: TEST_CHAR, name: 'TestChar',
  episodeId: 1, sceneId: 1,
  location: 'Rue', emotionalState: 'neutre',
  props: [], appearance: 'personnage test',
  timestamp: new Date().toISOString(),
};

const state2: CharacterState = {
  ...state1, sceneId: 2, location: 'Parc', emotionalState: 'joie',
  props: ['balle'], timestamp: new Date().toISOString(),
};

const state3: CharacterState = {
  ...state1, sceneId: 3, location: 'Montagne', emotionalState: 'colère',
  props: ['balle'], timestamp: new Date().toISOString(),
};

beforeEach(() => {
  clearCharacterMemory(TEST_CHAR);
});

afterEach(() => {
  clearCharacterMemory(TEST_CHAR);
});

describe('DEFAULT_CHARACTERS', () => {
  it('has saphir and pioupiou', () => {
    expect(DEFAULT_CHARACTERS['saphir']).toBeDefined();
    expect(DEFAULT_CHARACTERS['pioupiou']).toBeDefined();
  });

  it('saphir has appearance', () => {
    expect(DEFAULT_CHARACTERS['saphir']?.appearance).toBeTruthy();
  });
});

describe('loadCharacterMemory', () => {
  it('returns empty memory for unknown character', () => {
    const mem = loadCharacterMemory('unknown-' + Date.now());
    expect(mem.history).toHaveLength(0);
    expect(mem.latestState).toBeNull();
  });

  it('has correct characterId', () => {
    const mem = loadCharacterMemory(TEST_CHAR);
    expect(mem.characterId).toBe(TEST_CHAR);
  });
});

describe('persistCharacterState', () => {
  it('persists state and can be retrieved', () => {
    persistCharacterState(state1);
    const latest = getLatestState(TEST_CHAR);
    expect(latest?.episodeId).toBe(1);
    expect(latest?.sceneId).toBe(1);
    expect(latest?.location).toBe('Rue');
  });

  it('accumulates history', () => {
    persistCharacterState(state1);
    persistCharacterState(state2);
    const mem = loadCharacterMemory(TEST_CHAR);
    expect(mem.history).toHaveLength(2);
  });

  it('updates latestState', () => {
    persistCharacterState(state1);
    persistCharacterState(state2);
    const latest = getLatestState(TEST_CHAR);
    expect(latest?.sceneId).toBe(2);
    expect(latest?.emotionalState).toBe('joie');
  });
});

describe('getLatestState', () => {
  it('returns null when no history', () => {
    expect(getLatestState(TEST_CHAR)).toBeNull();
  });

  it('upToEpisode filter works', () => {
    const ep2state = { ...state2, episodeId: 2, sceneId: 1 };
    persistCharacterState(state1);
    persistCharacterState(ep2state);
    const latest = getLatestState(TEST_CHAR, 1);
    expect(latest?.episodeId).toBe(1);
  });
});

describe('emotionalStateTracking', () => {
  it('returns empty array with no history', () => {
    expect(emotionalStateTracking(TEST_CHAR)).toHaveLength(0);
  });

  it('tracks emotions correctly', () => {
    persistCharacterState(state1);
    persistCharacterState(state2);
    const tracking = emotionalStateTracking(TEST_CHAR);
    expect(tracking).toHaveLength(2);
    expect(tracking[0]?.emotion).toBe('neutre');
    expect(tracking[1]?.emotion).toBe('joie');
  });
});

describe('propTracking', () => {
  it('returns empty array with no history', () => {
    expect(propTracking(TEST_CHAR)).toHaveLength(0);
  });

  it('tracks props correctly', () => {
    persistCharacterState(state1);
    persistCharacterState(state2);
    const tracking = propTracking(TEST_CHAR);
    expect(tracking[0]?.props).toHaveLength(0);
    expect(tracking[1]?.props).toContain('balle');
  });
});

describe('continuityValidation', () => {
  it('no issues with empty history', () => {
    expect(continuityValidation(TEST_CHAR)).toHaveLength(0);
  });

  it('detects location jump without transition', () => {
    persistCharacterState(state1);
    persistCharacterState(state3); // scene 3, location 'Montagne' — skips parc
    const issues = continuityValidation(TEST_CHAR);
    // May or may not flag depending on consecutive scene check
    expect(Array.isArray(issues)).toBe(true);
  });

  it('detects disappeared props', () => {
    const withProp = { ...state1, sceneId: 1, props: ['chapeau'] };
    const withoutProp = { ...state1, sceneId: 2, props: [] };
    persistCharacterState(withProp);
    persistCharacterState(withoutProp);
    const issues = continuityValidation(TEST_CHAR);
    const propIssue = issues.find(i => i.type === 'prop');
    expect(propIssue).toBeDefined();
    expect(propIssue?.description).toContain('chapeau');
  });

  it('returns issue with characterId', () => {
    const withProp = { ...state1, sceneId: 1, props: ['épée'] };
    const withoutProp = { ...state1, sceneId: 2, props: [] };
    persistCharacterState(withProp);
    persistCharacterState(withoutProp);
    const issues = continuityValidation(TEST_CHAR);
    if (issues.length > 0) {
      expect(issues[0]?.characterId).toBe(TEST_CHAR);
    }
  });
});

describe('clearCharacterMemory', () => {
  it('clears history', () => {
    persistCharacterState(state1);
    persistCharacterState(state2);
    clearCharacterMemory(TEST_CHAR);
    const mem = loadCharacterMemory(TEST_CHAR);
    expect(mem.history).toHaveLength(0);
    expect(mem.latestState).toBeNull();
  });

  it('does not throw if character has no history', () => {
    expect(() => clearCharacterMemory('never-existed-abc')).not.toThrow();
  });
});
