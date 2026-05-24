import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { EpisodeTimeline } from '../editing/timeline.js';

export interface SubtitleEntry {
  index: number;
  startTime: number;
  endTime: number;
  text: string;
}

export function secondsToSrtTime(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function secondsToVttTime(s: number): string {
  return secondsToSrtTime(s).replace(',', '.');
}

export function buildSubtitleEntries(timeline: EpisodeTimeline): SubtitleEntry[] {
  const entries: SubtitleEntry[] = [];
  let index = 1;
  for (const clip of timeline.clips) {
    if (!clip.subtitleText) continue;
    entries.push({
      index: index++,
      startTime: clip.startTime,
      endTime: clip.startTime + clip.duration,
      text: clip.subtitleText,
    });
  }
  return entries;
}

export function generateSrt(entries: SubtitleEntry[]): string {
  return entries.map(e =>
    `${e.index}\n${secondsToSrtTime(e.startTime)} --> ${secondsToSrtTime(e.endTime)}\n${e.text}`
  ).join('\n\n') + '\n';
}

export function generateVtt(entries: SubtitleEntry[]): string {
  const body = entries.map(e =>
    `${secondsToVttTime(e.startTime)} --> ${secondsToVttTime(e.endTime)}\n${e.text}`
  ).join('\n\n');
  return `WEBVTT\n\n${body}\n`;
}

export interface CaptionExport {
  srtPath: string;
  vttPath: string;
  entries: SubtitleEntry[];
}

export function exportCaptions(timeline: EpisodeTimeline, outputDir: string): CaptionExport {
  mkdirSync(outputDir, { recursive: true });
  const entries = buildSubtitleEntries(timeline);
  const epNum = String(timeline.episodeId).padStart(2, '0');
  const srtPath = join(outputDir, `episode-${epNum}.srt`);
  const vttPath = join(outputDir, `episode-${epNum}.vtt`);
  writeFileSync(srtPath, generateSrt(entries), 'utf-8');
  writeFileSync(vttPath, generateVtt(entries), 'utf-8');
  return { srtPath, vttPath, entries };
}

export function burnSubtitlesCmd(videoPath: string, srtPath: string, outputPath: string): string[] {
  const escaped = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  return [
    '-i', videoPath,
    `-vf`, `subtitles='${escaped}':force_style='FontSize=24,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2,Shadow=1'`,
    '-c:a', 'copy',
    outputPath,
  ];
}
