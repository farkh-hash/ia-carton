import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Series, ProductionStatus } from '../parser/types.js';
import { getSceneStatus } from '../production/status.js';

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

function csvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportProductionCsv(
  series: Series,
  status: ProductionStatus,
  outputDir: string
): string {
  ensureDir(outputDir);

  const headers = [
    'Episode ID',
    'Episode Title',
    'Episode Format',
    'Scene ID',
    'Scene Title',
    'Time Start (s)',
    'Time End (s)',
    'Duration (s)',
    'Status',
    'Image Prompt Length',
    'Video Prompt Length',
    'Has Narration',
    'Narration Length',
    'Effects Count',
    'Decor Count',
    'Notes',
  ];

  const rows: string[] = [headers.join(',')];

  for (const ep of series.episodes) {
    for (const scene of ep.scenes) {
      const sceneStatus = status.scenes.find(
        s => s.episodeId === ep.id && s.sceneId === scene.id
      );
      const row = [
        csvCell(ep.id),
        csvCell(ep.title),
        csvCell(ep.format),
        csvCell(scene.id),
        csvCell(scene.title),
        csvCell(scene.timeStart),
        csvCell(scene.timeEnd),
        csvCell(scene.timeEnd - scene.timeStart),
        csvCell(getSceneStatus(status, ep.id, scene.id)),
        csvCell(scene.promptImage.length),
        csvCell(scene.promptVideo.length),
        csvCell(scene.narration ? 'oui' : 'non'),
        csvCell(scene.narration.length),
        csvCell(scene.effects.length),
        csvCell(scene.decor.length),
        csvCell(sceneStatus?.notes ?? ''),
      ].join(',');
      rows.push(row);
    }
  }

  const content = rows.join('\n');
  const filePath = join(outputDir, 'production-tracker.csv');
  writeFileSync(filePath, '﻿' + content, 'utf-8'); // BOM pour Excel
  return filePath;
}
