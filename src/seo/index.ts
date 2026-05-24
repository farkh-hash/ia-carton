import type { Episode, Series } from '../parser/types.js';

type Platform = 'youtube' | 'tiktok' | 'instagram' | 'twitter' | 'facebook';

export interface SeoContent {
  title: string;
  description: string;
  hashtags: string[];
  keywords: string[];
  tags: string[];
  platform: string;
}

const SERIES_HASHTAGS = ['#SaphirVsPioupiou', '#AnimationIA', '#ChatVsPigeon', '#CourtMétrage', '#IA'];
const SHORTS_HASHTAGS = ['#Shorts', '#Short', '#TikTok', '#Reels', '#YouTube'];
const ANIMAL_HASHTAGS = ['#Chat', '#Pigeon', '#AnimauxDrôles', '#FunnyAnimals', '#Cat'];

export function generateYoutubeTitle(episodeId: number, episodeTitle: string, seriesTitle: string): string {
  const clean = episodeTitle.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '');
  const ep = String(episodeId).padStart(2, '0');
  const shortened = clean.length > 50 ? clean.slice(0, 47) + '...' : clean;
  return `${shortened} 🐱⚡ EP${ep} — ${seriesTitle}`;
}

export function generateShortsTitle(episodeId: number, episodeTitle: string): string {
  const clean = episodeTitle.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '');
  const shortened = clean.length > 40 ? clean.slice(0, 37) + '...' : clean;
  return `${shortened} 🐱⚡🐦 #Shorts`;
}

export function generateYoutubeDescription(episode: Episode, series: Series): string {
  const clean = episode.title.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '');
  const hashtags = generateHashtags(episode, 'youtube').join(' ');
  return `🐱 ${clean}

${episode.synopsis ?? 'Saphir le chat contre Pioupiou le pigeon dans une nouvelle aventure épique !'}

📺 Série : ${series.title}
🎬 Saison 1 · Épisode ${episode.id}
⏱️ Durée : ~30 secondes
🤖 Produit avec IA (DALL-E, ElevenLabs, Runway)

📌 TIMESTAMPS
${episode.scenes.map((sc, i) => `${String(i * 6).padStart(2, '0')}:${String(0).padStart(2, '0')} — Scène ${sc.id}`).join('\n')}

${hashtags}

💬 Laissez un commentaire, ça motive !
👍 Likez si vous voulez la suite !
🔔 Abonnez-vous pour ne rien rater !`;
}

export function generateShortsDescription(episode: Episode): string {
  const clean = episode.title.replace(/^ÉPISODE\s+\d+\s*[—-]\s*/i, '');
  const hashtags = generateHashtags(episode, 'tiktok').join(' ');
  return `${clean} 🐱⚡🐦\n\n${hashtags}`;
}

export function generateHashtags(episode: Episode, platform: 'youtube' | 'tiktok' | 'instagram' | 'twitter' | 'facebook'): string[] {
  const episodeTag = `#EP${String(episode.id).padStart(2, '0')}`;
  const themeTag = episode.theme
    ? '#' + episode.theme.replace(/\s+/g, '').replace(/[^a-zA-ZÀ-ÿ0-9]/g, '').slice(0, 20)
    : null;

  const base = [...SERIES_HASHTAGS, episodeTag];
  if (themeTag) base.push(themeTag);

  const platformSpecific: Record<string, string[]> = {
    youtube:   [...ANIMAL_HASHTAGS, '#Animation', '#CourtMétrage', '#HumourFrançais'],
    tiktok:    [...SHORTS_HASHTAGS, ...ANIMAL_HASHTAGS.slice(0, 3), '#Drôle', '#Humour'],
    instagram: [...SHORTS_HASHTAGS.slice(0, 2), ...ANIMAL_HASHTAGS, '#Créatif'],
    twitter:   [...ANIMAL_HASHTAGS.slice(0, 2), '#Animation', '#Drôle'],
    facebook:  [...ANIMAL_HASHTAGS, '#Partager', '#FunnyVideo'],
  };

  const combined = [...base, ...(platformSpecific[platform] ?? [])];
  const limit = platform === 'twitter' ? 5 : platform === 'youtube' ? 30 : 20;
  return [...new Set(combined)].slice(0, limit);
}

export function detectTrendingKeywords(episode: Episode): string[] {
  const base = ['animation IA', 'chat troll', 'pigeon drôle', 'short humoristique'];
  const theme = episode.theme ? [episode.theme] : [];
  const fromTitle = episode.title
    .toLowerCase()
    .replace(/^épisode\s+\d+\s*[—-]\s*/i, '')
    .split(/\s+/)
    .filter(w => w.length > 3);
  return [...new Set([...base, ...theme, ...fromTitle.slice(0, 3)])];
}

export function generateAllSeo(episode: Episode, series: Series): Record<Platform, SeoContent> {
  const platforms: Platform[] = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'];

  const result = {} as Record<Platform, SeoContent>;
  for (const platform of platforms) {
    const isShort = platform !== 'youtube';
    result[platform] = {
      title: isShort ? generateShortsTitle(episode.id, episode.title) : generateYoutubeTitle(episode.id, episode.title, series.title),
      description: isShort ? generateShortsDescription(episode) : generateYoutubeDescription(episode, series),
      hashtags: generateHashtags(episode, platform),
      keywords: detectTrendingKeywords(episode),
      tags: detectTrendingKeywords(episode).map(k => k.replace(/\s+/g, '')),
      platform,
    };
  }
  return result;
}
