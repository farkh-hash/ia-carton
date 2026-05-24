import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, existsSync, readFileSync } from 'fs';
import {
  generateSrt,
  generateVtt,
  secondsToSrtTime,
  secondsToVttTime,
  buildSubtitleEntries,
  exportCaptions,
} from '../src/subtitles/index.js';
import type { SubtitleEntry } from '../src/subtitles/index.js';
import type { EpisodeTimeline } from '../src/editing/timeline.js';

const TEST_DIR = 'tests/fixtures/subtitles-out';

const mockTimeline: EpisodeTimeline = {
  episodeId: 1,
  title: 'LE BALCON MAUDIT',
  totalDuration: 30,
  hasAllVideos: false,
  hasAllAudio: false,
  missingScenes: [],
  clips: [
    { episodeId: 1, sceneId: 1, duration: 6, startTime: 0,  isVideoPlaceholder: true, isAudioPlaceholder: true, subtitleText: 'Saphir se réveille.' },
    { episodeId: 1, sceneId: 2, duration: 6, startTime: 6,  isVideoPlaceholder: true, isAudioPlaceholder: true, subtitleText: 'Il voit le pigeon.' },
    { episodeId: 1, sceneId: 3, duration: 6, startTime: 12, isVideoPlaceholder: true, isAudioPlaceholder: true },
    { episodeId: 1, sceneId: 4, duration: 6, startTime: 18, isVideoPlaceholder: true, isAudioPlaceholder: true, subtitleText: 'La chasse commence.' },
    { episodeId: 1, sceneId: 5, duration: 6, startTime: 24, isVideoPlaceholder: true, isAudioPlaceholder: true, subtitleText: 'Pioupiou s\'échappe.' },
  ],
};

describe('secondsToSrtTime', () => {
  it('formate 0s correctement', () => {
    expect(secondsToSrtTime(0)).toBe('00:00:00,000');
  });

  it('formate 6.5s correctement', () => {
    expect(secondsToSrtTime(6.5)).toBe('00:00:06,500');
  });

  it('formate 90s correctement', () => {
    expect(secondsToSrtTime(90)).toBe('00:01:30,000');
  });

  it('formate 3661s correctement', () => {
    expect(secondsToSrtTime(3661)).toBe('01:01:01,000');
  });
});

describe('secondsToVttTime', () => {
  it('utilise le point comme séparateur ms', () => {
    expect(secondsToVttTime(6.5)).toBe('00:00:06.500');
  });

  it('ne contient pas de virgule', () => {
    expect(secondsToVttTime(10)).not.toContain(',');
  });
});

describe('buildSubtitleEntries', () => {
  it('ne crée pas d\'entrée pour les clips sans texte', () => {
    const entries = buildSubtitleEntries(mockTimeline);
    expect(entries.length).toBe(4);
  });

  it('les index sont séquentiels à partir de 1', () => {
    const entries = buildSubtitleEntries(mockTimeline);
    entries.forEach((e, i) => expect(e.index).toBe(i + 1));
  });

  it('les timestamps correspondent aux startTime des clips', () => {
    const entries = buildSubtitleEntries(mockTimeline);
    expect(entries[0]?.startTime).toBe(0);
    expect(entries[0]?.endTime).toBe(6);
  });
});

describe('generateSrt', () => {
  it('génère un SRT valide', () => {
    const entries: SubtitleEntry[] = [
      { index: 1, startTime: 0, endTime: 6, text: 'Bonjour monde' },
    ];
    const srt = generateSrt(entries);
    expect(srt).toContain('1\n');
    expect(srt).toContain('00:00:00,000 --> 00:00:06,000');
    expect(srt).toContain('Bonjour monde');
  });

  it('gère plusieurs entrées', () => {
    const entries: SubtitleEntry[] = [
      { index: 1, startTime: 0, endTime: 6, text: 'Un' },
      { index: 2, startTime: 6, endTime: 12, text: 'Deux' },
    ];
    const srt = generateSrt(entries);
    expect(srt).toContain('1\n');
    expect(srt).toContain('2\n');
  });
});

describe('generateVtt', () => {
  it('commence par WEBVTT', () => {
    const entries: SubtitleEntry[] = [
      { index: 1, startTime: 0, endTime: 6, text: 'Test' },
    ];
    expect(generateVtt(entries)).toMatch(/^WEBVTT/);
  });

  it('utilise le point comme séparateur ms', () => {
    const entries: SubtitleEntry[] = [
      { index: 1, startTime: 0, endTime: 6, text: 'Test' },
    ];
    const vtt = generateVtt(entries);
    expect(vtt).toContain('00:00:00.000 --> 00:00:06.000');
  });
});

describe('exportCaptions', () => {
  beforeEach(() => mkdirSync(TEST_DIR, { recursive: true }));
  afterEach(() => { if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true }); });

  it('crée les fichiers SRT et VTT', () => {
    const result = exportCaptions(mockTimeline, TEST_DIR);
    expect(existsSync(result.srtPath)).toBe(true);
    expect(existsSync(result.vttPath)).toBe(true);
  });

  it('le SRT contient les textes de narration', () => {
    const result = exportCaptions(mockTimeline, TEST_DIR);
    const srt = readFileSync(result.srtPath, 'utf-8');
    expect(srt).toContain('Saphir se réveille.');
  });

  it('le VTT commence par WEBVTT', () => {
    const result = exportCaptions(mockTimeline, TEST_DIR);
    const vtt = readFileSync(result.vttPath, 'utf-8');
    expect(vtt).toMatch(/^WEBVTT/);
  });

  it('retourne les entrées construites', () => {
    const result = exportCaptions(mockTimeline, TEST_DIR);
    expect(result.entries.length).toBeGreaterThan(0);
  });
});
