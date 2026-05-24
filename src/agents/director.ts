import type { Scene, Episode } from '../parser/types.js';
import type { IAgent, AgentResult, AgentSuggestion } from './types.js';

const SHOT_TYPES = ['gros plan', 'plan rapproché', 'plan moyen', 'plan large', 'plan d\'ensemble', 'plongée', 'contre-plongée'];
const CAMERA_MOVEMENTS = ['travelling', 'panoramique', 'zoom', 'steadicam', 'dolly', 'caméra à l\'épaule'];

function detectShot(text: string): string {
  return SHOT_TYPES.find(s => text.toLowerCase().includes(s)) ?? '';
}

function visualIntensity(scene: Scene): number {
  return Math.min(100, scene.effects.length * 18 + scene.decor.length * 12 + Math.min(scene.promptImage.length / 4, 30));
}

export class DirectorAgent implements IAgent {
  readonly id = 'director';
  readonly name = 'Director Agent';

  analyzeScene(scene: Scene, episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const hasShot = detectShot(scene.promptImage) !== '';
    const hasMovement = CAMERA_MOVEMENTS.some(m => scene.promptVideo.toLowerCase().includes(m));

    if (!hasShot && !hasMovement) {
      suggestions.push({
        field: 'promptVideo',
        original: scene.promptVideo,
        improved: `${scene.promptVideo} — plan moyen, légère mise au point en arrière-plan, travelling lent`,
        reason: 'Absence de direction caméra explicite réduit la cohérence visuelle.',
        confidence: 0.85,
        impact: 'medium',
      });
    }

    if (scene.effects.length === 0) {
      suggestions.push({
        field: 'effects',
        improved: 'Lumière dorée, particules de poussière, mise au point progressive',
        reason: 'Zéro effet visuel — la scène manque d\'intérêt cinématographique.',
        confidence: 0.9,
        impact: 'high',
      });
    }

    const intensity = visualIntensity(scene);
    if (intensity < 35) {
      suggestions.push({
        field: 'promptImage',
        original: scene.promptImage,
        improved: `${scene.promptImage}, éclairage dramatique, composition en règle des tiers, contraste fort`,
        reason: 'Intensité visuelle faible. Enrichir le prompt améliore le rendu cinématique.',
        confidence: 0.75,
        impact: 'medium',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id, sceneId: scene.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 85 : Math.max(30, 85 - suggestions.length * 15),
      summary: `SC${scene.id} — ${suggestions.length} suggestion(s) de mise en scène`,
      processedAt: new Date().toISOString(),
    };
  }

  analyzeEpisode(episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const shots = episode.scenes.map(s => detectShot(s.promptImage));
    const uniqueShots = new Set(shots.filter(Boolean));

    if (uniqueShots.size < 2) {
      suggestions.push({
        field: 'episode.shots',
        improved: 'Varier les plans : gros plan → plan large → plongée → plan moyen',
        reason: 'Manque de diversité. Un épisode dynamique alterne types de plans.',
        confidence: 0.85, impact: 'high',
      });
    }

    const intensities = episode.scenes.map(s => visualIntensity(s));
    if (intensities[intensities.length - 1]! <= intensities[0]!) {
      suggestions.push({
        field: 'episode.arc',
        improved: 'Structurer l\'arc : intensité croissante de la scène 1 vers la dernière',
        reason: 'La courbe dramatique ne monte pas — impact final réduit.',
        confidence: 0.7, impact: 'medium',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 90 : Math.max(50, 90 - suggestions.length * 20),
      summary: `EP${episode.id} — ${suggestions.length} suggestion(s) de réalisation`,
      processedAt: new Date().toISOString(),
    };
  }
}
