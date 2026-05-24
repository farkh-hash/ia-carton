import type { Scene, Episode } from '../parser/types.js';
import type { IAgent, AgentResult, AgentSuggestion } from './types.js';

const LOCATION_KEYWORDS = ['toit', 'rue', 'parc', 'intérieur', 'extérieur', 'balcon', 'cuisine', 'salon', 'forêt', 'plage'];
const LIGHTING_TIMES = ['jour', 'nuit', 'soir', 'matin', 'coucher de soleil', 'aube'];

function extractLocation(scene: Scene): string {
  const text = scene.decor.join(' ').toLowerCase() + ' ' + scene.promptImage.toLowerCase();
  return LOCATION_KEYWORDS.find(k => text.includes(k)) ?? '';
}

function extractLighting(scene: Scene): string {
  const text = scene.decor.join(' ').toLowerCase() + ' ' + scene.promptImage.toLowerCase();
  return LIGHTING_TIMES.find(t => text.includes(t)) ?? '';
}

export class ContinuityAgent implements IAgent {
  readonly id = 'continuity';
  readonly name = 'Continuity Agent';

  analyzeScene(scene: Scene, episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const sceneIndex = episode.scenes.findIndex(s => s.id === scene.id);

    if (sceneIndex > 0) {
      const prev = episode.scenes[sceneIndex - 1]!;
      const prevLoc = extractLocation(prev);
      const currLoc = extractLocation(scene);

      if (prevLoc && currLoc && prevLoc !== currLoc) {
        const hasTransitionCue = scene.promptVideo.toLowerCase().includes('vers') ||
          scene.narration.toLowerCase().includes('se dirige') ||
          scene.narration.toLowerCase().includes('arrive');

        if (!hasTransitionCue) {
          suggestions.push({
            field: 'promptVideo',
            original: scene.promptVideo,
            improved: `${scene.promptVideo} — insert: transition de lieu (${prevLoc} → ${currLoc})`,
            reason: `Saut de localisation non motivé : "${prevLoc}" → "${currLoc}" sans raccord.`,
            confidence: 0.8, impact: 'medium',
          });
        }
      }

      const prevLight = extractLighting(prev);
      const currLight = extractLighting(scene);
      if (prevLight && currLight && prevLight !== currLight) {
        suggestions.push({
          field: 'decor',
          improved: `Justifier le changement d\'éclairage : ${prevLight} → ${currLight} (ellipse temporelle ou cut motivé)`,
          reason: `Incohérence lumineuse détectée entre scènes ${prev.id} et ${scene.id}.`,
          confidence: 0.75, impact: 'medium',
        });
      }
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id, sceneId: scene.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 92 : Math.max(50, 92 - suggestions.length * 20),
      summary: `SC${scene.id} — ${suggestions.length} problème(s) de continuité`,
      processedAt: new Date().toISOString(),
    };
  }

  analyzeEpisode(episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const scenes = episode.scenes;

    // Check lighting consistency over episode
    const lightings = scenes.map(s => extractLighting(s)).filter(Boolean);
    const uniqueLights = new Set(lightings);
    if (uniqueLights.size > 3) {
      suggestions.push({
        field: 'episode.lighting',
        improved: 'Limiter à 1-2 ambiances lumineuses par épisode ou ajouter des ellipses temporelles',
        reason: `${uniqueLights.size} ambiances lumineuses différentes — épisode visuellement incohérent.`,
        confidence: 0.7, impact: 'medium',
      });
    }

    // Check location count
    const locations = scenes.map(s => extractLocation(s)).filter(Boolean);
    const uniqueLocs = new Set(locations);
    if (uniqueLocs.size > 4) {
      suggestions.push({
        field: 'episode.locations',
        improved: 'Concentrer l\'action sur 2-3 lieux maximum pour un épisode de 30 secondes',
        reason: `Trop de lieux distincts (${uniqueLocs.size}) pour 30 secondes — dispersion narrative.`,
        confidence: 0.75, impact: 'medium',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 90 : Math.max(55, 90 - suggestions.length * 17),
      summary: `EP${episode.id} — ${suggestions.length} problème(s) de continuité globale`,
      processedAt: new Date().toISOString(),
    };
  }
}
