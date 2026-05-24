import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { IVoiceProvider, VoiceGenParams, GeneratedAsset, ProviderConfig } from '../types.js';
import { writePlaceholderVoice } from './placeholder.js';

export class ElevenLabsProvider implements IVoiceProvider {
  readonly id = 'elevenlabs';
  readonly name = 'ElevenLabs';

  isAvailable(config: ProviderConfig): boolean {
    return !!config.apiKey;
  }

  async generate(params: VoiceGenParams, config: ProviderConfig): Promise<GeneratedAsset> {
    if (!this.isAvailable(config)) {
      return writePlaceholderVoice(params, this.id);
    }

    const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-elevenlabs-${Date.now()}`;
    const voiceId = config.model ?? 'Rachel';

    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': config.apiKey!,
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg',
        },
        body: JSON.stringify({
          text: params.text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
        signal: AbortSignal.timeout(config.timeout ?? 30000),
      });

      if (!res.ok) throw new Error(`ElevenLabs error: ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());

      mkdirSync(params.outputDir, { recursive: true });
      const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-elevenlabs.mp3`;
      const localPath = join(params.outputDir, filename);
      writeFileSync(localPath, buffer);

      return {
        id, type: 'voice', provider: this.id, localPath,
        prompt: params.text, episodeId: params.episodeId, sceneId: params.sceneId,
        generatedAt: new Date().toISOString(), isPlaceholder: false,
        metadata: { voiceId, format: 'mp3', model: 'eleven_multilingual_v2' },
      };
    } catch {
      return writePlaceholderVoice(params, `${this.id}-error`);
    }
  }

  async mergeNarration(assets: GeneratedAsset[], outputPath: string): Promise<string> {
    // Liste les fichiers audio pour montage manuel ou FFmpeg
    const manifest = assets.map(a => a.localPath).join('\n');
    writeFileSync(outputPath, manifest, 'utf-8');
    return outputPath;
  }
}
