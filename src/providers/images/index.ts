import type { IImageProvider } from '../types.js';
import { OpenAIImageProvider } from './openai.js';
import { ReplicateImageProvider } from './replicate.js';
import { StabilityImageProvider } from './stability.js';
import { ComfyUIProvider } from './comfyui.js';
import { Auto1111Provider } from './auto1111.js';

export const IMAGE_PROVIDERS: IImageProvider[] = [
  new OpenAIImageProvider(),
  new ReplicateImageProvider(),
  new StabilityImageProvider(),
  new ComfyUIProvider(),
  new Auto1111Provider(),
];

export function getImageProvider(id: string): IImageProvider {
  const provider = IMAGE_PROVIDERS.find(p => p.id === id);
  if (!provider) {
    // Fallback : provider offline (retourne un placeholder SVG)
    return new OpenAIImageProvider();
  }
  return provider;
}

export { OpenAIImageProvider, ReplicateImageProvider, StabilityImageProvider, ComfyUIProvider, Auto1111Provider };
