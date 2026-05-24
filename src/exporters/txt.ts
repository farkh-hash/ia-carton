import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Series } from '../parser/types.js';
import {
  buildImagePromptsFile,
  buildVideoPromptsFile,
  buildNarrationFile,
} from '../prompts/index.js';

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
}

export function exportPromptsTxt(series: Series, outputDir: string): string[] {
  ensureDir(outputDir);
  const files: string[] = [];

  const imagePath = join(outputDir, 'prompts-image.txt');
  writeFileSync(imagePath, buildImagePromptsFile(series), 'utf-8');
  files.push(imagePath);

  const videoPath = join(outputDir, 'prompts-video.txt');
  writeFileSync(videoPath, buildVideoPromptsFile(series), 'utf-8');
  files.push(videoPath);

  const narrationPath = join(outputDir, 'narration.txt');
  writeFileSync(narrationPath, buildNarrationFile(series), 'utf-8');
  files.push(narrationPath);

  return files;
}
