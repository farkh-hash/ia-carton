import { describe, it, expect } from 'vitest';
import { buildEpisodeTimeline, buildConcatManifest } from '../src/editing/timeline.js';
import type { Episode } from '../src/parser/types.js';

// Episode factice sans assets dans l'index (tout en placeholder)
const episode: Episode = {
  id: 1,
  title: 'ÉPISODE 1 — LE BALCON MAUDIT',
  synopsis: 'Saphir et Pioupiou.',
  theme: 'chat vs pigeon',
  scenes: [
    { id: 1, title: 'Scène 1', description: 'Ouverture', duration: 6, imagePrompt: 'test', atmosphere: 'calme', narration: 'Saphir se réveille.' },
    { id: 2, title: 'Scène 2', description: 'Plan 2',    duration: 6, imagePrompt: 'test2', atmosphere: 'tendue', narration: 'Il voit le pigeon.' },
    { id: 3, title: 'Scène 3', description: 'Tension',   duration: 6, imagePrompt: 'test3', atmosphere: 'haute', narration: 'Saphir bondit.' },
    { id: 4, title: 'Scène 4', description: 'Climax',    duration: 6, imagePrompt: 'test4', atmosphere: 'intense' },
    { id: 5, title: 'Scène 5', description: 'Fin',       duration: 6, imagePrompt: 'test5', atmosphere: 'détendue', narration: 'Pioupiou s\'échappe.' },
  ],
};

describe('buildEpisodeTimeline', () => {
  it('crée une timeline pour un épisode', () => {
    const tl = buildEpisodeTimeline(episode);
    expect(tl.episodeId).toBe(1);
    expect(tl.clips).toHaveLength(5);
  });

  it('calcule totalDuration = somme des durées', () => {
    const tl = buildEpisodeTimeline(episode);
    expect(tl.totalDuration).toBe(30);
  });

  it('les startTime sont cumulatifs', () => {
    const tl = buildEpisodeTimeline(episode);
    expect(tl.clips[0]?.startTime).toBe(0);
    expect(tl.clips[1]?.startTime).toBe(6);
    expect(tl.clips[2]?.startTime).toBe(12);
    expect(tl.clips[3]?.startTime).toBe(18);
    expect(tl.clips[4]?.startTime).toBe(24);
  });

  it('chaque clip a le bon episodeId et sceneId', () => {
    const tl = buildEpisodeTimeline(episode);
    tl.clips.forEach((clip, i) => {
      expect(clip.episodeId).toBe(1);
      expect(clip.sceneId).toBe(i + 1);
    });
  });

  it('le texte de narration est extrait', () => {
    const tl = buildEpisodeTimeline(episode);
    expect(tl.clips[0]?.subtitleText).toBe('Saphir se réveille.');
    expect(tl.clips[3]?.subtitleText).toBeUndefined();
  });

  it('isVideoPlaceholder est true sans assets', () => {
    const tl = buildEpisodeTimeline(episode);
    expect(tl.clips.every(c => c.isVideoPlaceholder)).toBe(true);
  });

  it('hasAllVideos est false sans assets', () => {
    const tl = buildEpisodeTimeline(episode);
    expect(tl.hasAllVideos).toBe(false);
  });

  it('retourne le titre de l\'épisode', () => {
    const tl = buildEpisodeTimeline(episode);
    expect(tl.title).toBe(episode.title);
  });
});

describe('buildConcatManifest', () => {
  it('retourne une chaîne vide si aucun clip avec vidéo', () => {
    const tl = buildEpisodeTimeline(episode);
    const manifest = buildConcatManifest(tl.clips);
    expect(manifest).toBe('');
  });

  it('génère le manifest pour des clips avec vidéo', () => {
    const clips = [
      { episodeId: 1, sceneId: 1, videoPath: 'data/assets/videos/sc1.mp4',
        isVideoPlaceholder: false, isAudioPlaceholder: true, duration: 6, startTime: 0 },
      { episodeId: 1, sceneId: 2, videoPath: 'data/assets/videos/sc2.mp4',
        isVideoPlaceholder: false, isAudioPlaceholder: true, duration: 6, startTime: 6 },
    ];
    const manifest = buildConcatManifest(clips);
    expect(manifest).toContain("file 'data/assets/videos/sc1.mp4'");
    expect(manifest).toContain('duration 6');
  });
});
