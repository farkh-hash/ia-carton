import type { Scene, Episode } from '../parser/types.js';
import type { IAgent, AgentResult, AgentSuggestion } from './types.js';

const SOUND_MAP: Record<string, string> = {
  explosion:  'Boom + grondement grave (0.5s rise + 1s decay)',
  tonnerre:   'Craquement électrique + écho long',
  chute:      'Whoosh + impact mou ou métallique selon la surface',
  saut:       'Ressort comique + swoosh ascendant',
  victoire:   'Fanfare de trompette courte (0.5s)',
  pluie:      'Ambiance pluie légère en boucle',
  vent:       'Ambiance vent urbain, 6s en boucle',
  foule:      'Ambiance foule + applaudissements légers',
  musique:    'Hit musical stinger (genre indiqué)',
  lumière:    'Ding cristallin + shimmer',
};

const DECOR_AMBIENCE: Record<string, string> = {
  toit: 'Vent urbain léger, pigeons en fond, bruits de ville distants',
  rue:  'Trafic urbain, klaxons, pas sur asphalte',
  parc: 'Oiseaux, vent dans les feuilles, enfants au loin',
  cuisine: 'Bourdonnement réfrigérateur, carrelage acoustique',
  forêt: 'Oiseaux, feuillage, rivière proche',
};

export class SoundDesignerAgent implements IAgent {
  readonly id = 'sound-designer';
  readonly name = 'Sound Designer Agent';

  analyzeScene(scene: Scene, episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];

    // Map effects to sound design
    for (const effect of scene.effects) {
      const soundHint = Object.entries(SOUND_MAP).find(([k]) => effect.toLowerCase().includes(k));
      if (soundHint) {
        suggestions.push({
          field: `sfx.${effect}`,
          improved: soundHint[1],
          reason: `Effet visuel "${effect}" nécessite un élément sonore synchronisé.`,
          confidence: 0.9, impact: 'medium',
        });
      }
    }

    // Suggest ambience from decor
    const ambienceDecor = scene.decor.find(d => Object.keys(DECOR_AMBIENCE).some(k => d.toLowerCase().includes(k)));
    if (ambienceDecor && scene.decor.length > 0) {
      const key = Object.keys(DECOR_AMBIENCE).find(k => ambienceDecor.toLowerCase().includes(k));
      if (key) {
        suggestions.push({
          field: 'ambience',
          improved: DECOR_AMBIENCE[key]!,
          reason: `Ambiance sonore recommandée pour le décor "${ambienceDecor}".`,
          confidence: 0.85, impact: 'low',
        });
      }
    }

    // Warn if no sound plan at all
    if (scene.effects.length === 0 && scene.decor.length === 0) {
      suggestions.push({
        field: 'soundscape',
        improved: 'Ajouter au minimum une ambiance sonore de fond (silence artificiel = rupture immersive)',
        reason: 'Aucun élément sonore défini. Même une ambiance neutre améliore l\'immersion.',
        confidence: 0.8, impact: 'medium',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id, sceneId: scene.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 80 : Math.max(40, 80 - suggestions.length * 10),
      summary: `SC${scene.id} — ${suggestions.length} élément(s) sonore(s) suggéré(s)`,
      processedAt: new Date().toISOString(),
    };
  }

  analyzeEpisode(episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];

    const totalEffects = episode.scenes.reduce((s, sc) => s + sc.effects.length, 0);
    if (totalEffects < 3) {
      suggestions.push({
        field: 'episode.soundDensity',
        improved: 'Ajouter des effets sonores dans au moins 3 scènes sur 5 pour une expérience immersive',
        reason: `Seulement ${totalEffects} effet(s) sur l'épisode — paysage sonore trop pauvre.`,
        confidence: 0.85, impact: 'high',
      });
    }

    // Suggest overall music mood
    const effectWords = episode.scenes.flatMap(s => s.effects).join(' ').toLowerCase();
    const isComedy = effectWords.includes('saut') || effectWords.includes('chute') || effectWords.includes('rebond');
    suggestions.push({
      field: 'episode.musicMood',
      improved: isComedy
        ? 'Musique principale : cartoon burlesque, 120 BPM, tuba + xylophone'
        : 'Musique principale : orchestral épique, 140 BPM, cordes + cuivres',
      reason: 'Recommandation de musique thématique basée sur l\'analyse des effets.',
      confidence: 0.75, impact: 'medium',
    });

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id,
      suggestions,
      overallScore: suggestions.length <= 1 ? 75 : Math.max(40, 75 - suggestions.length * 15),
      summary: `EP${episode.id} — ${suggestions.length} recommandation(s) sonore(s)`,
      processedAt: new Date().toISOString(),
    };
  }
}
