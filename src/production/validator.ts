import type {
  Scene,
  Series,
  SceneValidation,
  EpisodeValidation,
  ValidationReport,
} from '../parser/types.js';

const SCENE_DURATION = 6;
const MIN_PROMPT_LENGTH = 15;
const MIN_NARRATION_LENGTH = 5;

export function validateScene(scene: Scene, episodeId: number): SceneValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  let score = 100;

  const duration = scene.timeEnd - scene.timeStart;
  if (duration !== SCENE_DURATION) {
    errors.push(`Durée incorrecte : ${duration}s (attendu : ${SCENE_DURATION}s)`);
    score -= 20;
  }

  if (!scene.promptImage || scene.promptImage.trim().length < MIN_PROMPT_LENGTH) {
    errors.push('Prompt image absent ou trop court (< 15 caractères)');
    score -= 25;
  }

  if (!scene.promptVideo || scene.promptVideo.trim().length < MIN_PROMPT_LENGTH) {
    errors.push('Prompt vidéo absent ou trop court (< 15 caractères)');
    score -= 20;
  }

  if (!scene.narration || scene.narration.trim().length < MIN_NARRATION_LENGTH) {
    warnings.push('Narration absente ou très courte');
    score -= 15;
  }

  if (!scene.effects || scene.effects.length === 0) {
    warnings.push('Aucun effet défini');
    score -= 10;
  }

  if (!scene.decor || scene.decor.length === 0) {
    warnings.push('Aucun décor défini');
    score -= 10;
  }

  return {
    id: scene.id,
    sceneId: scene.id,
    episodeId,
    errors,
    warnings,
    score: Math.max(0, score),
    isValid: errors.length === 0,
  };
}

export function validateSeries(series: Series): ValidationReport {
  const episodes: EpisodeValidation[] = series.episodes.map(ep => {
    const scenes = ep.scenes.map(s => validateScene(s, ep.id));
    const validCount = scenes.filter(s => s.isValid).length;
    const averageScore =
      scenes.length > 0
        ? Math.round(scenes.reduce((a, s) => a + s.score, 0) / scenes.length)
        : 0;
    return {
      episodeId: ep.id,
      episodeTitle: ep.title,
      scenes,
      validCount,
      averageScore,
    };
  });

  const allScenes = episodes.flatMap(e => e.scenes);
  const validScenes = allScenes.filter(s => s.isValid).length;
  const averageScore =
    allScenes.length > 0
      ? Math.round(allScenes.reduce((a, s) => a + s.score, 0) / allScenes.length)
      : 0;

  return {
    seriesTitle: series.title,
    generatedAt: new Date().toISOString(),
    totalScenes: allScenes.length,
    validScenes,
    invalidScenes: allScenes.length - validScenes,
    averageScore,
    episodes,
  };
}

export function formatValidationReport(report: ValidationReport): string {
  const lines: string[] = [
    `# Rapport de validation — ${report.seriesTitle}`,
    `Généré le : ${new Date(report.generatedAt).toLocaleString('fr-FR')}`,
    '',
    `## Résumé`,
    `- Scènes totales    : ${report.totalScenes}`,
    `- Scènes valides    : ${report.validScenes} ✅`,
    `- Scènes invalides  : ${report.invalidScenes} ❌`,
    `- Score moyen       : ${report.averageScore}/100`,
    '',
  ];

  for (const ep of report.episodes) {
    lines.push(`## ${ep.episodeTitle} — Score moyen : ${ep.averageScore}/100`);
    for (const scene of ep.scenes) {
      const status = scene.isValid ? '✅' : '❌';
      lines.push(`  ${status} Scène ${scene.sceneId} — Score : ${scene.score}/100`);
      scene.errors.forEach(e => lines.push(`     ❌ ${e}`));
      scene.warnings.forEach(w => lines.push(`     ⚠️  ${w}`));
    }
    lines.push('');
  }

  return lines.join('\n');
}
