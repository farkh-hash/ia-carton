import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const MEMORY_DIR = 'data/memory';

export interface CharacterState {
  characterId: string;
  name: string;
  episodeId: number;
  sceneId: number;
  location: string;
  emotionalState: string;
  props: string[];
  appearance: string;
  timestamp: string;
}

export interface ContinuityIssue {
  type: 'location' | 'prop' | 'emotion' | 'appearance';
  severity: 'warning' | 'error';
  description: string;
  episodeId: number;
  sceneId: number;
  characterId: string;
}

export interface CharacterMemory {
  characterId: string;
  name: string;
  history: CharacterState[];
  latestState: CharacterState | null;
  updatedAt: string;
}

export const DEFAULT_CHARACTERS: Record<string, Partial<CharacterState>> = {
  saphir: { name: 'Saphir', appearance: 'chat roux, yeux verts, taille moyenne', props: [] },
  pioupiou: { name: 'Pioupiou', appearance: 'pigeon gris-bleu, tache dorée sur la tête', props: [] },
};

function getMemoryPath(characterId: string): string {
  return join(MEMORY_DIR, `${characterId}-memory.json`);
}

export function loadCharacterMemory(characterId: string): CharacterMemory {
  const path = getMemoryPath(characterId);
  try {
    if (!existsSync(path)) {
      return {
        characterId,
        name: DEFAULT_CHARACTERS[characterId]?.name ?? characterId,
        history: [],
        latestState: null,
        updatedAt: new Date().toISOString(),
      };
    }
    return JSON.parse(readFileSync(path, 'utf-8')) as CharacterMemory;
  } catch {
    return { characterId, name: characterId, history: [], latestState: null, updatedAt: new Date().toISOString() };
  }
}

export function persistCharacterState(state: CharacterState): void {
  mkdirSync(MEMORY_DIR, { recursive: true });
  const memory = loadCharacterMemory(state.characterId);
  memory.history.push(state);
  memory.latestState = state;
  memory.updatedAt = new Date().toISOString();
  writeFileSync(getMemoryPath(state.characterId), JSON.stringify(memory, null, 2), 'utf-8');
}

export function getLatestState(characterId: string, upToEpisode?: number): CharacterState | null {
  const memory = loadCharacterMemory(characterId);
  if (!upToEpisode) return memory.latestState;
  const filtered = memory.history.filter(s => s.episodeId <= upToEpisode);
  return filtered[filtered.length - 1] ?? null;
}

export function emotionalStateTracking(characterId: string): Array<{ episodeId: number; sceneId: number; emotion: string }> {
  const memory = loadCharacterMemory(characterId);
  return memory.history.map(s => ({
    episodeId: s.episodeId,
    sceneId: s.sceneId,
    emotion: s.emotionalState,
  }));
}

export function propTracking(characterId: string): Array<{ episodeId: number; sceneId: number; props: string[] }> {
  const memory = loadCharacterMemory(characterId);
  return memory.history.map(s => ({
    episodeId: s.episodeId,
    sceneId: s.sceneId,
    props: s.props,
  }));
}

export function continuityValidation(characterId: string): ContinuityIssue[] {
  const memory = loadCharacterMemory(characterId);
  const issues: ContinuityIssue[] = [];
  const history = memory.history;

  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1]!;
    const curr = history[i]!;

    // Check location consistency (même épisode)
    if (prev.episodeId === curr.episodeId && prev.sceneId + 1 === curr.sceneId) {
      const prevLoc = prev.location.toLowerCase();
      const currLoc = curr.location.toLowerCase();
      if (prevLoc && currLoc && prevLoc !== currLoc && !currLoc.includes('déplace') && !currLoc.includes('vers')) {
        issues.push({
          type: 'location',
          severity: 'warning',
          description: `${characterId} était à "${prev.location}", maintenant à "${curr.location}" sans transition`,
          episodeId: curr.episodeId,
          sceneId: curr.sceneId,
          characterId,
        });
      }
    }

    // Check prop continuity
    const disappearedProps = prev.props.filter(p => !curr.props.includes(p));
    if (disappearedProps.length > 0 && prev.episodeId === curr.episodeId) {
      issues.push({
        type: 'prop',
        severity: 'warning',
        description: `Accessoire(s) disparu(s) sans explication : ${disappearedProps.join(', ')}`,
        episodeId: curr.episodeId,
        sceneId: curr.sceneId,
        characterId,
      });
    }
  }

  return issues;
}

export function clearCharacterMemory(characterId: string): void {
  const path = getMemoryPath(characterId);
  if (existsSync(path)) {
    const memory = loadCharacterMemory(characterId);
    memory.history = [];
    memory.latestState = null;
    memory.updatedAt = new Date().toISOString();
    writeFileSync(path, JSON.stringify(memory, null, 2), 'utf-8');
  }
}
