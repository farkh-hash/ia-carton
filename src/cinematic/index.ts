import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Scene, Episode } from '../parser/types.js';

const CINEMATIC_DIR = 'data/cinematic';

export type CinematicGrade = 'A' | 'B' | 'C' | 'D' | 'F';

export interface CinematicScore {
  sceneId: number;
  episodeId: number;
  visualRichness: number;
  narrativeClarity: number;
  emotionalImpact: number;
  technicalQuality: number;
  overall: number;
  grade: CinematicGrade;
  notes: string[];
}

export interface CameraDirection {
  sceneId: number;
  shotType: string;
  cameraMovement: string;
  lensAngle: string;
  framing: string;
  rationale: string;
}

export interface TransitionSuggestion {
  fromSceneId: number;
  toSceneId: number;
  type: 'cut' | 'dissolve' | 'wipe' | 'fade' | 'smash-cut' | 'match-cut';
  duration: number; // seconds
  rationale: string;
}

export interface TransitionPlan {
  episodeId: number;
  transitions: TransitionSuggestion[];
}

export interface VisualContinuityIssue {
  type: 'lighting' | 'color' | 'prop' | 'location' | 'costume';
  severity: 'warning' | 'error';
  fromSceneId: number;
  toSceneId?: number;
  description: string;
}

export interface PacingScore {
  episodeId: number;
  avgSceneDuration: number;
  tensionCurve: number[];
  pacingRhythm: 'slow' | 'moderate' | 'fast' | 'erratic';
  recommendation: string;
  score: number;
}

export interface CinematicReport {
  generatedAt: string;
  episodeId: number;
  scores: CinematicScore[];
  pacing: PacingScore;
  transitions: TransitionPlan;
  continuityIssues: VisualContinuityIssue[];
  avgScore: number;
  topGrade: CinematicGrade;
}

const SHOT_TYPES = ['gros plan', 'plan rapproché', 'plan moyen', 'plan large', 'plan d\'ensemble', 'plongée', 'contre-plongée', 'très gros plan'];
const CAMERA_MOVEMENTS = ['travelling', 'panoramique', 'zoom', 'steadicam', 'dolly', 'handheld'];
const GRADING_MAP: CinematicGrade[] = ['F', 'F', 'D', 'C', 'B', 'B', 'A', 'A', 'A', 'A', 'A'];

function scoreToGrade(score: number): CinematicGrade {
  return GRADING_MAP[Math.floor(score / 10)] ?? 'F';
}

export function analyzeSceneCinematicQuality(scene: Scene, episodeId: number): CinematicScore {
  const notes: string[] = [];

  // Visual richness: effects + decor + prompt length
  const effectScore = Math.min(40, scene.effects.length * 12);
  const decorScore = Math.min(30, scene.decor.length * 10);
  const promptScore = Math.min(30, Math.floor(scene.promptImage.length / 5));
  const visualRichness = Math.min(100, effectScore + decorScore + promptScore);

  // Narrative clarity: narration quality
  const narrationWords = scene.narration.trim().split(/\s+/).filter(Boolean).length;
  const narrativeClarity = Math.min(100, narrationWords >= 5 ? 70 + Math.min(30, narrationWords * 2) : narrationWords * 14);
  if (narrationWords < 3) notes.push('Narration trop courte — manque de clarté narrative');

  // Emotional impact: emotion keywords
  const emotionKeywords = ['dramatique', 'intense', 'émouvant', 'explosif', 'triomphant', 'furieux', 'joyeux', 'désespéré', 'terrifié', 'surpris'];
  const combined = (scene.promptImage + ' ' + scene.promptVideo + ' ' + scene.narration).toLowerCase();
  const emotionCount = emotionKeywords.filter(k => combined.includes(k)).length;
  const emotionalImpact = Math.min(100, 30 + emotionCount * 20 + (scene.effects.length > 0 ? 20 : 0));

  // Technical quality: has shot type + camera movement in prompts
  const hasShot = SHOT_TYPES.some(s => scene.promptImage.toLowerCase().includes(s) || scene.promptVideo.toLowerCase().includes(s));
  const hasMovement = CAMERA_MOVEMENTS.some(m => scene.promptVideo.toLowerCase().includes(m));
  const promptVideoLength = scene.promptVideo.trim().split(/\s+/).length;
  let technicalQuality = 40;
  if (hasShot) technicalQuality += 25;
  if (hasMovement) technicalQuality += 20;
  if (promptVideoLength >= 8) technicalQuality += 15;
  if (!hasShot) notes.push('Type de plan non spécifié dans le prompt image');
  if (!hasMovement) notes.push('Mouvement de caméra non spécifié dans le prompt vidéo');

  const overall = Math.round((visualRichness + narrativeClarity + emotionalImpact + technicalQuality) / 4);

  return {
    sceneId: scene.id,
    episodeId,
    visualRichness: Math.round(visualRichness),
    narrativeClarity: Math.round(narrativeClarity),
    emotionalImpact: Math.round(emotionalImpact),
    technicalQuality: Math.round(technicalQuality),
    overall,
    grade: scoreToGrade(overall),
    notes,
  };
}

