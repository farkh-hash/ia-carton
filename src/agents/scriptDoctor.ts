import type { Scene, Episode } from '../parser/types.js';
import type { IAgent, AgentResult, AgentSuggestion } from './types.js';

const WEAK_OPENERS = ['il', 'elle', 'le', 'la', 'les', 'un', 'une'];
const EMOTION_WORDS = ['furieux', 'joyeux', 'triste', 'terrifié', 'confiant', 'désespéré', 'triomphant'];
const FILLER_WORDS = ['vraiment', 'très', 'bien', 'alors', 'donc', 'en fait'];

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function hasStrongOpener(text: string): boolean {
  const first = text.trim().toLowerCase().split(/\s+/)[0] ?? '';
  return !WEAK_OPENERS.includes(first);
}

function emotionDensity(text: string): number {
  const lower = text.toLowerCase();
  return EMOTION_WORDS.filter(w => lower.includes(w)).length;
}

export class ScriptDoctorAgent implements IAgent {
  readonly id = 'script-doctor';
  readonly name = 'Script Doctor Agent';

  analyzeScene(scene: Scene, episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];
    const words = countWords(scene.narration);

    if (words < 5) {
      suggestions.push({
        field: 'narration',
        original: scene.narration,
        improved: `[${scene.title.replace(/^Scène\s+\d+\s*[—-]\s*/i, '')}] ${scene.narration} — développer l\'action et l\'émotion du personnage.`,
        reason: `Narration trop courte (${words} mots). Une voix-off efficace fait ≥ 10 mots pour 6 secondes.`,
        confidence: 0.9, impact: 'high',
      });
    }

    if (words > 0 && !hasStrongOpener(scene.narration)) {
      suggestions.push({
        field: 'narration',
        original: scene.narration,
        improved: scene.narration.replace(/^(il|elle|le|la|les|un|une)\s+/i, s => s.toUpperCase() + '— '),
        reason: 'L\'accroche narrative est faible. Commencer par un verbe actif ou un nom fort.',
        confidence: 0.7, impact: 'low',
      });
    }

    if (emotionDensity(scene.narration) === 0 && scene.effects.length > 0) {
      suggestions.push({
        field: 'narration',
        original: scene.narration,
        improved: `${scene.narration} (injecter un mot émotionnel : ${EMOTION_WORDS.slice(0, 3).join(', ')})`,
        reason: 'Scène avec effets mais narration neutre. Aligner l\'émotion narrative aux visuels.',
        confidence: 0.75, impact: 'medium',
      });
    }

    const fillerCount = FILLER_WORDS.filter(w => scene.narration.toLowerCase().includes(w)).length;
    if (fillerCount > 1) {
      suggestions.push({
        field: 'narration',
        original: scene.narration,
        improved: scene.narration,
        reason: `${fillerCount} mots de remplissage détectés (${FILLER_WORDS.filter(w => scene.narration.toLowerCase().includes(w)).join(', ')}). Resserrer le texte.`,
        confidence: 0.65, impact: 'low',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id, sceneId: scene.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 88 : Math.max(35, 88 - suggestions.length * 13),
      summary: `SC${scene.id} — ${suggestions.length} amélioration(s) narrative(s)`,
      processedAt: new Date().toISOString(),
    };
  }

  analyzeEpisode(episode: Episode): AgentResult {
    const suggestions: AgentSuggestion[] = [];

    // Check emotional arc across narrations
    const emotionCurve = episode.scenes.map(s => emotionDensity(s.narration));
    const totalEmotion = emotionCurve.reduce((a, b) => a + b, 0);
    if (totalEmotion === 0) {
      suggestions.push({
        field: 'episode.narration',
        improved: 'Injecter des marqueurs émotionnels dans au moins 3 scènes sur 5',
        reason: 'Zéro mot émotionnel dans tout l\'épisode — récit plat et peu engageant.',
        confidence: 0.9, impact: 'high',
      });
    }

    // Check thematic consistency
    if (!episode.theme) {
      suggestions.push({
        field: 'episode.theme',
        improved: 'Définir un thème central : rivalité, fierté, trahison, etc.',
        reason: 'Thème manquant. Un fil narratif clair améliore la cohérence de l\'épisode.',
        confidence: 0.8, impact: 'medium',
      });
    }

    // Check avg narration length
    const avgWords = episode.scenes.reduce((s, sc) => s + countWords(sc.narration), 0) / episode.scenes.length;
    if (avgWords < 8) {
      suggestions.push({
        field: 'episode.narrationDensity',
        improved: 'Viser 10-15 mots par narration de scène (6s = ~10 mots à débit normal)',
        reason: `Densité narrative faible (moy. ${avgWords.toFixed(1)} mots/scène).`,
        confidence: 0.85, impact: 'medium',
      });
    }

    return {
      agentId: this.id, agentName: this.name,
      episodeId: episode.id,
      suggestions,
      overallScore: suggestions.length === 0 ? 85 : Math.max(40, 85 - suggestions.length * 15),
      summary: `EP${episode.id} — ${suggestions.length} amélioration(s) de scénario`,
      processedAt: new Date().toISOString(),
    };
  }
}
