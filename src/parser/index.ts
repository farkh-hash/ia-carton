import { readFileSync } from 'fs';
import type {
  ParseResult,
  Series,
  Episode,
  Scene,
  Character,
  AudioStyle,
  TechnicalFormat,
} from './types.js';

// Supprime les antislashs d'échappement Markdown
function unescape(text: string): string {
  return text.replace(/\\([#*[\]()_`>!{}\-+.])/g, '$1');
}

function cleanLine(line: string): string {
  return unescape(line).trim();
}

// Découpe le texte en sections délimitées par un préfixe d'en-tête
function splitBySections(
  lines: string[],
  prefix: string
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  let current = '';
  let content: string[] = [];

  for (const raw of lines) {
    const line = cleanLine(raw);
    if (line.startsWith(prefix + ' ')) {
      if (current) result[current] = content;
      current = line.slice(prefix.length).trim();
      content = [];
    } else {
      content.push(line);
    }
  }
  if (current) result[current] = content;
  return result;
}

function extractBulletList(lines: string[]): string[] {
  return lines
    .map(l => l.trim())
    .filter(l => (l.startsWith('*') || l.startsWith('-')) && !/^[-]{2,}$/.test(l))
    .map(l => l.replace(/^[*\-]\s*/, '').trim())
    .filter(Boolean);
}

function extractNumberedList(lines: string[]): string[] {
  return lines
    .map(l => l.trim())
    .filter(l => /^\d+\./.test(l))
    .map(l => l.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);
}

function parseTimestamp(line: string): { start: number; end: number } | null {
  const m = line.match(/⏱\s*(\d+)s\s*[→>]\s*(\d+)s/);
  if (!m) return null;
  return { start: parseInt(m[1], 10), end: parseInt(m[2], 10) };
}

function extractNarration(lines: string[]): string {
  const blockquote = lines.find(l => l.trim().startsWith('>'));
  if (blockquote) {
    return blockquote
      .replace(/^>\s*/, '')
      .replace(/[«»""'']/g, '')
      .trim();
  }
  return lines
    .map(l => l.trim())
    .filter(Boolean)
    .join(' ');
}

// Génère un prompt vidéo à partir du prompt image
function generateVideoPrompt(promptImage: string, effects: string[]): string {
  const motionDesc =
    effects.length > 0
      ? effects.slice(0, 3).join(', ')
      : 'mouvement fluide, animation cartoon exagérée';
  return `${promptImage} | Animation: ${motionDesc} | Style: cartoon 3D cinématographique, 6 secondes, 24fps, format 9:16 TikTok`;
}

function parseDetailedScene(sceneBlock: string[], sceneId: number): Scene {
  const lines = sceneBlock.map(cleanLine);

  const titleLine = lines.find(l => /^##\s+Scène/.test(l)) ?? '';
  const title = titleLine.replace(/^##\s+/, '').trim();

  const tsLine = lines.find(l => l.includes('⏱')) ?? '';
  const ts = parseTimestamp(tsLine);

  const sections = splitBySections(sceneBlock, '###');

  const promptImageLines = sections['Prompt image'] ?? [];
  const narrationLines = sections['Narration'] ?? [];
  const effetsLines = sections['Effets'] ?? [];
  const decorLines = sections['Décor'] ?? sections['Décors'] ?? [];

  const promptImage = promptImageLines
    .map(cleanLine)
    .filter(Boolean)
    .join(' ');
  const effects = extractBulletList(effetsLines);
  const decor = extractBulletList(decorLines);
  const narration = extractNarration(narrationLines);

  return {
    id: sceneId,
    title,
    timeStart: ts?.start ?? (sceneId - 1) * 6,
    timeEnd: ts?.end ?? sceneId * 6,
    promptImage,
    promptVideo: generateVideoPrompt(promptImage, effects),
    narration,
    effects,
    decor,
  };
}

// Crée des scènes synthétiques pour les épisodes résumés (format summary)
function synthesizeScenesFromSummary(
  keyMoments: string[],
  episodeTitle: string,
  decors: string[]
): Scene[] {
  const decorContext = decors.slice(0, 2).join(', ');
  return keyMoments.map((moment, i) => {
    const promptImage = `${moment} — ${episodeTitle} — style Pixar cartoon 3D cinématographique, personnages Saphir le chat roux et Pioupiou le pigeon, ${decorContext}, lumière cinéma, ultra détaillé`;
    const effects = ['animation cartoon exagérée', 'zoom dynamique', 'transition TikTok'];
    return {
      id: i + 1,
      title: `Scène ${i + 1} — ${moment.slice(0, 40)}`,
      timeStart: i * 6,
      timeEnd: (i + 1) * 6,
      promptImage,
      promptVideo: generateVideoPrompt(promptImage, effects),
      narration: moment,
      effects,
      decor: decors,
    };
  });
}

function parseEpisodeBlock(block: string, episodeId: number): Episode {
  const lines = block.split('\n');
  const cleanedLines = lines.map(cleanLine);

  // Titre de l'épisode
  const titleLine = cleanedLines.find(l => /^#\s+ÉPISODE/.test(l)) ?? '';
  const title = titleLine.replace(/^#\s+/, '').trim();
  const slug = `episode-${String(episodeId).padStart(2, '0')}`;

  // Détecte si c'est un format détaillé (contient des scènes ##)
  const hasDetailedScenes = cleanedLines.some(l => /^##\s+Scène/.test(l));

  if (hasDetailedScenes) {
    // Format détaillé : découpe par scène ##
    const scenes: Scene[] = [];
    let currentScene: string[] = [];
    let inScene = false;
    let sceneId = 0;

    for (const line of lines) {
      const cl = cleanLine(line);
      if (/^##\s+Scène/.test(cl)) {
        if (inScene && currentScene.length > 0) {
          scenes.push(parseDetailedScene(currentScene, sceneId));
        }
        inScene = true;
        sceneId++;
        currentScene = [line];
      } else if (/^#\s+ÉPISODE/.test(cl) && inScene) {
        break;
      } else if (inScene) {
        currentScene.push(line);
      }
    }
    if (inScene && currentScene.length > 0) {
      scenes.push(parseDetailedScene(currentScene, sceneId));
    }

    return { id: episodeId, slug, title, scenes, format: 'detailed' };
  }

  // Format résumé : thème + moments clés
  const sections = splitBySections(lines, '##');
  const themeLines = sections['Thème'] ?? [];
  const theme = themeLines.map(cleanLine).filter(Boolean).join(' ');

  const subSections = splitBySections(lines, '###');
  const momentLines =
    subSections['Moments clés'] ?? subSections['Scènes'] ?? [];
  const effectLines = subSections['Effets dominants'] ?? subSections['Effets'] ?? [];
  const decorLines = subSections['Décors'] ?? subSections['Décor'] ?? [];

  const keyMoments = extractNumberedList(momentLines);
  const dominantEffects = extractBulletList(effectLines);
  const decors = extractBulletList(decorLines);

  const scenes = synthesizeScenesFromSummary(keyMoments, title, decors);

  return {
    id: episodeId,
    slug,
    title,
    theme,
    keyMoments,
    scenes,
    dominantEffects,
    decors,
    format: 'summary',
  };
}

function parseSeriesMetadata(headerBlock: string): Partial<Series> {
  const lines = headerBlock.split('\n').map(cleanLine).filter(Boolean);

  const getField = (prefix: string): string => {
    const line = lines.find(l => l.startsWith(prefix));
    return line ? line.slice(prefix.length).trim() : '';
  };

  const title = lines
    .find(l => /^#\s+MINI/.test(l) || l.includes('SAPHIR VS PIOUPIOU'))
    ?.replace(/^#+\s*/, '')
    .replace(/\*\*/g, '')
    .trim() ?? 'SAPHIR VS PIOUPIOU';

  const seasonLine =
    lines.find(l => /Saison/.test(l)) ?? '';
  const season = seasonLine
    .replace(/^#+\s*/, '')
    .trim();

  return {
    title,
    season,
    style: getField('Style :'),
    format: getField('Format :'),
    structure: getField('Structure :'),
    render: getField('Rendu :'),
  };
}

function parseCharacters(block: string): Character[] {
  const characters: Character[] = [];
  const sections = splitBySections(block.split('\n'), '##');

  for (const [name, lines] of Object.entries(sections)) {
    if (name === 'SAPHIR' || name === 'PIOUPIOU') {
      characters.push({
        name,
        traits: extractBulletList(lines),
      });
    }
  }
  return characters;
}

function parseAudioStyle(block: string): AudioStyle {
  const sections = splitBySections(block.split('\n'), '##');
  return {
    music: extractBulletList(sections['Musique'] ?? []),
    soundDesign: extractBulletList(sections['Sound design'] ?? []),
  };
}

function parseTechnicalFormat(block: string): TechnicalFormat {
  const sections = splitBySections(block.split('\n'), '##');
  const videoLines = sections['Vidéo'] ?? [];
  const toolLines = sections['IA recommandées'] ?? [];

  return {
    video: extractBulletList(videoLines),
    recommendedTools: extractBulletList(toolLines).map(l =>
      l.replace(/\[(.+?)\]\(.+?\)/, '$1')
    ),
  };
}

export function parseMarkdown(filePath: string): ParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let raw: string;
  try {
    raw = readFileSync(filePath, 'utf-8');
  } catch (e) {
    return {
      series: {
        title: '',
        season: '',
        style: '',
        format: '',
        structure: '',
        render: '',
        episodes: [],
        characters: [],
        audioStyle: { music: [], soundDesign: [] },
        technicalFormat: { video: [], recommendedTools: [] },
      },
      errors: [`Impossible de lire le fichier: ${filePath}`],
      warnings: [],
    };
  }

  const content = unescape(raw);
  const lines = content.split('\n');

  // Découpe le contenu en blocs par # ÉPISODE, # STYLE, # IDENTITÉ, # STYLE AUDIO, # FORMAT
  const blocks: Array<{ type: string; content: string }> = [];
  let currentType = 'header';
  let currentLines: string[] = [];

  for (const line of lines) {
    const cl = line.trim();
    if (/^#\s+ÉPISODE/.test(cl)) {
      blocks.push({ type: currentType, content: currentLines.join('\n') });
      currentType = 'episode';
      currentLines = [line];
    } else if (/^#\s+STYLE VISUEL/.test(cl)) {
      blocks.push({ type: currentType, content: currentLines.join('\n') });
      currentType = 'visual';
      currentLines = [line];
    } else if (/^#\s+IDENTITÉ/.test(cl)) {
      blocks.push({ type: currentType, content: currentLines.join('\n') });
      currentType = 'characters';
      currentLines = [line];
    } else if (/^#\s+STYLE AUDIO/.test(cl)) {
      blocks.push({ type: currentType, content: currentLines.join('\n') });
      currentType = 'audio';
      currentLines = [line];
    } else if (/^#\s+FORMAT TECHNIQUE/.test(cl)) {
      blocks.push({ type: currentType, content: currentLines.join('\n') });
      currentType = 'technical';
      currentLines = [line];
    } else {
      currentLines.push(line);
    }
  }
  blocks.push({ type: currentType, content: currentLines.join('\n') });

  const headerBlock = blocks.find(b => b.type === 'header')?.content ?? '';
  const episodeBlocks = blocks.filter(b => b.type === 'episode');
  const charactersBlock = blocks.find(b => b.type === 'characters')?.content ?? '';
  const audioBlock = blocks.find(b => b.type === 'audio')?.content ?? '';
  const technicalBlock = blocks.find(b => b.type === 'technical')?.content ?? '';

  const meta = parseSeriesMetadata(headerBlock);

  const episodes: Episode[] = episodeBlocks.map((b, i) => {
    try {
      return parseEpisodeBlock(b.content, i + 1);
    } catch (e) {
      errors.push(`Erreur parsing épisode ${i + 1}: ${e}`);
      return {
        id: i + 1,
        slug: `episode-${String(i + 1).padStart(2, '0')}`,
        title: `Épisode ${i + 1}`,
        scenes: [],
        format: 'summary' as const,
      };
    }
  });

  if (episodes.length === 0) {
    warnings.push('Aucun épisode détecté dans le fichier source.');
  }

  const characters = parseCharacters(charactersBlock);
  const audioStyle = parseAudioStyle(audioBlock);
  const technicalFormat = parseTechnicalFormat(technicalBlock);

  const series: Series = {
    title: meta.title ?? 'SAPHIR VS PIOUPIOU',
    season: meta.season ?? 'Saison 1',
    style: meta.style ?? 'Pixar + DreamWorks + Anime cartoon',
    format: meta.format ?? '5 épisodes × 30 secondes',
    structure: meta.structure ?? '5 scènes × 6 secondes',
    render: meta.render ?? 'ultra détaillé 3D',
    episodes,
    characters,
    audioStyle,
    technicalFormat,
  };

  return { series, errors, warnings };
}
