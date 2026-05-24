import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import type { Scene, Episode } from '../parser/types.js';

const LIPSYNC_DIR = 'data/lipsync';

export type LipSyncTool = 'wav2lip' | 'sadtalker' | 'musetalk';
export type LipSyncStatus = 'pending' | 'ready' | 'missing_audio' | 'missing_image' | 'not_applicable';

export interface LipSyncAsset {
  id: string;
  sceneId: number;
  episodeId: number;
  characterId: string;
  audioPath: string;
  imagePath: string;
  outputPath: string;
  tool: LipSyncTool;
  status: LipSyncStatus;
  qualityHint: 'good' | 'acceptable' | 'poor';
  notes: string[];
}

export interface LipSyncValidation {
  assetId: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  readyForProcessing: boolean;
}

export interface LipSyncPlan {
  episodeId: number;
  generatedAt: string;
  tool: LipSyncTool;
  assets: LipSyncAsset[];
  totalAssets: number;
  readyCount: number;
  pendingCount: number;
  missingCount: number;
  estimatedProcessingMinutes: number;
  cliCommand: string;
}

const CHARACTER_IDS = ['saphir', 'pioupiou'];

// Tool-specific quality requirements
const TOOL_REQUIREMENTS: Record<LipSyncTool, { minAudioSeconds: number; minImageRes: string; notes: string }> = {
  wav2lip:    { minAudioSeconds: 1, minImageRes: '96×96px minimum', notes: 'Résultat fiable sur visages de face' },
  sadtalker:  { minAudioSeconds: 1, minImageRes: '256×256px recommandé', notes: 'Meilleur pour personnages expressifs' },
  musetalk:   { minAudioSeconds: 0.5, minImageRes: '256×256px requis', notes: 'Plus rapide, qualité équivalente à SadTalker' },
};

export function prepareLipSyncAssets(scene: Scene, episode: Episode, tool: LipSyncTool = 'sadtalker'): LipSyncAsset[] {
  const assets: LipSyncAsset[] = [];

  for (const charId of CHARACTER_IDS) {
    const audioPath = `data/assets/audio/ep${String(episode.id).padStart(2, '0')}-sc${String(scene.id).padStart(2, '0')}-${charId}.wav`;
    const imagePath = `data/assets/images/ep${String(episode.id).padStart(2, '0')}-sc${String(scene.id).padStart(2, '0')}-${charId}-portrait.png`;
    const outputPath = `data/lipsync/ep${String(episode.id).padStart(2, '0')}-sc${String(scene.id).padStart(2, '0')}-${charId}-lipsync.mp4`;

    const hasNarration = scene.narration.toLowerCase().includes(charId) ||
      scene.narration.split(/[.!?]/).some(s => s.trim().length > 0);

    const audioExists = existsSync(audioPath);
    const imageExists = existsSync(imagePath);

    let status: LipSyncStatus = 'pending';
    if (!hasNarration) status = 'not_applicable';
    else if (audioExists && imageExists) status = 'ready';
    else if (!audioExists && !imageExists) status = 'missing_audio';
    else if (!audioExists) status = 'missing_audio';
    else if (!imageExists) status = 'missing_image';

    const notes: string[] = [];
    if (status === 'not_applicable') notes.push(`${charId} ne parle pas dans cette scène`);
    if (status === 'missing_audio') notes.push(`Audio requis : ${audioPath}`);
    if (status === 'missing_image') notes.push(`Portrait requis : ${imagePath} (${TOOL_REQUIREMENTS[tool].minImageRes})`);
    notes.push(TOOL_REQUIREMENTS[tool].notes);

    assets.push({
      id: `lipsync-ep${episode.id}-sc${scene.id}-${charId}`,
      sceneId: scene.id,
      episodeId: episode.id,
      characterId: charId,
      audioPath,
      imagePath,
      outputPath,
      tool,
      status,
      qualityHint: status === 'ready' ? 'good' : status === 'pending' ? 'acceptable' : 'poor',
      notes,
    });
  }

  return assets;
}

export function validateLipSyncInputs(assets: LipSyncAsset[]): LipSyncValidation[] {
  return assets.map(asset => {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (asset.status === 'missing_audio') errors.push(`Fichier audio manquant : ${asset.audioPath}`);
    if (asset.status === 'missing_image') errors.push(`Portrait manquant : ${asset.imagePath}`);
    if (asset.status === 'not_applicable') warnings.push('Personnage sans dialogue — lip sync non nécessaire');

    const req = TOOL_REQUIREMENTS[asset.tool];
    warnings.push(`Résolution minimale requise : ${req.minImageRes}`);
    warnings.push(`Durée audio minimale : ${req.minAudioSeconds}s`);

    return {
      assetId: asset.id,
      valid: errors.length === 0,
      errors,
      warnings,
      readyForProcessing: asset.status === 'ready',
    };
  });
}

export function exportLipSyncPlan(episode: Episode, tool: LipSyncTool = 'sadtalker'): LipSyncPlan {
  mkdirSync(LIPSYNC_DIR, { recursive: true });

  const allAssets: LipSyncAsset[] = episode.scenes.flatMap(s => prepareLipSyncAssets(s, episode, tool));

  const readyCount = allAssets.filter(a => a.status === 'ready').length;
  const pendingCount = allAssets.filter(a => a.status === 'pending').length;
  const missingCount = allAssets.filter(a => a.status === 'missing_audio' || a.status === 'missing_image').length;
  const estimatedProcessingMinutes = Math.ceil(readyCount * 2.5);

  const req = TOOL_REQUIREMENTS[tool];
  const cliCommand = tool === 'wav2lip'
    ? `python wav2lip_inference.py --checkpoint_path checkpoints/wav2lip_gan.pth --face <image> --audio <audio> --outfile <output>`
    : tool === 'sadtalker'
    ? `python inference.py --driven_audio <audio> --source_image <image> --result_dir data/lipsync/ --enhancer gfpgan`
    : `python -m musetalk.scripts.inference --audio_path <audio> --source_image <image> --output_path <output>`;

  const plan: LipSyncPlan = {
    episodeId: episode.id,
    generatedAt: new Date().toISOString(),
    tool,
    assets: allAssets,
    totalAssets: allAssets.length,
    readyCount,
    pendingCount,
    missingCount,
    estimatedProcessingMinutes,
    cliCommand,
  };

  const planPath = join(LIPSYNC_DIR, `lipsync-plan-ep${String(episode.id).padStart(2, '0')}.json`);
  writeFileSync(planPath, JSON.stringify(plan, null, 2), 'utf-8');
  return plan;
}

export function getLipSyncToolInfo(tool: LipSyncTool): typeof TOOL_REQUIREMENTS[LipSyncTool] {
  return TOOL_REQUIREMENTS[tool];
}
