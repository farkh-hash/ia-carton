import type { IVoiceProvider } from '../types.js';
import { ElevenLabsProvider } from './elevenlabs.js';
import { XTTSProvider } from './xtts.js';
import { BarkProvider } from './bark.js';

export const VOICE_PROVIDERS: IVoiceProvider[] = [
  new ElevenLabsProvider(),
  new XTTSProvider(),
  new BarkProvider(),
];

export function getVoiceProvider(id: string): IVoiceProvider {
  return VOICE_PROVIDERS.find(p => p.id === id) ?? new ElevenLabsProvider();
}

export { ElevenLabsProvider, XTTSProvider, BarkProvider };
