import type { Scene, Episode } from '../parser/types.js';
import type { IAgent, AgentResult, AgentSuggestion } from './types.js';

function sceneEnergy(scene: Scene): number {
  return scene.effects.length * 20 + scene.decor.length * 8 + Math.min(scene.narration.length / 5, 20);
}

function formatDuration(s: number): string {
  return `${s}s`;
}

export class EditorAgent implements IAgent {
  readonly id = 'editor';
  readonly name = 'Editor Agent';

  analyzeScene(scene: Scene, episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const duration = scene.timeEnd - scene.timeStart;

    if (duration > 8) {
      suggestions.push({
        field: 'scene.duration',
        improved: `Réduire à 6s (actuellement ${formatDuration(duration)}) — couper les moments d\'hésitation`,
        reason: `Scène trop longue pour le format short (${formatDuration(duration)} > 8s). Risque de perte d\'attention.`,
        confidence: 0.85, impact: 'high',
      });
    }

    if (duration < 3) {
      suggestions.push({
        field: 'scene.duration',
        improved: `Étendre à 4-6s (actuellement ${formatDuration(duration)}) — laisser respirer l\'image`,
        reason: `Scène trop courte (${formatDuration(duration)}). Le spectateur n'a pas le temps de lire la situation.`,
        confidence: 0.75, impact: 'medium',
      });
    }

    const sceneIndex = episode.scenes.findIndex(s => s.id === scene.id);
    if (sceneIndex > 0) {
      const prevEnergy = sceneEnergy(episode.scenes[sceneIndex - 1]!);
      const currEnergy = sceneEnergy(scene);
      const drop = prevEnergy - currEnergy;

      if (drop > 40) {
        suggestions.push({
          field: 'scene.cutRhythm',
          improved: 'Envisager un cut plus anticipé ou une transition sonore pour amortir la baisse d\'énergie',
          reason: `Chute d'énergie abrupte (−${Math.round(drop)} pts) entre scènes ${sceneIndex} et ${scene.id}.`,
          confidence: 0.7, impact: 'medium',
        });
      }
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id, sceneId: scene.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 87 : Math.max(40, 87 - suggestions.length * 14),
      summary: `SC${scene.id} — ${suggestions.length} ajustement(s) de montage`,
      processedAt: new Date().toISOString(),
    };
  }

  analyzeEpisode(episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const durations = episode.scenes.map(s => s.timeEnd - s.timeStart);
    const totalDuration = durations.reduce((a, b) => a + b, 0);
    const avgDuration = totalDuration / Math.max(episode.scenes.length, 1);

    if (totalDuration > 35) {
      suggestions.push({
        field: 'episode.totalDuration',
        improved: `Réduire de ${formatDuration(totalDuration)} à 30s — identifier la scène la moins essentielle`,
        reason: `Durée totale ${formatDuration(totalDuration)} dépasse le format cible (30s) �� risque de skip sur TikTok.`,
        confidence: 0.9, impact: 'high',
      });
    }

    if (totalDuration < 25) {
      suggestions.push({
        field: 'episode.totalDuration',
        improved: `Étendre à 28-30s — ajouter des beats visuels ou rallonger les scènes clés`,
        reason: `Épisode trop court (${formatDuration(totalDuration)}) — insuffisant pour l\'algorithme YouTube Shorts.`,
        confidence: 0.8, impact: 'medium',
      });
    }

    // Check pacing variance
    const maxDur = Math.max(...durations);
    const minDur = Math.min(...durations);
    if (maxDur - minDur > 6) {
      suggestions.push({
        field: 'episode.pacingVariance',
        improved: 'Uniformiser les durées entre 4s et 8s pour un rythme cohérent',
        reason: `Variance de durée trop élevée (${formatDuration(minDur)}–${formatDuration(maxDur)}) — rythme irrégulier.`,
        confidence: 0.65, impact: 'low',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 88 : Math.max(45, 88 - suggestions.length * 15),
      summary: `EP${episode.id} — ${suggestions.length} ajustement(s) de montage global`,
      processedAt: new Date().toISOString(),
    };
  }
}
