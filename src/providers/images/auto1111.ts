import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IImageProvider, ImageGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderImage, writeMetadata } from './placeholder.js';

export class Auto1111Provider implements IImageProvider {
  readonly id = 'auto1111';
  readonly name = 'AUTOMATIC1111 (local)';

  isAvailable(config: ProviderConfig): boolean {
    return !!(config.baseUrl && config.baseUrl !== 'http://localhost:7860');
  }

  async generate(params: ImageGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderImage(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-auto1111-${Date.now()}`;
    const baseUrl = config.baseUrl ?? 'http://localhost:7860';

    try {
      const res = await fetch(`${baseUrl}/sdapi/v1/txt2img`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: params.prompt,
          negative_prompt: params.negativePrompt ?? 'ugly, blurry, low quality',
          width: params.width, height: params.height,
          steps: 25, cfg_scale: 7, sampler_name: 'DPM++ 2M Karras',
        }),
        signal: AbortSignal.timeout(config.timeout ?? 60000),
      });

      if (!res.ok) throw new Error(`Auto1111 error: ${res.status}`);
      const data = await res.json() as { images?: string[] };
      const b64 = data.images?.[0] ?? '';

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-auto1111.png`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, Buffer.from(b64, 'base64'));

      return {
        id, type: 'image', provider: this.id, localPath,
        prompt: params.prompt, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { format: 'png', steps: 25 },
      };
    } catch {
      return writePlaceholderImage(params, `${this.id}-error`);
    }
  }

  async generateBatch(params: ImageGenParams[], config: ProviderConfig): Promise<GeneratedAsset[]> {
    const results: GeneratedAsset[] = [];
    for (const p of params) {
      results.push(await this.generate(p, config));
    }
    return results;
  }

  saveMetadata(asset: GeneratedAsset, outputDir: string): void {
    writeMetadata(asset, outputDir);
  }
}
