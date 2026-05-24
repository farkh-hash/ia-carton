import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IVoiceProvider, VoiceGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderVoice } from './placeholder.js';

export class XTTSProvider implements IVoiceProvider {
  readonly id = 'xtts';
  readonly name = 'XTTS v2 (local)';

  isAvailable(config: ProviderConfig): boolean {
    // XTTS est local, disponible si l'URL n'est pas la valeur par défaut
    return !!(config.baseUrl && config.baseUrl !== 'http://localhost:8020');
  }

  async generate(params: VoiceGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderVoice(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-xtts-${Date.now()}`;
    const baseUrl = config.baseUrl ?? 'http://localhost:8020';

    try {
      const res = await fetch(`${baseUrl}/tts_to_audio/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: params.text,
          speaker_wav: 'french_male',
          language: params.language ?? 'fr',
        }),
        signal: AbortSignal.timeout(config.timeout ?? 30000),
      });

      if (!res.ok) throw new Error(`XTTS error: ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-xtts.wav`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, buffer);

      return {
        id, type: 'voice', provider: this.id, localPath,
        prompt: params.text, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { language: params.language ?? 'fr', format: 'wav' },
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
