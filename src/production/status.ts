import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import type {
  Series,
  SceneStatus,
  SceneProductionStatus,
  ProductionStatus,
} from '../parser/types.js';

export function initProductionStatus(series: Series): ProductionStatus {
  const scenes: SceneProductionStatus[] = [];
  for (const ep of series.episodes) {
    for (const scene of ep.scenes) {
      scenes.push({
        episodeId: ep.id,
        sceneId: scene.id,
        status: 'draft',
        updatedAt: new Date().toISOString(),
      });
    }
  }
  return {
    seriesTitle: series.title,
    updatedAt: new Date().toISOString(),
    scenes,
  };
}

export function loadOrInitStatus(series: Series, outputDir: string): ProductionStatus {
  const filePath = join(outputDir, 'production-status.json');
  if (existsSync(filePath)) {
    try {
      const data = JSON.parse(readFileSync(filePath, 'utf-8')) as ProductionStatus;
      // Fusionne : ajoute les scènes manquantes (ex: après parsing d'un nouveau fichier)
      const merged = initProductionStatus(series);
      for (const existing of data.scenes) {
        const idx = merged.scenes.findIndex(
          s => s.episodeId === existing.episodeId && s.sceneId === existing.sceneId
        );
        if (idx !== -1) {
          merged.scenes[idx] = existing;
        }
      }
      return { ...merged, updatedAt: new Date().toISOString() };
    } catch {
      return initProductionStatus(series);
    }
  }
  return initProductionStatus(series);
}

export function saveProductionStatus(status: ProductionStatus, outputDir: string): string {
  mkdirSync(outputDir, { recursive: true });
  const filePath = join(outputDir, 'production-status.json');
  writeFileSync(filePath, JSON.stringify(status, null, 2), 'utf-8');
  return filePath;
}

export function updateSceneStatus(
  status: ProductionStatus,
  episodeId: number,
  sceneId: number,
  newStatus: SceneStatus,
  notes?: string
): ProductionStatus {
  return {
    ...status,
    updatedAt: new Date().toISOString(),
    scenes: status.scenes.map(s =>
      s.episodeId === episodeId && s.sceneId === sceneId
        ? { ...s, status: newStatus, updatedAt: new Date().toISOString(), ...(notes !== undefined ? { notes } : {}) }
        : s
    ),
  };
}

export function getSceneStatus(
  status: ProductionStatus,
  episodeId: number,
  sceneId: number
): SceneStatus {
  return (
    status.scenes.find(s => s.episodeId === episodeId && s.sceneId === sceneId)?.status ?? 'draft'
  );
}

export function computeProductionStats(status: ProductionStatus): Record<SceneStatus, number> {
  const counts: Record<SceneStatus, number> = {
    draft: 0,
    prompt_ready: 0,
    image_generated: 0,
    video_generated: 0,
    voice_ready: 0,
    final_ready: 0,
  };
  for (const s of status.scenes) {
    counts[s.status]++;
  }
  return counts;
}
