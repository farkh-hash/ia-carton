import { describe, it, expect } from 'vitest';
import {
  initProductionStatus,
  updateSceneStatus,
  getSceneStatus,
  computeProductionStats,
} from '../src/production/status.js';
import type { Series, Episode, Scene } from '../src/parser/types.js';

const makeScene = (id: number): Scene => ({
  id,
  title: `Scène ${id}`,
  timeStart: (id - 1) * 6,
  timeEnd: id * 6,
  promptImage: 'prompt image test',
  promptVideo: 'prompt video test',
  narration: 'narration test',
  effects: ['effet1'],
  decor: ['décor1'],
});

const makeSeries = (): Series => ({
  title: 'SAPHIR VS PIOUPIOU',
  season: 'Saison 1',
  style: 'Pixar',
  format: '5 × 30s',
  structure: '5 × 6s',
  render: '3D',
  episodes: [
    {
      id: 1, slug: 'episode-01', title: 'Ép. 1',
      scenes: [makeScene(1), makeScene(2), makeScene(3)],
      format: 'detailed',
    } as Episode,
    {
      id: 2, slug: 'episode-02', title: 'Ép. 2',
      scenes: [makeScene(1), makeScene(2)],
      format: 'summary',
    } as Episode,
  ],
  characters: [],
  audioStyle: { music: [], soundDesign: [] },
  technicalFormat: { video: [], recommendedTools: [] },
});

describe('initProductionStatus', () => {
  it('crée une entrée par scène', () => {
    const series = makeSeries();
    const status = initProductionStatus(series);
    expect(status.scenes).toHaveLength(5); // 3 + 2
  });

  it('toutes les scènes sont en draft', () => {
    const status = initProductionStatus(makeSeries());
    status.scenes.forEach(s => expect(s.status).toBe('draft'));
  });

  it('titre de série correct', () => {
    const status = initProductionStatus(makeSeries());
    expect(status.seriesTitle).toBe('SAPHIR VS PIOUPIOU');
  });
});

describe('updateSceneStatus', () => {
  it('met à jour le statut d\'une scène', () => {
    const series = makeSeries();
    const status = initProductionStatus(series);
    const updated = updateSceneStatus(status, 1, 1, 'prompt_ready');
    expect(getSceneStatus(updated, 1, 1)).toBe('prompt_ready');
  });

  it('ne modifie pas les autres scènes', () => {
    const series = makeSeries();
    const status = initProductionStatus(series);
    const updated = updateSceneStatus(status, 1, 1, 'final_ready');
    expect(getSceneStatus(updated, 1, 2)).toBe('draft');
    expect(getSceneStatus(updated, 2, 1)).toBe('draft');
  });

  it('retourne un nouvel objet (immutabilité)', () => {
    const status = initProductionStatus(makeSeries());
    const updated = updateSceneStatus(status, 1, 1, 'image_generated');
    expect(updated).not.toBe(status);
  });

  it('updatedAt est une date ISO valide', () => {
    const status = initProductionStatus(makeSeries());
    const updated = updateSceneStatus(status, 1, 1, 'video_generated');
    expect(updated.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(() => new Date(updated.updatedAt)).not.toThrow();
  });
});

describe('getSceneStatus', () => {
  it('retourne draft pour scène inconnue', () => {
    const status = initProductionStatus(makeSeries());
    expect(getSceneStatus(status, 99, 99)).toBe('draft');
  });
});

describe('computeProductionStats', () => {
  it('compte correctement les statuts', () => {
    let status = initProductionStatus(makeSeries());
    status = updateSceneStatus(status, 1, 1, 'final_ready');
    status = updateSceneStatus(status, 1, 2, 'image_generated');
    status = updateSceneStatus(status, 2, 1, 'prompt_ready');

    const stats = computeProductionStats(status);
    expect(stats.final_ready).toBe(1);
    expect(stats.image_generated).toBe(1);
    expect(stats.prompt_ready).toBe(1);
    expect(stats.draft).toBe(2);
  });

  it('total des statuts = nombre total de scènes', () => {
    const status = initProductionStatus(makeSeries());
    const stats = computeProductionStats(status);
    const total = Object.values(stats).reduce((a, b) => a + b, 0);
    expect(total).toBe(status.scenes.length);
  });
});
