import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import type { Series } from '../parser/types.js';

export type SeasonStatus = 'draft' | 'production' | 'rendering' | 'complete';

export interface SeasonConfig {
  id: number;
  name: string;
  slug: string;
  sourceFile: string;
  inputDir: string;
  outputDir: string;
  assetsDir: string;
  finalDir: string;
  episodeCount: number;
  status: SeasonStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SeasonRegistry {
  seasons: SeasonConfig[];
  activeSeason: number;
  updatedAt: string;
}

const SEASONS_DIR = 'data/seasons';
const REGISTRY_FILE = join(SEASONS_DIR, 'registry.json');

export function getSeasonDirs(seasonId: number): { inputDir: string; outputDir: string; assetsDir: string; finalDir: string } {
  const slug = `season-${String(seasonId).padStart(2, '0')}`;
  return {
    inputDir:  join(SEASONS_DIR, slug, 'input'),
    outputDir: join(SEASONS_DIR, slug, 'output'),
    assetsDir: join(SEASONS_DIR, slug, 'assets'),
    finalDir:  join(SEASONS_DIR, slug, 'final'),
  };
}

export function createSeason(id: number, episodeCount = 5, sourceFile = 'serie.md'): SeasonConfig {
  const slug = `season-${String(id).padStart(2, '0')}`;
  const dirs = getSeasonDirs(id);
  Object.values(dirs).forEach(d => mkdirSync(d, { recursive: true }));

  const config: SeasonConfig = {
    id, name: `Saison ${id}`, slug, sourceFile,
    ...dirs,
    episodeCount, status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  writeFileSync(join(SEASONS_DIR, slug, 'season.json'), JSON.stringify(config, null, 2), 'utf-8');
  return config;
}

export function loadSeasonConfig(seasonId: number): SeasonConfig | null {
  const slug = `season-${String(seasonId).padStart(2, '0')}`;
  const path = join(SEASONS_DIR, slug, 'season.json');
  try {
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, 'utf-8')) as SeasonConfig;
  } catch { return null; }
}

export function updateSeasonStatus(seasonId: number, status: SeasonStatus): boolean {
  const slug = `season-${String(seasonId).padStart(2, '0')}`;
  const path = join(SEASONS_DIR, slug, 'season.json');
  const config = loadSeasonConfig(seasonId);
  if (!config) return false;
  config.status = status;
  config.updatedAt = new Date().toISOString();
  writeFileSync(path, JSON.stringify(config, null, 2), 'utf-8');
  return true;
}

export function loadRegistry(): SeasonRegistry {
  try {
    if (!existsSync(REGISTRY_FILE)) return { seasons: [], activeSeason: 1, updatedAt: new Date().toISOString() };
    return JSON.parse(readFileSync(REGISTRY_FILE, 'utf-8')) as SeasonRegistry;
  } catch { return { seasons: [], activeSeason: 1, updatedAt: new Date().toISOString() }; }
}

export function saveRegistry(registry: SeasonRegistry): void {
  mkdirSync(SEASONS_DIR, { recursive: true });
  registry.updatedAt = new Date().toISOString();
  writeFileSync(REGISTRY_FILE, JSON.stringify(registry, null, 2), 'utf-8');
}

export function registerSeason(config: SeasonConfig): void {
  const registry = loadRegistry();
  const idx = registry.seasons.findIndex(s => s.id === config.id);
  if (idx >= 0) registry.seasons[idx] = config;
  else registry.seasons.push(config);
  saveRegistry(registry);
}

export function getSourceFilePath(seasonId: number): string {
  const config = loadSeasonConfig(seasonId);
  if (config) return resolve(config.inputDir, config.sourceFile);
  return resolve('data/input', 'MINI-SERIE_SAPHIR_VS_PIOUPIOU.md');
}

export function listSeasons(): SeasonConfig[] {
  return loadRegistry().seasons;
}
