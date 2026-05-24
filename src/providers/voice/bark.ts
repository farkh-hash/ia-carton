import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IVoiceProvider, VoiceGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderVoice } from './placeholder.js';

export class BarkProvider implements IVoiceProvider {
  readonly id = 'bark';
  readonly name = 'Bark (local Suno)';

  isAvailable(config: ProviderConfig): boolean {
    return !!(config.baseUrl && config.baseUrl !== 'http://localhost:9090');
  }

  async generate(params: VoiceGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderVoice(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-bark-${Date.now()}`;
    const baseUrl = config.baseUrl ?? 'http://localhost:9090';

    try {
      const res = await fetch(`${baseUrl}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text_prompt: params.text,
          history_prompt: 'v2/fr_speaker_0',
        }),
        signal: AbortSignal.timeout(config.timeout ?? 60000),
      });

      if (!res.ok) throw new Error(`Bark error: ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-bark.wav`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, buffer);

      return {
        id, type: 'voice', provider: this.id, localPath,
        prompt: params.text, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { format: 'wav' },
      };
    } catch {
      return writePlaceholderVoice(params, `${this.id}-error`);
    }
  }

  async mergeNarration(assets: GeneratedAsset[], outputPath: string): Promise<string> {
    const manifest = assets.map(a => a.localPath).join('\n');
    writeFileSync(outputPath, manifest, 'utf-8');
    return outputPath;
  }
}
