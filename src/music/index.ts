import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { Scene, Episode } from '../parser/types.js';

const MUSIC_DIR = 'data/music';

export type MoodType = 'epic' | 'comic' | 'tense' | 'melancholic' | 'triumphant' | 'mysterious' | 'playful' | 'dramatic';
export type TempoType = 'slow' | 'moderate' | 'fast' | 'dynamic';

export interface MusicPrompt {
  sceneId?: number;
  episodeId: number;
  mood: MoodType;
  tempo: TempoType;
  genre: string;
  instruments: string[];
  referenceStyle: string;
  duration: number;
  loopable: boolean;
  generatorPrompt: string;
}

export interface MoodSuggestion {
  sceneId: number;
  mood: MoodType;
  intensity: number; // 0-100
  transitionNote?: string;
}

export interface SoundEffect {
  id: string;
  sceneId: number;
  episodeId: number;
  name: string;
  category: 'ambience' | 'foley' | 'sfx' | 'impact' | 'voice';
  timecode: string;
  duration: number;
  description: string;
  searchTerms: string[];
  freeSource?: string;
}

export interface MusicCueEntry {
  sceneId: number;
  timecode: string;
  duration: number;
  mood: MoodType;
  trackName: string;
  volume: number; // 0-100
  fadeIn: boolean;
  fadeOut: boolean;
  notes: string;
}

export interface MusicCueSheet {
  episodeId: number;
  episodeTitle: string;
  generatedAt: string;
  totalDuration: number;
  cues: MusicCueEntry[];
  recommendedBPM: number;
}

// Mapping effets → mood
const EFFECT_MOOD_MAP: Record<string, MoodType> = {
  explosion: 'epic', lumière: 'triumphant', tonnerre: 'dramatic', saut: 'playful',
  chute: 'comic', combat: 'tense', victoire: 'triumphant', larmes: 'melancholic',
  mystère: 'mysterious', ombre: 'mysterious', pluie: 'melancholic', soleil: 'playful',
};

const MOOD_INSTRUMENTS: Record<MoodType, string[]> = {
  epic:        ['orchestre', 'cuivres', 'percussions épiques', 'cordes'],
  comic:       ['tuba', 'xylophone', 'cuivres burlesques', 'pizzicato'],
  tense:       ['violons staccato', 'contrebasse', 'percussions minimales'],
  melancholic: ['piano', 'violoncelle solo', 'guitare acoustique'],
  triumphant:  ['cors', 'trombones', 'percussions', 'orgue'],
  mysterious:  ['synthétiseur pad', 'marimba', 'flûte de Pan'],
  playful:     ['glockenspiel', 'ukulélé', 'flûte', 'pizzicato'],
  dramatic:    ['cordes dramatiques', 'percussions orchestrales', 'piano préparé'],
};

const MOOD_TEMPO: Record<MoodType, TempoType> = {
  epic: 'fast', comic: 'moderate', tense: 'slow', melancholic: 'slow',
  triumphant: 'fast', mysterious: 'slow', playful: 'fast', dramatic: 'dynamic',
};

const MOOD_GENRE: Record<MoodType, string> = {
  epic: 'Orchestral épique', comic: 'Cartoon burlesque', tense: 'Thriller minimaliste',
  melancholic: 'Néoclassique', triumphant: 'Fanfare orchestrale', mysterious: 'Ambient mystérieux',
  playful: 'Musique de comédie légère', dramatic: 'Drame orchestral',
};

const MOOD_BPM: Record<MoodType, number> = {
  epic: 140, comic: 120, tense: 80, melancholic: 70, triumphant: 150, mysterious: 90, playful: 130, dramatic: 100,
};

function detectSceneMood(scene: Scene): MoodType {
  const text = (scene.effects.join(' ') + ' ' + scene.narration + ' ' + scene.promptImage).toLowerCase();
  for (const [keyword, mood] of Object.entries(EFFECT_MOOD_MAP)) {
    if (text.includes(keyword)) return mood;
  }
  if (scene.effects.length > 3) return 'epic';
  if (scene.effects.length === 0) return 'playful';
  return 'comic'; // Default for SAPHIR VS PIOUPIOU
}

export function suggestMoodByScene(scene: Scene): MoodSuggestion {
  const mood = detectSceneMood(scene);
  const intensity = Math.min(100, 30 + scene.effects.length * 15 + (scene.decor.length > 2 ? 20 : 0));

  const transitionKeywords = ['mais', 'soudain', 'alors', 'cependant', 'brusquement'];
  const hasTransition = transitionKeywords.some(k => scene.narration.toLowerCase().includes(k));

  return {
    sceneId: scene.id,
    mood,
    intensity,
    transitionNote: hasTransition ? 'Point de transition narrative — changer de motif musical' : undefined,
  };
}

