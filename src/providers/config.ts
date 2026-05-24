import type { ProviderConfig } from './types.js';

export interface StudioConfig {
  image: {
    provider: string;
    config: ProviderConfig;
  };
  voice: {
    provider: string;
    config: ProviderConfig;
  };
  video: {
    provider: string;
    config: ProviderConfig;
  };
  offline: boolean;
  retryAttempts: number;
  timeout: number;
}

function getEnv(key: string): string | undefined {
  return process.env[key];
}

export function loadStudioConfig(): StudioConfig {
  const openaiKey = getEnv('OPENAI_API_KEY');
  const replicateKey = getEnv('REPLICATE_API_KEY');
  const stabilityKey = getEnv('STABILITY_API_KEY');
  const elevenLabsKey = getEnv('ELEVENLABS_API_KEY');
  const runwayKey = getEnv('RUNWAY_API_KEY');
  const pikaKey = getEnv('PIKA_API_KEY');
  const lumaKey = getEnv('LUMA_API_KEY');
  const comfyuiUrl = getEnv('COMFYUI_URL') ?? 'http://localhost:8188';
  const auto1111Url = getEnv('AUTO1111_URL') ?? 'http://localhost:7860';
  const xttsUrl = getEnv('XTTS_URL') ?? 'http://localhost:8020';

  const hasAnyKey = !!(openaiKey || replicateKey || stabilityKey || elevenLabsKey || runwayKey);

  // Sélection automatique du provider image
  let imageProvider = 'offline';
  if (openaiKey) imageProvider = 'openai';
  else if (replicateKey) imageProvider = 'replicate';
  else if (stabilityKey) imageProvider = 'stability';
  else if (getEnv('COMFYUI_ENABLED') === 'true') imageProvider = 'comfyui';
  else if (getEnv('AUTO1111_ENABLED') === 'true') imageProvider = 'auto1111';

  // Sélection automatique du provider voix
  let voiceProvider = 'offline';
  if (elevenLabsKey) voiceProvider = 'elevenlabs';
  else if (getEnv('XTTS_ENABLED') === 'true') voiceProvider = 'xtts';
  else if (getEnv('BARK_ENABLED') === 'true') voiceProvider = 'bark';

  // Sélection automatique du provider vidéo
  let videoProvider = 'offline';
  if (runwayKey) videoProvider = 'runway';
  else if (pikaKey) videoProvider = 'pika';
  else if (lumaKey) videoProvider = 'luma';

  return {
    image: {
      provider: imageProvider,
      config: {
        apiKey: openaiKey ?? replicateKey ?? stabilityKey,
        baseUrl: comfyuiUrl,
        model: getEnv('IMAGE_MODEL') ?? 'dall-e-3',
        timeout: 60000,
      },
    },
    voice: {
      provider: voiceProvider,
      config: {
        apiKey: elevenLabsKey,
        baseUrl: xttsUrl,
        model: getEnv('ELEVENLABS_VOICE_ID') ?? 'Rachel',
        timeout: 30000,
      },
    },
    video: {
      provider: videoProvider,
      config: {
        apiKey: runwayKey ?? pikaKey ?? lumaKey,
        model: getEnv('VIDEO_MODEL') ?? 'gen3a_turbo',
        timeout: 120000,
      },
    },
    offline: !hasAnyKey,
    retryAttempts: parseInt(getEnv('RETRY_ATTEMPTS') ?? '3', 10),
    timeout: parseInt(getEnv('REQUEST_TIMEOUT') ?? '60000', 10),
  };
}

export function validateConfig(config: StudioConfig): string[] {
  const warnings: string[] = [];
  if (config.image.provider === 'offline') warnings.push('Aucune clé API image — mode placeholder activé');
  if (config.voice.provider === 'offline') warnings.push('Aucune clé API voix — mode placeholder activé');
  if (config.video.provider === 'offline') warnings.push('Aucune clé API vidéo — mode placeholder activé');
  return warnings;
}
