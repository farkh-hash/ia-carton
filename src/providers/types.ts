export type AssetType = 'image' | 'voice' | 'video' | 'thumbnail';

export interface GeneratedAsset {
  id: string;
  type: AssetType;
  provider: string;
  localPath: string;
  remoteUrl?: string;
  prompt: string;
  episodeId: number;
  sceneId: number;
  generatedAt: string;
  durationMs?: number;
  isPlaceholder: boolean;
  metadata: Record<string, unknown>;
}

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  timeout?: number;
}

export interface ImageGenParams {
  prompt: string;
  negativePrompt?: string;
  width: number;
  height: number;
  episodeId: number;
  sceneId: number;
  outputDir: string;
}

export interface VoiceGenParams {
  text: string;
  voiceId?: string;
  episodeId: number;
  sceneId: number;
  outputDir: string;
  language?: string;
}

export interface VideoGenParams {
  promptVideo: string;
  promptImage?: string;
  imagePath?: string;
  duration: number;
  aspectRatio: string;
  episodeId: number;
  sceneId: number;
  outputDir: string;
}

export interface IImageProvider {
  readonly id: string;
  readonly name: string;
  isAvailable(config: ProviderConfig): boolean;
  generate(params: ImageGenParams, config: ProviderConfig): Promise<GeneratedAsset>;
  generateBatch(params: ImageGenParams[], config: ProviderConfig): Promise<GeneratedAsset[]>;
  saveMetadata(asset: GeneratedAsset, outputDir: string): void;
}

export interface IVoiceProvider {
  readonly id: string;
  readonly name: string;
  isAvailable(config: ProviderConfig): boolean;
  generate(params: VoiceGenParams, config: ProviderConfig): Promise<GeneratedAsset>;
  mergeNarration(assets: GeneratedAsset[], outputPath: string): Promise<string>;
}

export interface IVideoProvider {
  readonly id: string;
  readonly name: string;
  isAvailable(config: ProviderConfig): boolean;
  generate(params: VideoGenParams, config: ProviderConfig): Promise<GeneratedAsset>;
  batchGenerateVideos(params: VideoGenParams[], config: ProviderConfig): Promise<GeneratedAsset[]>;
}
