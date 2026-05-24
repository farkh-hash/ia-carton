import { loadAssetIndex } from '../assets/index.js';
import type { Episode } from '../parser/types.js';

export interface SceneClip {
  episodeId: number;
  sceneId: number;
  videoPath?: string;
  audioPath?: string;
  imagePath?: string;
  isVideoPlaceholder: boolean;
  isAudioPlaceholder: boolean;
  duration: number;
  startTime: number;
  subtitleText?: string;
  sceneTitle?: string;
}

export interface EpisodeTimeline {
  episodeId: number;
  title: string;
  totalDuration: number;
  clips: SceneClip[];
  hasAllVideos: boolean;
  hasAllAudio: boolean;
  missingScenes: number[];
}

export function buildEpisodeTimeline(episode: Episode): EpisodeTimeline {
  const assets = loadAssetIndex();
  let startTime = 0;
  const clips: SceneClip[] = [];
  const missingScenes: number[] = [];

  for (const scene of episode.scenes) {
    const sceneAssets = assets.filter(a => a.episodeId === episode.id && a.sceneId === scene.id);
    const videoAsset = sceneAssets.find(a => a.type === 'video');
    const audioAsset = sceneAssets.find(a => a.type === 'voice');
    const imageAsset = sceneAssets.find(a => a.type === 'image');
    const duration = scene.duration ?? 6;

    if (!videoAsset && !imageAsset) missingScenes.push(scene.id);

    clips.push({
      episodeId: episode.id,
      sceneId: scene.id,
      videoPath: videoAsset?.localPath,
      audioPath: audioAsset?.localPath,
      imagePath: imageAsset?.localPath,
      isVideoPlaceholder: videoAsset?.isPlaceholder ?? true,
      isAudioPlaceholder: audioAsset?.isPlaceholder ?? true,
      duration,
      startTime,
      subtitleText: scene.narration ?? scene.dialogue,
      sceneTitle: scene.title,
    });

    startTime += duration;
  }

  return {
    episodeId: episode.id,
    title: episode.title,
    totalDuration: startTime,
    clips,
    hasAllVideos: clips.every(c => !c.isVideoPlaceholder),
    hasAllAudio: clips.every(c => !c.isAudioPlaceholder),
    missingScenes,
  };
}

export function buildConcatManifest(clips: SceneClip[]): string {
  return clips
    .filter(c => c.videoPath)
    .map(c => `file '${c.videoPath!.replace(/\\/g, '/')}'\nduration ${c.duration}`)
    .join('\n');
}
