import { mkdirSync, readdirSync, statSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { join, extname } from 'path';
import type { GeneratedAsset, AssetType } from '../providers/types.js';

export const ASSET_DIRS = {
  images:     'data/assets/images',
  videos:     'data/assets/videos',
  audio:      'data/assets/audio',
  thumbnails: 'data/assets/thumbnails',
  temp:       'data/assets/temp',
} as const;

export const ASSET_INDEX_FILE = 'data/assets/index.json';

export function initAssetDirs(): void {
  Object.values(ASSET_DIRS).forEach(dir => mkdirSync(dir, { recursive: true }));
}

export function getAssetDir(type: AssetType): string {
  switch (type) {
    case 'image':     return ASSET_DIRS.images;
    case 'video':     return ASSET_DIRS.videos;
    case 'voice':     return ASSET_DIRS.audio;
    case 'thumbnail': return ASSET_DIRS.thumbnails;
  }
}

export function saveAssetToIndex(asset: GeneratedAsset): void {
  const existing = loadAssetIndex();
  const idx = existing.findIndex(a => a.id === asset.id);
  if (idx >= 0) {
    existing[idx] = asset;
  } else {
    existing.push(asset);
  }
  mkdirSync('data/assets', { recursive: true });
  writeFileSync(ASSET_INDEX_FILE, JSON.stringify(existing, null, 2), 'utf-8');
}

export function loadAssetIndex(): GeneratedAsset[] {
  try {
    if (!existsSync(ASSET_INDEX_FILE)) return [];
    return JSON.parse(readFileSync(ASSET_INDEX_FILE, 'utf-8')) as GeneratedAsset[];
  } catch {
    return [];
  }
}

export function getAssetsByEpisode(episodeId: number): GeneratedAsset[] {
  return loadAssetIndex().filter(a => a.episodeId === episodeId);
}

export function getAssetsByScene(episodeId: number, sceneId: number): GeneratedAsset[] {
  return loadAssetIndex().filter(a => a.episodeId === episodeId && a.sceneId === sceneId);
}

export function getAssetsByType(type: AssetType): GeneratedAsset[] {
  return loadAssetIndex().filter(a => a.type === type);
}

export interface AssetStats {
  totalAssets: number;
  byType: Record<AssetType, number>;
  placeholders: number;
  real: number;
  diskSizeBytes: number;
}

export function computeAssetStats(): AssetStats {
  const assets = loadAssetIndex();
  const byType: Record<AssetType, number> = { image: 0, voice: 0, video: 0, thumbnail: 0 };
  let diskSizeBytes = 0;

  for (const a of assets) {
    byType[a.type]++;
    try {
      if (existsSync(a.localPath)) {
        diskSizeBytes += statSync(a.localPath).size;
      }
    } catch { /* ignore */ }
  }

  return {
    totalAssets: assets.length,
    byType,
    placeholders: assets.filter(a => a.isPlaceholder).length,
    real: assets.filter(a => !a.isPlaceholder).length,
    diskSizeBytes,
  };
}
