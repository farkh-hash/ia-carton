import type { Scene, Episode } from '../parser/types.js';
import type { IAgent, AgentResult, AgentSuggestion } from './types.js';

const HOOK_TRIGGERS = ['jamais', 'toujours', 'incroyable', 'fou', 'impossible', 'secret', 'viral', 'choc'];
const PLATFORM_HOOKS = {
  tiktok:    'POV : tu es {personnage} et {situation}',
  youtube:   'Ce que {personnage} fait à {situation} va te choquer',
  instagram: '{émotion} intensifie. {personnage} découvre {situation}.',
};

function hasHook(text: string): boolean {
  return HOOK_TRIGGERS.some(t => text.toLowerCase().includes(t));
}

function viralPotential(scene: Scene): number {
  let score = 30;
  if (scene.effects.length > 2) score += 20;
  if (hasHook(scene.narration)) score += 30;
  if (scene.decor.length > 2) score += 10;
  const exclamations = (scene.narration.match(/!/g) ?? []).length;
  score += exclamations * 5;
  return Math.min(100, score);
}

export class SocialMediaAgent implements IAgent {
  readonly id = 'social-media';
  readonly name = 'Social Media Agent';

  analyzeScene(scene: Scene, episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const isFirstScene = scene.id === 1;

    if (isFirstScene && !hasHook(scene.narration)) {
      suggestions.push({
        field: 'narration',
        original: scene.narration,
        improved: `${scene.narration} — ajouter un hook : "${HOOK_HOOKS[0]}"`,
        reason: 'La première scène doit accrocher en < 3 secondes. Ajouter un déclencheur émotionnel.',
        confidence: 0.9, impact: 'high',
      });
    }

    const viral = viralPotential(scene);
    if (viral < 50) {
      suggestions.push({
        field: 'scene.viralPotential',
        improved: 'Amplifier : ajouter une réaction exagérée, un retournement ou un élément surprise',
        reason: `Potentiel viral faible (${viral}/100). Format short = besoin d\'intensité maximale.`,
        confidence: 0.75, impact: 'medium',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id, sceneId: scene.id,
      suggestions,
      overallScore: Math.max(30, viral),
      summary: `SC${scene.id} — potentiel viral : ${viral}/100`,
      processedAt: new Date().toISOString(),
    };
  }

  analyzeEpisode(episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const clean = episode.title.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '');

    // Title optimization
    const titleWords = clean.split(/\s+/).length;
    if (titleWords > 8) {
      suggestions.push({
        field: 'title',
        original: clean,
        improved: clean.split(/\s+/).slice(0, 6).join(' ') + '…',
        reason: `Titre trop long (${titleWords} mots). Idéal TikTok : 4-6 mots percutants.`,
        confidence: 0.8, impact: 'medium',
      });
    }

    // Hook in first scene
    const firstScene = episode.scenes[0];
    if (firstScene && !hasHook(firstScene.narration)) {
      suggestions.push({
        field: 'episode.hook',
        improved: `Adapter : "${PLATFORM_HOOKS.tiktok.replace('{personnage}', 'Saphir').replace('{situation}', clean.toLowerCase())}"`,
        reason: 'Pas de hook détecté dans la scène 1. Les 3 premières secondes = 80% du taux de rétention.',
        confidence: 0.9, impact: 'high',
      });
    }

    // Suggest caption format
    suggestions.push({
      field: 'episode.caption',
      improved: `🐱⚡ ${clean} #Shorts #AnimationIA #SaphirVsPioupiou`,
      reason: 'Caption suggérée pour TikTok/Reels avec émojis et hashtags optimisés.',
      confidence: 0.7, impact: 'low',
    });

    const avgViral = episode.scenes.reduce((s, sc) => s + viralPotential(sc), 0) / episode.scenes.length;

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id,
      suggestions,
      overallScore: Math.round(Math.max(30, avgViral)),
      summary: `EP${episode.id} — score social : ${Math.round(avgViral)}/100`,
      processedAt: new Date().toISOString(),
    };
  }
}

const HOOK_HOOKS = [
  'SAPHIR fait une erreur que personne n\'attendait…',
  'La revanche de PIOUPIOU commence maintenant',
  'Ce moment va te faire rire malgré toi 😂',
  'IMPOSSIBLE à prédire — regardez jusqu\'au bout',
];