export function improveCameraDirection(scene: Scene): CameraDirection {
  const duration = scene.timeEnd - scene.timeStart;
  const isAction = scene.effects.some(e => ['explosion', 'chute', 'saut', 'course', 'combat'].some(a => e.toLowerCase().includes(a)));
  const isEmotional = scene.narration.toLowerCase().includes('émotion') || scene.narration.toLowerCase().includes('triste') || scene.narration.toLowerCase().includes('joie');

  let shotType = 'plan moyen';
  let cameraMovement = 'plan fixe';
  let lensAngle = '35mm';
  let framing = 'règle des tiers';

  if (scene.id === 1) { shotType = 'plan large'; cameraMovement = 'travelling avant lent'; lensAngle = '24mm'; }
  else if (isAction) { shotType = 'gros plan'; cameraMovement = 'caméra à l\'épaule'; lensAngle = '50mm'; framing = 'centré — dynamique'; }
  else if (isEmotional) { shotType = 'très gros plan'; cameraMovement = 'dolly lent'; lensAngle = '85mm'; framing = 'portrait serré'; }
  else if (duration <= 4) { shotType = 'plan rapproché'; cameraMovement = 'zoom lent'; }

  return {
    sceneId: scene.id,
    shotType,
    cameraMovement,
    lensAngle,
    framing,
    rationale: `Scène ${scene.id} — ${duration}s, ${isAction ? 'action' : isEmotional ? 'émotionnelle' : 'neutre'}`,
  };
}

export function suggestTransitions(episode: Episode): TransitionPlan {
  const transitions: TransitionSuggestion[] = [];
  const scenes = episode.scenes;

  for (let i = 0; i < scenes.length - 1; i++) {
    const curr = scenes[i]!;
    const next = scenes[i + 1]!;

    const currIntensity = curr.effects.length + curr.decor.length;
    const nextIntensity = next.effects.length + next.decor.length;
    const jump = Math.abs(nextIntensity - currIntensity);

    let type: TransitionSuggestion['type'] = 'cut';
    let duration = 0;
    let rationale = 'Coupe franche — rythme standard';

    if (jump > 3) {
      type = 'smash-cut';
      duration = 0;
      rationale = 'Changement d\'intensité fort — smash cut pour impact maximum';
    } else if (currIntensity > 4 && nextIntensity < 2) {
      type = 'dissolve';
      duration = 0.5;
      rationale = 'Transition douce après scène intense';
    } else if (i === scenes.length - 2) {
      type = 'fade';
      duration = 1;
      rationale = 'Fondu final — clôture émotionnelle de l\'épisode';
    } else if (curr.decor.length > 0 && next.decor.length > 0 && curr.decor[0] !== next.decor[0]) {
      type = 'match-cut';
      duration = 0;
      rationale = `Raccord dans l'axe entre "${curr.decor[0]}" et "${next.decor[0]}"`;
    }

    transitions.push({ fromSceneId: curr.id, toSceneId: next.id, type, duration, rationale });
  }

  return { episodeId: episode.id, transitions };
}

