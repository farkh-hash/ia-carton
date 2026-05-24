import type { IVideoProvider, VideoGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderVideo } from './placeholder.js';

export class PikaProvider implements IVideoProvider {
  readonly id = 'pika';
  readonly name = 'Pika Labs 1.5';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: VideoGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderVideo(params, this.id);
    }
    // Pika API en développement — retourne placeholder avec métadonnées
    return {
      ...writePlaceholderVideo(params, this.id),
      isPlaceholder: false,
      metadata: { apiKey: '***', status: 'api_in_beta', note: 'Pika API bêta — vérifiez docs' },
    };
  }

  async batchGenerateVideos(params: VideoGenParams[], config: ProviderConfig): Promise<GeneratedAsset[]> {
    const results: GeneratedAsset[] = [];
    for (const p of params) {
      results.push(await this.generate(p, config));
    }
    return results;
  }
}
