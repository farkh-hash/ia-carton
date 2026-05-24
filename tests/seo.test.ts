import { describe, it, expect } from 'vitest';
import {
  generateYoutubeTitle,
  generateShortsTitle,
  generateYoutubeDescription,
  generateShortsDescription,
  generateHashtags,
  detectTrendingKeywords,
  generateAllSeo,
} from '../src/seo/index.js';
import type { Episode, Series } from '../src/parser/types.js';

const mockEpisode: Episode = {
  id: 1,
  title: 'ÉPISODE 1 — LE BALCON MAUDIT',
  synopsis: 'Saphir et Pioupiou s\'affrontent sur le balcon.',
  theme: 'Rivalité',
  scenes: [
    { id: 1, title: 'Scène 1 — Intro', description: 'Intro', imagePrompt: '', videoPrompt: '', voiceLines: [], duration: 6, status: 'draft', tags: [] },
    { id: 2, title: 'Scène 2 — Conflit', description: 'Conflit', imagePrompt: '', videoPrompt: '', voiceLines: [], duration: 6, status: 'draft', tags: [] },
    { id: 3, title: 'Scène 3 — Escalade', description: 'Escalade', imagePrompt: '', videoPrompt: '', voiceLines: [], duration: 6, status: 'draft', tags: [] },
    { id: 4, title: 'Scène 4 — Résolution', description: 'Résolution', imagePrompt: '', videoPrompt: '', voiceLines: [], duration: 6, status: 'draft', tags: [] },
    { id: 5, title: 'Scène 5 — Fin', description: 'Fin', imagePrompt: '', videoPrompt: '', voiceLines: [], duration: 6, status: 'draft', tags: [] },
  ],
};

const mockSeries: Series = {
  title: 'SAPHIR VS PIOUPIOU',
  season: 'Saison 1',
  episodes: [mockEpisode],
};

describe('generateYoutubeTitle', () => {
  it('strips episode prefix', () => {
    const title = generateYoutubeTitle(1, mockEpisode.title, mockSeries.title);
    expect(title).not.toContain('ÉPISODE 1');
    expect(title).toContain('EP01');
  });

  it('includes series title', () => {
    const title = generateYoutubeTitle(1, mockEpisode.title, mockSeries.title);
    expect(title).toContain('SAPHIR VS PIOUPIOU');
  });

  it('truncates long titles', () => {
    const longTitle = 'ÉPISODE 1 — ' + 'A'.repeat(60);
    const title = generateYoutubeTitle(1, longTitle, mockSeries.title);
    expect(title.length).toBeLessThan(150);
  });
});

describe('generateShortsTitle', () => {
  it('strips episode prefix', () => {
    const title = generateShortsTitle(1, mockEpisode.title);
    expect(title).not.toContain('ÉPISODE 1 —');
  });

  it('includes Shorts hashtag', () => {
    const title = generateShortsTitle(1, mockEpisode.title);
    expect(title).toContain('#Shorts');
  });

  it('truncates to 40 chars before suffix', () => {
    const longTitle = 'ÉPISODE 1 — ' + 'B'.repeat(60);
    const title = generateShortsTitle(1, longTitle);
    expect(title).toContain('...');
  });
});

describe('generateYoutubeDescription', () => {
  it('contains series title', () => {
    const desc = generateYoutubeDescription(mockEpisode, mockSeries);
    expect(desc).toContain('SAPHIR VS PIOUPIOU');
  });

  it('contains timestamps section', () => {
    const desc = generateYoutubeDescription(mockEpisode, mockSeries);
    expect(desc).toContain('TIMESTAMPS');
  });

  it('contains episode number', () => {
    const desc = generateYoutubeDescription(mockEpisode, mockSeries);
    expect(desc).toContain('Épisode 1');
  });

  it('contains hashtags', () => {
    const desc = generateYoutubeDescription(mockEpisode, mockSeries);
    expect(desc).toContain('#');
  });
});

describe('generateShortsDescription', () => {
  it('is short', () => {
    const desc = generateShortsDescription(mockEpisode);
    expect(desc.length).toBeLessThan(300);
  });

  it('contains hashtags', () => {
    const desc = generateShortsDescription(mockEpisode);
    expect(desc).toContain('#');
  });
});

describe('generateHashtags', () => {
  it('youtube returns up to 30 hashtags', () => {
    const tags = generateHashtags(mockEpisode, 'youtube');
    expect(tags.length).toBeLessThanOrEqual(30);
    expect(tags.length).toBeGreaterThan(0);
  });

  it('twitter returns max 5 hashtags', () => {
    const tags = generateHashtags(mockEpisode, 'twitter');
    expect(tags.length).toBeLessThanOrEqual(5);
  });

  it('all tags start with #', () => {
    const tags = generateHashtags(mockEpisode, 'instagram');
    expect(tags.every(t => t.startsWith('#'))).toBe(true);
  });

  it('no duplicate hashtags', () => {
    const tags = generateHashtags(mockEpisode, 'youtube');
    const unique = new Set(tags);
    expect(unique.size).toBe(tags.length);
  });

  it('includes episode-specific tag', () => {
    const tags = generateHashtags(mockEpisode, 'youtube');
    expect(tags).toContain('#EP01');
  });
});

describe('detectTrendingKeywords', () => {
  it('returns array of strings', () => {
    const kw = detectTrendingKeywords(mockEpisode);
    expect(Array.isArray(kw)).toBe(true);
    expect(kw.length).toBeGreaterThan(0);
  });

  it('includes base keywords', () => {
    const kw = detectTrendingKeywords(mockEpisode);
    expect(kw).toContain('animation IA');
  });
});

describe('generateAllSeo', () => {
  it('returns content for all 5 platforms', () => {
    const seo = generateAllSeo(mockEpisode, mockSeries);
    const platforms = ['youtube', 'tiktok', 'instagram', 'twitter', 'facebook'] as const;
    for (const p of platforms) {
      expect(seo[p]).toBeDefined();
      expect(seo[p].title).toBeTruthy();
      expect(seo[p].description).toBeTruthy();
      expect(Array.isArray(seo[p].hashtags)).toBe(true);
    }
  });

  it('youtube has longer description than tiktok', () => {
    const seo = generateAllSeo(mockEpisode, mockSeries);
    expect(seo.youtube.description.length).toBeGreaterThan(seo.tiktok.description.length);
  });
});
