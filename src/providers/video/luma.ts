import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IVideoProvider, VideoGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderVideo } from './placeholder.js';

export class LumaProvider implements IVideoProvider {
  readonly id = 'luma';
  readonly name = 'Luma AI Dream Machine';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: VideoGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderVideo(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-luma-${Date.now()}`;
    try {
      const res = await fetch('https://api.lumalabs.ai/dream-machine/v1/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: params.promptVideo,
          loop: false,
          aspect_ratio: params.aspectRatio,
        }),
        signal: AbortSignal.timeout(config.timeout ?? 120000),
      });

      if (!res.ok) throw new Error(`Luma error: ${res.status}`);
      const data = await res.json() as { id?: string; state?: string };

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-luma.json`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, JSON.stringify(data, null, 2), 'utf-8');

      return {
        id, type: 'video', provider: this.id, localPath,
        prompt: params.promptVideo, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { taskId: data.id, state: data.state },
      };
    } catch {
      return writePlaceholderVideo(params, `${this.id}-error`);
    }
  }

  async batchGenerateVideos(params: VideoGenParams[], config: ProviderConfig): Promise<GeneratedAsset[]> {
    const results: GeneratedAsset[] = [];
    for (const p of params) {
      results.push(await this.generate(p, config));
    }
    return results;
  }
}