export function generateMusicPrompt(episode: Episode): MusicPrompt {
  const dominant = episode.dominantEffects ?? episode.scenes.flatMap(s => s.effects);
  const topEffect = dominant[0] ?? '';
  const mood = EFFECT_MOOD_MAP[topEffect.toLowerCase()] ?? 'comic';
  const duration = episode.scenes.reduce((s, sc) => s + (sc.timeEnd - sc.timeStart), 0);

  return {
    episodeId: episode.id,
    mood,
    tempo: MOOD_TEMPO[mood],
    genre: MOOD_GENRE[mood],
    instruments: MOOD_INSTRUMENTS[mood],
    referenceStyle: `Musique de film d'animation ${mood === 'epic' ? '(style John Williams)' : '(style cartoon classique)'}`,
    duration,
    loopable: true,
    generatorPrompt: `Composez une musique ${MOOD_GENRE[mood].toLowerCase()}, ${MOOD_TEMPO[mood]} tempo (~${MOOD_BPM[mood]} BPM), ${duration}s, instruments : ${MOOD_INSTRUMENTS[mood].join(', ')}. Style : animation cartoon française humouristique.`,
  };
}

export function exportMusicCueSheet(episode: Episode): { path: string; markdown: string } {
  mkdirSync(MUSIC_DIR, { recursive: true });

  const cues: MusicCueEntry[] = episode.scenes.map((scene, i) => {
    const mood = detectSceneMood(scene);
    const duration = scene.timeEnd - scene.timeStart;
    const timecode = `00:${String(scene.timeStart).padStart(2, '0')}:00`;
    return {
      sceneId: scene.id,
      timecode,
      duration,
      mood,
      trackName: `${MOOD_GENRE[mood]} — Scène ${scene.id}`,
      volume: 60 + scene.effects.length * 5,
      fadeIn: i === 0,
      fadeOut: i === episode.scenes.length - 1,
      notes: `${scene.effects.length} effets — ${MOOD_INSTRUMENTS[mood].slice(0, 2).join(', ')}`,
    };
  });

  const totalDuration = episode.scenes.reduce((s, sc) => s + (sc.timeEnd - sc.timeStart), 0);
  const dominantMood = cues[Math.floor(cues.length / 2)]?.mood ?? 'comic';
  const sheet: MusicCueSheet = {
    episodeId: episode.id,
    episodeTitle: episode.title,
    generatedAt: new Date().toISOString(),
    totalDuration,
    cues,
    recommendedBPM: MOOD_BPM[dominantMood],
  };

  const lines = [
    `# 🎵 Music Cue Sheet — ${episode.title}`,
    ``,
    `**Durée totale :** ${totalDuration}s | **BPM recommandé :** ${sheet.recommendedBPM}`,
    ``,
    `| Scène | Timecode | Durée | Mood | Piste | Volume | Notes |`,
    `|-------|----------|-------|------|-------|--------|-------|`,
    ...cues.map(c =>
      `| ${c.sceneId} | ${c.timecode} | ${c.duration}s | ${c.mood} | ${c.trackName} | ${c.volume}% | ${c.notes} |`
    ),
    ``,
    `## Recommandations`,
    `- Fade in sur la scène 1 (${cues[0]?.duration ?? 0}s)`,
    `- Fade out sur la dernière scène`,
    `- Synchroniser les changements de motif aux points de transition narratifs`,
  ];

  const markdown = lines.join('\n');
  const mdPath = join(MUSIC_DIR, `music-cue-sheet-ep${String(episode.id).padStart(2, '0')}.md`);
  writeFileSync(mdPath, markdown, 'utf-8');
  return { path: mdPath, markdown };
}

export function createSoundEffectList(episode: Episode): SoundEffect[] {
  const effects: SoundEffect[] = [];
  let idx = 1;

  for (const scene of episode.scenes) {
    const timecodeBase = scene.timeStart;

    // Ambience from decor
    for (const decor of scene.decor) {
      const searchTerms = decor.toLowerCase().split(/\s+/).filter(w => w.length > 3);
      effects.push({
        id: `sfx-ep${episode.id}-sc${scene.id}-${idx++}`,
        sceneId: scene.id,
        episodeId: episode.id,
        name: `Ambiance ${decor}`,
        category: 'ambience',
        timecode: `00:${String(timecodeBase).padStart(2, '0')}:00`,
        duration: scene.timeEnd - scene.timeStart,
        description: `Son d'ambiance de ${decor.toLowerCase()}`,
        searchTerms,
        freeSource: 'freesound.org',
      });
    }

    // SFX from effects
    for (const effect of scene.effects) {
      effects.push({
        id: `sfx-ep${episode.id}-sc${scene.id}-${idx++}`,
        sceneId: scene.id,
        episodeId: episode.id,
        name: effect,
        category: ['explosion', 'tonnerre', 'chute', 'saut'].some(k => effect.toLowerCase().includes(k)) ? 'impact' : 'sfx',
        timecode: `00:${String(timecodeBase + 1).padStart(2, '0')}:00`,
        duration: 1,
        description: `Effet sonore : ${effect.toLowerCase()}`,
        searchTerms: [effect.toLowerCase(), 'sound effect', 'sfx'],
        freeSource: 'zapsplat.com',
      });
    }
  }

  return effects;
}

export function exportSoundEffectList(effects: SoundEffect[], episodeId: number): string {
  mkdirSync(MUSIC_DIR, { recursive: true });
  const path = join(MUSIC_DIR, `sound-effects-ep${String(episodeId).padStart(2, '0')}.json`);
  writeFileSync(path, JSON.stringify(effects, null, 2), 'utf-8');
  return path;
}
