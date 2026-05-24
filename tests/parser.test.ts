import { describe, it, expect, beforeAll } from 'vitest';
import { parseMarkdown } from '../src/parser/index.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const SAMPLE_MD = `\\# MINI-SÉRIE : \\*\\*SAPHIR VS PIOUPIOU\\*\\*

\\### Saison 1 — "Le Territoire Impossible"

Style : Pixar + DreamWorks cartoon
Format : 5 épisodes × 30 secondes
Structure : 5 scènes × 6 secondes
Rendu : ultra détaillé 3D

\\---

\\# ÉPISODE 1 — « LE BALCON MAUDIT »

\\## Scène 1 — "L'Entrée du Prédateur"

⏱ 0s → 6s

\\### Prompt image

Un balcon parisien, Saphir surgit dramatiquement, style Pixar ultra détaillé, fourrure réaliste.

\\### Narration

> « Chaque matin… Saphir revient réclamer SON territoire. »

\\### Effets

\\* zoom rapide anime
\\* poussière au ralenti
\\* rugissement ridicule du chat

\\### Décor

\\* vieux balcon haussmannien
\\* ciel bleu saturé

\\---

\\## Scène 2 — "Le Roi du Troll"

⏱ 6s → 12s

\\### Prompt image

Pioupiou allongé sur une chaise longue avec lunettes pixel noires, popcorn géant, style cartoon.

\\### Narration

> « Pioupiou… influenceur du chaos. »

\\### Effets

\\* notification TikTok
\\* rire pigeon auto-tuné

\\### Décor

\\* pancarte "Pioupiou Show"
\\* caméra suspendue

\\---

\\# ÉPISODE 2 — « OPÉRATION THON »

\\## Thème

Saphir tente de voler le sandwich au thon de Pioupiou.

\\### Moments clés

1\\. infiltration ninja ratée
2\\. camouflage ridicule en pigeon
3\\. Pioupiou découvre la supercherie

\\### Effets dominants

\\* parkour cartoon
\\* musique Mission Impossible absurde

\\### Décors

\\* toits parisiens
\\* marché au poisson

\\---

\\# IDENTITÉ DES PERSONNAGES

\\## SAPHIR

\\* chat roux ultra dramatique
\\* énergie anime excessive
\\* échoue systématiquement

\\## PIOUPIOU

\\* pigeon troll génial
\\* calme absolu
\\* influenceur viral

\\---

\\# STYLE AUDIO

\\## Musique

\\* trap cartoon
\\* orchestral absurde

\\## Sound design

\\* griffes exagérées
\\* cris cartoon
`;

const FIXTURE_PATH = join('tests', 'fixtures', 'sample.md');

beforeAll(() => {
  mkdirSync(join('tests', 'fixtures'), { recursive: true });
  writeFileSync(FIXTURE_PATH, SAMPLE_MD, 'utf-8');
});

describe('parseMarkdown — détection des épisodes', () => {
  it('détecte 2 épisodes', () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.errors).toHaveLength(0);
    expect(result.series.episodes).toHaveLength(2);
  });

  it("titre de la série contient SAPHIR VS PIOUPIOU", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.series.title).toContain('SAPHIR VS PIOUPIOU');
  });

  it("saison contient 'Saison 1'", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.series.season).toContain('Saison 1');
  });

  it("épisode 1 est en format détaillé", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.series.episodes[0].format).toBe('detailed');
  });

  it("épisode 2 est en format résumé", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.series.episodes[1].format).toBe('summary');
  });
});

describe('parseMarkdown — détection des scènes', () => {
  it("épisode 1 a 2 scènes détaillées", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.series.episodes[0].scenes).toHaveLength(2);
  });

  it("scène 1 a le bon timestamp", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const scene = result.series.episodes[0].scenes[0];
    expect(scene.timeStart).toBe(0);
    expect(scene.timeEnd).toBe(6);
  });

  it("scène 2 a le bon timestamp", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const scene = result.series.episodes[0].scenes[1];
    expect(scene.timeStart).toBe(6);
    expect(scene.timeEnd).toBe(12);
  });

  it("épisode 2 génère 3 scènes synthétiques depuis les moments clés", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.series.episodes[1].scenes).toHaveLength(3);
  });
});

describe('parseMarkdown — extraction des prompts', () => {
  it("prompt image scène 1 contient 'balcon'", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const scene = result.series.episodes[0].scenes[0];
    expect(scene.promptImage.toLowerCase()).toContain('balcon');
  });

  it("narration scène 1 contient le texte de la narration", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const scene = result.series.episodes[0].scenes[0];
    expect(scene.narration).toContain('territoire');
  });

  it("effets scène 1 contient 'zoom rapide anime'", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const scene = result.series.episodes[0].scenes[0];
    expect(scene.effects).toContain('zoom rapide anime');
  });

  it("décor scène 1 contient 'vieux balcon haussmannien'", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const scene = result.series.episodes[0].scenes[0];
    expect(scene.decor).toContain('vieux balcon haussmannien');
  });

  it("prompt vidéo contient '6 secondes'", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const scene = result.series.episodes[0].scenes[0];
    expect(scene.promptVideo).toContain('6 secondes');
  });
});

describe('parseMarkdown — personnages et styles', () => {
  it("détecte les personnages SAPHIR et PIOUPIOU", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const names = result.series.characters.map(c => c.name);
    expect(names).toContain('SAPHIR');
    expect(names).toContain('PIOUPIOU');
  });

  it("SAPHIR a des traits", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    const saphir = result.series.characters.find(c => c.name === 'SAPHIR');
    expect(saphir?.traits.length).toBeGreaterThan(0);
  });

  it("style audio contient de la musique", () => {
    const result = parseMarkdown(FIXTURE_PATH);
    expect(result.series.audioStyle.music.length).toBeGreaterThan(0);
  });
});
