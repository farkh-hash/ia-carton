import type { IVideoProvider, VideoGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderVideo } from './placeholder.js';

export class StableVideoProvider implements IVideoProvider {
  readonly id = 'stablevideo';
  readonly name = 'Stable Video Diffusion';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: VideoGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderVideo(params, this.id);
    }
    // SVD via Replicate ou Stability AI
    return writePlaceholderVideo(params, this.id);
  }

  async batchGenerateVideos(params: VideoGenParams[], config: ProviderConfig): Promise<GeneratedAsset[]> {
    const results: GeneratedAsset[] = [];
    for (const p of params) {
      results.push(await this.generate(p, config));
    }
    return results;
  }
}
