export interface Scene {
  id: number;
  title: string;
  timeStart: number;
  timeEnd: number;
  promptImage: string;
  promptVideo: string;
  narration: string;
  effects: string[];
  decor: string[];
  description?: string;
  imagePrompt?: string;
  videoPrompt?: string;
  atmosphere?: string;
  dialogue?: string;
  duration?: number;
}

export interface Episode {
  id: number;
  slug: string;
  title: string;
  synopsis?: string;
  theme?: string;
  keyMoments?: string[];
  scenes: Scene[];
  dominantEffects?: string[];
  decors?: string[];
  format: 'detailed' | 'summary';
}

export interface Character {
  name: string;
  traits: string[];
}

export interface AudioStyle {
  music: string[];
  soundDesign: string[];
}

export interface TechnicalFormat {
  video: string[];
  recommendedTools: string[];
}

export interface Series {
  title: string;
  season: string;
  style: string;
  format: string;
  structure: string;
  render: string;
  episodes: Episode[];
  characters: Character[];
  audioStyle: AudioStyle;
  technicalFormat: TechnicalFormat;
}

export interface ParseResult {
  series: Series;
  errors: string[];
  warnings: string[];
}

// === Phase 2 — Production Studio ===

export type SceneStatus =
  | 'draft'
  | 'prompt_ready'
  | 'image_generated'
  | 'video_generated'
  | 'voice_ready'
  | 'final_ready';

export const SCENE_STATUS_ORDER: SceneStatus[] = [
  'draft',
  'prompt_ready',
  'image_generated',
  'video_generated',
  'voice_ready',
  'final_ready',
];

export const SCENE_STATUS_LABELS: Record<SceneStatus, string> = {
  draft: 'Brouillon',
  prompt_ready: 'Prompts prêts',
  image_generated: 'Image générée',
  video_generated: 'Vidéo générée',
  voice_ready: 'Voix prête',
  final_ready: 'Final',
};

export interface SceneProductionStatus {
  episodeId: number;
  sceneId: number;
  status: SceneStatus;
  updatedAt: string;
  notes?: string;
}

export interface ProductionStatus {
  seriesTitle: string;
  updatedAt: string;
  scenes: SceneProductionStatus[];
}

export interface SceneValidation {
  id?: number;
  sceneId: number;
  episodeId: number;
  errors: string[];
  warnings: string[];
  score: number;
  isValid: boolean;
}

export interface EpisodeValidation {
  episodeId: number;
  episodeTitle: string;
  scenes: SceneValidation[];
  validCount: number;
  averageScore: number;
}

export interface ValidationReport {
  seriesTitle: string;
  generatedAt: string;
  totalScenes: number;
  validScenes: number;
  invalidScenes: number;
  averageScore: number;
  episodes: EpisodeValidation[];
}

export type ToolName = 'runway' | 'pika' | 'luma' | 'midjourney' | 'comfyui';

export interface Preset {
  id: ToolName;
  name: string;
  imagePromptSuffix: string;
  videoPromptSuffix: string;
  maxPromptLength: number;
  aspectRatio: string;
  notes: string;
  supportsVideo: boolean;
  supportsImage: boolean;
}
