import { describe, it, expect } from 'vitest';
import { validateScene, validateSeries } from '../src/production/validator.js';
import type { Scene, Series, Episode } from '../src/parser/types.js';

const mockScene = (overrides: Partial<Scene> = {}): Scene => ({
  id: 1,
  title: 'Scène 1 — Test',
  timeStart: 0,
  timeEnd: 6,
  promptImage: 'Un balcon parisien, Saphir surgit dramatiquement, style Pixar ultra détaillé.',
  promptVideo: 'Même scène animée, zoom rapide, cartoon 3D, 6 secondes, 9:16 TikTok.',
  narration: 'Chaque matin, Saphir revient réclamer son territoire.',
  effects: ['zoom rapide anime', 'rugissement ridicule'],
  decor: ['vieux balcon haussmannien', 'ciel bleu'],
  ...overrides,
});

const mockEpisode = (scenes: Scene[]): Episode => ({
  id: 1,
  slug: 'episode-01',
  title: 'ÉPISODE 1 — TEST',
  scenes,
  format: 'detailed',
});

const mockSeries = (episodes: Episode[]): Series => ({
  title: 'SAPHIR VS PIOUPIOU',
  season: 'Saison 1',
  style: 'Pixar',
  format: '5 × 30s',
  structure: '5 × 6s',
  render: '3D',
  episodes,
  characters: [],
  audioStyle: { music: [], soundDesign: [] },
  technicalFormat: { video: [], recommendedTools: [] },
});

describe('validateScene — durée', () => {
  it('valide une scène de 6 secondes', () => {
    const result = validateScene(mockScene(), 1);
    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejette une scène de durée incorrecte', () => {
    const result = validateScene(mockScene({ timeEnd: 8 }), 1);
    const durationError = result.errors.find(e => e.includes('Durée'));
    expect(durationError).toBeTruthy();
    expect(result.isValid).toBe(false);
  });

  it('score de 100 pour une scène parfaite', () => {
    expect(validateScene(mockScene(), 1).score).toBe(100);
  });
});

describe('validateScene — prompt image', () => {
  it('erreur si prompt image absent', () => {
    const result = validateScene(mockScene({ promptImage: '' }), 1);
    expect(result.errors.some(e => e.includes('image'))).toBe(true);
  });

  it('erreur si prompt image trop court', () => {
    const result = validateScene(mockScene({ promptImage: 'Court' }), 1);
    expect(result.errors.some(e => e.includes('image'))).toBe(true);
  });

  it('pas d\'erreur si prompt image suffisant', () => {
    const result = validateScene(mockScene(), 1);
    expect(result.errors.some(e => e.includes('image'))).toBe(false);
  });
});

describe('validateScene — prompt vidéo', () => {
  it('erreur si prompt vidéo absent', () => {
    const result = validateScene(mockScene({ promptVideo: '' }), 1);
    expect(result.errors.some(e => e.includes('vidéo'))).toBe(true);
  });
});

describe('validateScene — narration', () => {
  it('warning si narration absente', () => {
    const result = validateScene(mockScene({ narration: '' }), 1);
    expect(result.warnings.some(w => w.includes('Narration'))).toBe(true);
    expect(result.isValid).toBe(true); // narration = warning, pas erreur
  });
});

describe('validateScene — effets et décor', () => {
  it('warning si aucun effet', () => {
    const result = validateScene(mockScene({ effects: [] }), 1);
    expect(result.warnings.some(w => w.includes('effet'))).toBe(true);
  });

  it('warning si aucun décor', () => {
    const result = validateScene(mockScene({ decor: [] }), 1);
    expect(result.warnings.some(w => w.includes('décor'))).toBe(true);
  });

  it('score réduit si effets et décor manquants', () => {
    const result = validateScene(mockScene({ effects: [], decor: [] }), 1);
    expect(result.score).toBeLessThan(100);
  });
});

describe('validateScene — score', () => {
  it('score minimum 0', () => {
    const result = validateScene(
      mockScene({ timeEnd: 10, promptImage: '', promptVideo: '', narration: '', effects: [], decor: [] }),
      1
    );
    expect(result.score).toBeGreaterThanOrEqual(0);
  });
});

describe('validateSeries', () => {
  it('rapport avec les bons totaux', () => {
    const series = mockSeries([
      mockEpisode([mockScene({ id: 1 }), mockScene({ id: 2 })]),
      mockEpisode([mockScene({ id: 1, timeEnd: 5 })]),
    ]);
    series.episodes[1].id = 2;

    const report = validateSeries(series);
    expect(report.totalScenes).toBe(3);
    expect(report.episodes).toHaveLength(2);
  });

  it('serie parfaite = score >= 80', () => {
    const series = mockSeries([
      mockEpisode([mockScene({ id: 1 }), mockScene({ id: 2 })]),
    ]);
    const report = validateSeries(series);
    expect(report.averageScore).toBeGreaterThanOrEqual(80);
  });

  it('série invalide = invalidScenes > 0', () => {
    const series = mockSeries([
      mockEpisode([mockScene({ id: 1, promptImage: '' })]),
    ]);
    const report = validateSeries(series);
    expect(report.invalidScenes).toBeGreaterThan(0);
  });

  it('generatedAt est une date ISO', () => {
    const series = mockSeries([mockEpisode([mockScene()])]);
    const report = validateSeries(series);
    expect(() => new Date(report.generatedAt)).not.toThrow();
    expect(report.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});
