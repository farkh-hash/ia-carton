import { existsSync } from 'fs';
import { isFFmpegAvailable, runFFmpeg } from './ffmpeg.js';

export interface AudioResult {
  outputPath: string;
  mock: boolean;
  success: boolean;
  error?: string;
}

export function normalizeAudio(inputPath: string, outputPath: string, targetLufs = -14): AudioResult {
  if (!isFFmpegAvailable() || !existsSync(inputPath)) {
    return { outputPath: inputPath, mock: true, success: true };
  }

  const result = runFFmpeg([
    '-i', inputPath,
    '-af', `loudnorm=I=${targetLufs}:TP=-1.5:LRA=11`,
    '-c:v', 'copy',
    outputPath,
  ]);

  return {
    outputPath: result.success ? outputPath : inputPath,
    mock: !result.success,
    success: result.success,
    error: result.error,
  };
}

export function mixAudioTracks(
  voiceoverPath: string,
  musicPath: string,
  outputPath: string,
  voiceVolume = 1.0,
  musicVolume = 0.15
): AudioResult {
  if (!isFFmpegAvailable() || !existsSync(voiceoverPath)) {
    return { outputPath: voiceoverPath, mock: true, success: true };
  }

  const inputs = existsSync(musicPath)
    ? ['-i', voiceoverPath, '-i', musicPath,
       '-filter_complex', `[0:a]volume=${voiceVolume}[v];[1:a]volume=${musicVolume}[m];[v][m]amix=inputs=2:duration=first[out]`,
       '-map', '[out]', outputPath]
    : ['-i', voiceoverPath, '-af', `volume=${voiceVolume}`, outputPath];

  const result = runFFmpeg(inputs);
  return {
    outputPath: result.success ? outputPath : voiceoverPath,
    mock: !result.success,
    success: result.success,
    error: result.error,
  };
}
