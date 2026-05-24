import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { VoiceGenParams, GeneratedAsset } from '../types.js';

export function writePlaceholderVoice(params: VoiceGenParams, provider: string): GeneratedAsset {
  mkdirSync(params.outputDir, { recursive: true });
  const id = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-${provider}-${Date.now()}`;
  const filename = `ep${String(params.episodeId).padStart(2,'0')}-sc${String(params.sceneId).padStart(2,'0')}-${provider}-script.txt`;
  const localPath = join(params.outputDir, filename);

  const content = [
    `SCRIPT NARRATION — PLACEHOLDER`,
    `================================`,
    `Épisode : ${params.episodeId}`,
    `Scène   : ${params.sceneId}`,
    `Provider: ${provider} (mode offline)`,
    `Langue  : ${params.language ?? 'fr'}`,
    ``,
    `TEXTE À SYNTHÉTISER :`,
    `« ${params.text} »`,
    ``,
    `Pour générer l'audio, configurez votre clé API dans .env`,
  ].join('\n');

  writeFileSync(localPath, content, 'utf-8');

  return {
    id, type: 'voice', provider,
    localPath, prompt: params.text,
    episodeId: params.episodeId, sceneId: params.sceneId,
    generatedAt: new Date().toISOString(), isPlaceholder: true,
    metadata: { language: params.language ?? 'fr', format: 'txt' },
  };
}
