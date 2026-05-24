import { describe, expect, it } from 'vitest';
import type { Episode, Scene } from '../src/parser/types.js';
import {
  AGENT_REGISTRY,
  buildImprovedScenes,
  runAllAgents,
} from '../src/agents/index.js';
import {
  analyzeSceneCinematicQuality,
  buildCinematicReport,
  detectVisualContinuityIssues,
  improveCameraDirection,
  scoreEpisodePacing,
  suggestTransitions,
} from '../src/cinematic/index.js';
import {
  createSoundEffectList,
  generateMusicPrompt,
  suggestMoodByScene,
} from '../src/music/index.js';
import {
  getLipSyncToolInfo,
  prepareLipSyncAssets,
  validateLipSyncInputs,
} from '../src/lipsync/index.js';
import type { LipSyncTool } from '../src/lipsync/index.js';

function scene(overrides: Partial<Scene>): Scene {
  const id = overrides.id ?? 1;
  return {
    id,
    title: `Scene ${id}`,
    timeStart: (id - 1) * 6,
    timeEnd: id * 6,
    promptImage: 'plan large lumineux de Saphir et Pioupiou dans un decor cartoon detaille',
    promptVideo: 'travelling lent avec mouvement de camera fluide et action lisible',
    narration: 'Saphir observe Pioupiou et prepare une replique dramatique.',
    effects: ['lumiere', 'poussiere'],
    decor: ['toit au soleil', 'ville'],
    ...overrides,
  };
}

const sampleScenes: Scene[] = [
  scene({ id: 1, effects: ['lumiere', 'soleil'], decor: ['toit au soleil', 'ville'] }),
  scene({ id: 2, promptImage: 'portrait intense de Saphir', promptVideo: 'zoom rapide', effects: ['explosion', 'fumee', 'saut'], decor: ['ruelle sombre'] }),
  scene({ id: 3, narration: 'Pioupiou tremble soudainement dans une ambiance dramatique!', effects: ['tonnerre'], decor: ['nuit', 'toit'] }),
  scene({ id: 4, timeEnd: 30, effects: [], decor: ['studio lumineux'], promptVideo: 'plan fixe simple' }),
  scene({ id: 5, narration: 'Victoire triomphante de Saphir face a Pioupiou!', effects: ['victoire', 'confettis'], decor: ['place publique'] }),
];

const episode: Episode = {
  id: 1,
  slug: 'episode-1',
  title: 'Episode 1 - Test Phase 6',
  theme: 'duel cartoon',
  keyMoments: ['confrontation', 'victoire'],
  scenes: sampleScenes,
  dominantEffects: ['explosion', 'lumiere', 'victoire'],
  decors: ['toit', 'ruelle', 'place'],
  format: 'detailed',
};

describe('phase 6 agents', () => {
  for (const agent of AGENT_REGISTRY) {
    it(`${agent.id} exposes a stable agent contract`, () => {
      expect(agent.id.length).toBeGreaterThan(0);
      expect(agent.name.length).toBeGreaterThan(0);
      expect(typeof agent.analyzeScene).toBe('function');
      expect(typeof agent.analyzeEpisode).toBe('function');
    });

    it(`${agent.id} returns an episode analysis result`, () => {
      const result = agent.analyzeEpisode(episode);
      expect(result.agentId).toBe(agent.id);
      expect(result.episodeId).toBe(episode.id);
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(100);
      expect(Array.isArray(result.suggestions)).toBe(true);
    });

    for (const sc of sampleScenes) {
      it(`${agent.id} analyzes scene ${sc.id}`, () => {
        const result = agent.analyzeScene(sc, episode);
        expect(result.agentId).toBe(agent.id);
        expect(result.sceneId).toBe(sc.id);
        expect(result.episodeId).toBe(episode.id);
        expect(result.processedAt).toMatch(/T/);
      });
    }
  }

  it('runs all modular agents on episode and scenes', () => {
    const report = runAllAgents(episode);
    expect(report.agentResults).toHaveLength(AGENT_REGISTRY.length * (episode.scenes.length + 1));
  });

  it('computes a bounded average agent score', () => {
    const report = runAllAgents(episode);
    expect(report.avgScore).toBeGreaterThanOrEqual(0);
    expect(report.avgScore).toBeLessThanOrEqual(100);
  });

  it('collects agent suggestions consistently', () => {
    const report = runAllAgents(episode);
    const counted = report.agentResults.reduce((sum, result) => sum + result.suggestions.length, 0);
    expect(report.totalSuggestions).toBe(counted);
  });

  for (const sc of sampleScenes) {
    it(`builds improved-scene entry for scene ${sc.id}`, () => {
      const improved = buildImprovedScenes(episode).find(item => item.sceneId === sc.id);
      expect(improved).toBeDefined();
      expect(improved?.episodeId).toBe(episode.id);
      expect(improved?.original.promptImage).toBe(sc.promptImage);
      expect(improved?.appliedSuggestions).toBeGreaterThanOrEqual(0);
    });
  }
});

