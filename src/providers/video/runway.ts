import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IVideoProvider, VideoGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderVideo } from './placeholder.js';

export class RunwayProvider implements IVideoProvider {
  readonly id = 'runway';
  readonly name = 'Runway ML Gen-3 Alpha';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: VideoGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderVideo(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-runway-${Date.now()}`;
    try {
      const res = await fetch('https://api.dev.runwayml.com/v1/image_to_video', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          'X-Runway-Version': '2024-11-06',
        },
        body: JSON.stringify({
          model: config.model ?? 'gen3a_turbo',
          promptText: params.promptVideo,
          duration: params.duration,
          ratio: params.aspectRatio === '9:16' ? '720:1280' : '1280:720',
        }),
        signal: AbortSignal.timeout(config.timeout ?? 120000),
      });

      if (!res.ok) throw new Error(`Runway error: ${res.status}`);
      const data = await res.json() as { id?: string; url?: string };

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-runway.json`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, JSON.stringify(data, null, 2), 'utf-8');

      return {
        id, type: 'video', provider: this.id, localPath, remoteUrl: data.url,
        prompt: params.promptVideo, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { taskId: data.id, model: config.model ?? 'gen3a_turbo' },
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