export function detectVisualContinuityIssues(episode: Episode): VisualContinuityIssue[] {
  const issues: VisualContinuityIssue[] = [];
  const scenes = episode.scenes;

  // Check lighting consistency
  const lightingKeywords = ['nuit', 'jour', 'coucher de soleil', 'aube', 'sombre', 'lumineux'];
  for (let i = 1; i < scenes.length; i++) {
    const prev = scenes[i - 1]!;
    const curr = scenes[i]!;
    const prevLight = lightingKeywords.find(k => prev.decor.join(' ').toLowerCase().includes(k) || prev.promptImage.toLowerCase().includes(k));
    const currLight = lightingKeywords.find(k => curr.decor.join(' ').toLowerCase().includes(k) || curr.promptImage.toLowerCase().includes(k));
    if (prevLight && currLight && prevLight !== currLight) {
      issues.push({
        type: 'lighting',
        severity: 'warning',
        fromSceneId: prev.id,
        toSceneId: curr.id,
        description: `Changement d'éclairage non motivé : "${prevLight}" → "${currLight}"`,
      });
    }
  }

  // Check for abrupt location jumps
  for (let i = 1; i < scenes.length; i++) {
    const prev = scenes[i - 1]!;
    const curr = scenes[i]!;
    if (prev.decor.length > 0 && curr.decor.length > 0) {
      const prevDecorStr = prev.decor.join(',').toLowerCase();
      const currDecorStr = curr.decor.join(',').toLowerCase();
      const noOverlap = !prev.decor.some(d => currDecorStr.includes(d.toLowerCase().slice(0, 5)));
      if (noOverlap && prevDecorStr !== currDecorStr) {
        issues.push({
          type: 'location',
          severity: 'warning',
          fromSceneId: prev.id,
          toSceneId: curr.id,
          description: `Saut de décor : "${prev.decor[0]}" → "${curr.decor[0]}" sans raccord visuel`,
        });
      }
    }
  }

  return issues;
}

export function scoreEpisodePacing(episode: Episode): PacingScore {
  const scenes = episode.scenes;
  const tensionCurve = scenes.map(s => {
    const base = s.effects.length * 20 + s.decor.length * 10;
    const narrationEnergy = s.narration.split(/[!?]/).length - 1;
    return Math.min(100, base + narrationEnergy * 15 + 20);
  });

  const avgSceneDuration = scenes.reduce((s, sc) => s + (sc.timeEnd - sc.timeStart), 0) / Math.max(scenes.length, 1);
  const maxTension = Math.max(...tensionCurve);
  const minTension = Math.min(...tensionCurve);
  const variance = maxTension - minTension;

  let pacingRhythm: PacingScore['pacingRhythm'] = 'moderate';
  let recommendation = 'Rythme équilibré.';
  let score = 70;

  if (avgSceneDuration < 4) { pacingRhythm = 'fast'; score += 10; recommendation = 'Rythme rapide adapté au format court.'; }
  else if (avgSceneDuration > 8) { pacingRhythm = 'slow'; score -= 10; recommendation = 'Scènes trop longues — réduire à 6s maximum.'; }

  if (variance > 50) { score += 10; }
  else if (variance < 20) { pacingRhythm = 'erratic'; score -= 15; recommendation = 'Peu de variation de tension — ajouter des effets aux scènes plates.'; }

  // Good arc: tension should peak at scene 3-4
  const peakIndex = tensionCurve.indexOf(Math.max(...tensionCurve));
  if (peakIndex >= 2 && peakIndex <= 3) score += 10;

  return {
    episodeId: episode.id,
    avgSceneDuration: parseFloat(avgSceneDuration.toFixed(1)),
    tensionCurve,
    pacingRhythm,
    recommendation,
    score: Math.min(100, Math.max(0, score)),
  };
}

export function buildCinematicReport(episode: Episode): CinematicReport {
  const scores = episode.scenes.map(s => analyzeSceneCinematicQuality(s, episode.id));
  const pacing = scoreEpisodePacing(episode);
  const transitions = suggestTransitions(episode);
  const continuityIssues = detectVisualContinuityIssues(episode);
  const avgScore = Math.round(scores.reduce((s, c) => s + c.overall, 0) / Math.max(scores.length, 1));
  const topGrade = scoreToGrade(avgScore);

  return {
    generatedAt: new Date().toISOString(),
    episodeId: episode.id,
    scores,
    pacing,
    transitions,
    continuityIssues,
    avgScore,
    topGrade,
  };
}

export function exportCinematicReport(report: CinematicReport): string {
  mkdirSync(CINEMATIC_DIR, { recursive: true });
  const path = join(CINEMATIC_DIR, `cinematic-report-ep${String(report.episodeId).padStart(2, '0')}.json`);
  writeFileSync(path, JSON.stringify(report, null, 2), 'utf-8');
  return path;
}