describe('phase 6 cinematic scoring', () => {
  const scoreKeys = ['visualRichness', 'narrativeClarity', 'emotionalImpact', 'technicalQuality', 'overall'] as const;

  for (const sc of sampleScenes) {
    for (const key of scoreKeys) {
      it(`scores ${key} for scene ${sc.id} in the 0-100 range`, () => {
        const score = analyzeSceneCinematicQuality(sc, episode.id);
        expect(score[key]).toBeGreaterThanOrEqual(0);
        expect(score[key]).toBeLessThanOrEqual(100);
      });
    }

    it(`assigns a cinematic grade to scene ${sc.id}`, () => {
      const score = analyzeSceneCinematicQuality(sc, episode.id);
      expect(['A', 'B', 'C', 'D', 'F']).toContain(score.grade);
    });

    it(`suggests camera direction for scene ${sc.id}`, () => {
      const direction = improveCameraDirection(sc);
      expect(direction.sceneId).toBe(sc.id);
      expect(direction.shotType.length).toBeGreaterThan(0);
      expect(direction.cameraMovement.length).toBeGreaterThan(0);
      expect(direction.rationale.length).toBeGreaterThan(0);
    });
  }

  const transitions = suggestTransitions(episode).transitions;
  for (const transition of transitions) {
    it(`creates transition ${transition.fromSceneId}-${transition.toSceneId}`, () => {
      expect(transition.duration).toBeGreaterThanOrEqual(0);
      expect(['cut', 'dissolve', 'wipe', 'fade', 'smash-cut', 'match-cut']).toContain(transition.type);
    });
  }

  it('creates one transition between each adjacent scene', () => {
    expect(transitions).toHaveLength(episode.scenes.length - 1);
  });

  it('detects visual continuity issues as structured warnings', () => {
    const issues = detectVisualContinuityIssues(episode);
    expect(Array.isArray(issues)).toBe(true);
    for (const issue of issues) {
      expect(['lighting', 'color', 'prop', 'location', 'costume']).toContain(issue.type);
      expect(['warning', 'error']).toContain(issue.severity);
    }
  });

  it('scores episode pacing with a tension curve per scene', () => {
    const pacing = scoreEpisodePacing(episode);
    expect(pacing.tensionCurve).toHaveLength(episode.scenes.length);
    expect(pacing.score).toBeGreaterThanOrEqual(0);
    expect(pacing.score).toBeLessThanOrEqual(100);
  });

  it('builds a complete cinematic report', () => {
    const report = buildCinematicReport(episode);
    expect(report.scores).toHaveLength(episode.scenes.length);
    expect(report.transitions.transitions).toHaveLength(episode.scenes.length - 1);
    expect(report.avgScore).toBeGreaterThanOrEqual(0);
  });
});

describe('phase 6 music and sound design', () => {
  for (const sc of sampleScenes) {
    it(`suggests mood for scene ${sc.id}`, () => {
      const mood = suggestMoodByScene(sc);
      expect(mood.sceneId).toBe(sc.id);
      expect(mood.intensity).toBeGreaterThanOrEqual(0);
      expect(mood.intensity).toBeLessThanOrEqual(100);
    });
  }

  const musicPrompt = generateMusicPrompt(episode);
  for (const field of ['episodeId', 'mood', 'tempo', 'genre', 'duration', 'generatorPrompt'] as const) {
    it(`generates music prompt field ${field}`, () => {
      expect(musicPrompt[field]).toBeDefined();
    });
  }

  it('uses episode duration in the music prompt', () => {
    const expected = episode.scenes.reduce((sum, sc) => sum + (sc.timeEnd - sc.timeStart), 0);
    expect(musicPrompt.duration).toBe(expected);
  });

  it('provides instruments for generated music', () => {
    expect(musicPrompt.instruments.length).toBeGreaterThan(0);
  });

  const soundEffects = createSoundEffectList(episode);
  for (const sc of sampleScenes) {
    it(`creates sound effects for scene ${sc.id}`, () => {
      expect(soundEffects.some(effect => effect.sceneId === sc.id)).toBe(true);
    });
  }

  for (const effect of soundEffects.slice(0, 20)) {
    it(`structures sound effect ${effect.id}`, () => {
      expect(effect.episodeId).toBe(episode.id);
      expect(effect.timecode).toMatch(/^00:/);
      expect(effect.duration).toBeGreaterThan(0);
      expect(effect.searchTerms.length).toBeGreaterThan(0);
    });
  }
});

describe('phase 6 lip sync planning', () => {
  const tools: LipSyncTool[] = ['wav2lip', 'sadtalker', 'musetalk'];

  for (const tool of tools) {
    it(`documents tool ${tool}`, () => {
      const info = getLipSyncToolInfo(tool);
      expect(info.minAudioSeconds).toBeGreaterThan(0);
      expect(info.minImageRes.length).toBeGreaterThan(0);
      expect(info.notes.length).toBeGreaterThan(0);
    });

    for (const sc of sampleScenes) {
      it(`prepares ${tool} assets for scene ${sc.id}`, () => {
        const assets = prepareLipSyncAssets(sc, episode, tool);
        expect(assets).toHaveLength(2);
        expect(assets.every(asset => asset.tool === tool)).toBe(true);
        expect(assets.every(asset => asset.episodeId === episode.id)).toBe(true);
      });
    }
  }

  const assets = prepareLipSyncAssets(sampleScenes[0], episode, 'sadtalker');
  const validations = validateLipSyncInputs(assets);

  for (const validation of validations) {
    it(`validates lip sync asset ${validation.assetId}`, () => {
      expect(validation.assetId.length).toBeGreaterThan(0);
      expect(Array.isArray(validation.errors)).toBe(true);
      expect(Array.isArray(validation.warnings)).toBe(true);
      expect(typeof validation.readyForProcessing).toBe('boolean');
    });
  }
});
