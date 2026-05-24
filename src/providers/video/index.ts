import type { IVideoProvider } from '../types.js';
import { RunwayProvider } from './runway.js';
import { PikaProvider } from './pika.js';
import { LumaProvider } from './luma.js';
import { StableVideoProvider } from './stablevideo.js';

export const VIDEO_PROVIDERS: IVideoProvider[] = [
  new RunwayProvider(),
  new PikaProvider(),
  new LumaProvider(),
  new StableVideoProvider(),
];

export function getVideoProvider(id: string): IVideoProvider {
  return VIDEO_PROVIDERS.find(p => p.id === id) ?? new RunwayProvider();
}

export { RunwayProvider, PikaProvider, LumaProvider, StableVideoProvider };
