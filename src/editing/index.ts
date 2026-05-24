export { buildEpisodeTimeline, buildConcatManifest } from './timeline.js';
export type { EpisodeTimeline, SceneClip } from './timeline.js';

export { mergeSceneVideos, attachVoiceover } from './merger.js';
export type { MergeResult } from './merger.js';

export { normalizeAudio, mixAudioTracks } from './audio.js';
export type { AudioResult } from './audio.js';

export {
  exportEpisode,
  saveEditReport,
  saveFinalAssets,
  generatePublishingChecklist,
  validateEpisodeExport,
  FINAL_DIR,
} from './exporter.js';
export type { ExportResult, EditReport } from './exporter.js';

export { isFFmpegAvailable, getFFmpegVersion, runFFmpeg, resetFFmpegCache } from './ffmpeg.js';
export type { FFmpegResult } from './ffmpeg.js';
