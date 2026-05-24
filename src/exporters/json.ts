import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Series, Episode } from '../parser/types.js';

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

export function exportSeriesJson(series: Series, outputDir: string): string {
  ensureDir(outputDir);
  const filePath = join(outputDir, 'series.json');
  const payload = {
    title: series.title,
    season: series.season,
    style: series.style,
    format: series.format,
    structure: series.structure,
    render: series.render,
    totalEpisodes: series.episodes.length,
    totalScenes: series.episodes.reduce((acc, ep) => acc + ep.scenes.length, 0),
    totalDuration: `${series.episodes.length * 30}s`,
    characters: series.characters,
    audioStyle: series.audioStyle,
    technicalFormat: series.technicalFormat,
    episodes: series.episodes.map(ep => ({
      id: ep.id,
      slug: ep.slug,
      title: ep.title,
      format: ep.format,
      theme: ep.theme,
      sceneCount: ep.scenes.length,
    })),
  };
  writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8');
  return filePath;
}

export function exportEpisodeJson(episode: Episode, outputDir: string): string {
  ensureDir(outputDir);
  const filePath = join(outputDir, `${episode.slug}.json`);
  writeFileSync(filePath, JSON.stringify(episode, null, 2), 'utf-8');
  return filePath;
}

export function exportAllEpisodesJson(series: Series, outputDir: string): string[] {
  return series.episodes.map(ep => exportEpisodeJson(ep, outputDir));
}
