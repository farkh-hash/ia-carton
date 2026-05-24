import { useState, useEffect } from 'react';
import type { Series } from '../../parser/types.js';
import styles from './Continuity.module.css';

interface ContinuityProps { series: Series; }

interface CharacterMemory {
  characterId: string;
  name: string;
  history: CharacterState[];
  latestState: CharacterState | null;
  updatedAt: string;
}

interface CharacterState {
  characterId: string;
  name: string;
  episodeId: number;
  sceneId: number;
  location: string;
  emotionalState: string;
  props: string[];
  appearance: string;
  timestamp: string;
}

interface ContinuityIssue {
  type: 'location' | 'prop' | 'emotion' | 'appearance';
  severity: 'warning' | 'error';
  description: string;
  episodeId: number;
  sceneId: number;
  characterId: string;
}

const CHARACTER_IDS = ['saphir', 'pioupiou'];
const CHARACTER_ICONS: Record<string, string> = { saphir: '🐱', pioupiou: '🕊️' };
const EMOTION_COLORS: Record<string, string> = {
  joie: '#48bb78', colère: '#f56565', tristesse: '#63b3ed',
  peur: '#f6ad55', surprise: '#b794f4', neutre: '#718096',
};

const DEFAULT_MOCK: Record<string, CharacterMemory> = {
  saphir: {
    characterId: 'saphir', name: 'Saphir', updatedAt: new Date().toISOString(),
    latestState: { characterId: 'saphir', name: 'Saphir', episodeId: 1, sceneId: 3, location: 'Toit de l\'immeuble', emotionalState: 'colère', props: ['manteau rouge'], appearance: 'chat roux, yeux verts', timestamp: new Date().toISOString() },
    history: [
      { characterId: 'saphir', name: 'Saphir', episodeId: 1, sceneId: 1, location: 'Rue', emotionalState: 'neutre', props: [], appearance: 'chat roux, yeux verts', timestamp: new Date().toISOString() },
      { characterId: 'saphir', name: 'Saphir', episodeId: 1, sceneId: 2, location: 'Parc', emotionalState: 'joie', props: ['balle'], appearance: 'chat roux, yeux verts', timestamp: new Date().toISOString() },
      { characterId: 'saphir', name: 'Saphir', episodeId: 1, sceneId: 3, location: 'Toit de l\'immeuble', emotionalState: 'colère', props: ['manteau rouge'], appearance: 'chat roux, yeux verts', timestamp: new Date().toISOString() },
    ],
  },
  pioupiou: {
    characterId: 'pioupiou', name: 'Pioupiou', updatedAt: new Date().toISOString(),
    latestState: { characterId: 'pioupiou', name: 'Pioupiou', episodeId: 1, sceneId: 3, location: 'Toit de l\'immeuble', emotionalState: 'surprise', props: ['plume dorée'], appearance: 'pigeon gris-bleu, tache dorée', timestamp: new Date().toISOString() },
    history: [
      { characterId: 'pioupiou', name: 'Pioupiou', episodeId: 1, sceneId: 1, location: 'Ciel', emotionalState: 'joie', props: [], appearance: 'pigeon gris-bleu, tache dorée', timestamp: new Date().toISOString() },
      { characterId: 'pioupiou', name: 'Pioupiou', episodeId: 1, sceneId: 3, location: 'Toit de l\'immeuble', emotionalState: 'surprise', props: ['plume dorée'], appearance: 'pigeon gris-bleu, tache dorée', timestamp: new Date().toISOString() },
    ],
  },
};

async function loadMemory(characterId: string): Promise<CharacterMemory | null> {
  try {
    const res = await fetch(`/data/memory/${characterId}-memory.json`);
    if (!res.ok) return null;
    return await res.json() as CharacterMemory;
  } catch { return null; }
}

function detectIssues(memory: CharacterMemory): ContinuityIssue[] {
  const issues: ContinuityIssue[] = [];
  const history = memory.history;
  for (let i = 1; i < history.length; i++) {
    const prev = history[i - 1]!;
    const curr = history[i]!;
    if (prev.episodeId === curr.episodeId && prev.sceneId + 1 === curr.sceneId) {
      if (prev.location && curr.location && prev.location !== curr.location && !curr.location.toLowerCase().includes('vers')) {
        issues.push({ type: 'location', severity: 'warning', description: `Était à "${prev.location}", maintenant à "${curr.location}" sans transition`, episodeId: curr.episodeId, sceneId: curr.sceneId, characterId: memory.characterId });
      }
    }
    const disappeared = prev.props.filter(p => !curr.props.includes(p));
    if (disappeared.length > 0 && prev.episodeId === curr.episodeId) {
      issues.push({ type: 'prop', severity: 'warning', description: `Accessoire(s) disparu(s) : ${disappeared.join(', ')}`, episodeId: curr.episodeId, sceneId: curr.sceneId, characterId: memory.characterId });
    }
  }
  return issues;
}

export function Continuity({ series }: ContinuityProps) {
  const [memories, setMemories] = useState<Record<string, CharacterMemory>>({});
  const [isMock, setIsMock] = useState(false);
  const [selected, setSelected] = useState<string>('saphir');

  useEffect(() => {
    Promise.all(CHARACTER_IDS.map(id => loadMemory(id))).then(results => {
      const loaded: Record<string, CharacterMemory> = {};
      let anyReal = false;
      CHARACTER_IDS.forEach((id, i) => {
        if (results[i]) { loaded[id] = results[i]!; anyReal = true; }
        else { loaded[id] = DEFAULT_MOCK[id]!; }
      });
      setMemories(loaded);
      setIsMock(!anyReal);
    });
  }, []);

  const mem = memories[selected];
  const issues = mem ? detectIssues(mem) : [];

  const emotions = mem?.history.reduce<Record<string, number>>((acc, s) => {
    const e = s.emotionalState || 'neutre';
    acc[e] = (acc[e] ?? 0) + 1;
    return acc;
  }, {}) ?? {};

  return (
    <div className={styles.root}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <h2 className={styles.title}>Continuité Personnages</h2>
        {isMock && <span style={{ fontSize: 11, background: 'rgba(255,107,53,0.2)', color: '#ff6b35', padding: '2px 8px', borderRadius: 4 }}>données simulées — lancez npm run parse</span>}
      </div>

      <div className={styles.charTabs}>
        {CHARACTER_IDS.map(id => (
          <button key={id} className={`${styles.charTab} ${selected === id ? styles.charTabActive : ''}`} onClick={() => setSelected(id)}>
            <span>{CHARACTER_ICONS[id]}</span>
            <span>{memories[id]?.name ?? id}</span>
          </button>
        ))}
      </div>

      {mem && (
        <div className={styles.content}>
          <div className={styles.col}>
            <div className={styles.card}>
              <div className={styles.cardTitle}>État actuel</div>
              <div className={styles.stateGrid}>
                <div className={styles.stateItem}>
                  <div className={styles.stateLabel}>Localisation</div>
                  <div className={styles.stateValue}>📍 {mem.latestState?.location ?? '—'}</div>
                </div>
                <div className={styles.stateItem}>
                  <div className={styles.stateLabel}>État émotionnel</div>
                  <div className={styles.stateValue} style={{ color: EMOTION_COLORS[mem.latestState?.emotionalState ?? ''] ?? 'var(--text)' }}>
                    {mem.latestState?.emotionalState ?? '—'}
                  </div>
                </div>
                <div className={styles.stateItem}>
                  <div className={styles.stateLabel}>Apparence</div>
                  <div className={styles.stateValue}>{mem.latestState?.appearance ?? '—'}</div>
                </div>
                <div className={styles.stateItem}>
                  <div className={styles.stateLabel}>Accessoires</div>
                  <div className={styles.stateValue}>
                    {mem.latestState?.props.length ? mem.latestState.props.join(', ') : 'aucun'}
                  </div>
                </div>
                <div className={styles.stateItem}>
                  <div className={styles.stateLabel}>Dernière scène</div>
                  <div className={styles.stateValue}>
                    EP{String(mem.latestState?.episodeId ?? 0).padStart(2, '0')} · Scène {mem.latestState?.sceneId ?? '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.card}>
              <div className={styles.cardTitle}>Émotions ({mem.history.length} scènes)</div>
              <div className={styles.emotions}>
                {Object.entries(emotions).sort((a, b) => b[1] - a[1]).map(([emotion, count]) => (
                  <div key={emotion} className={styles.emotionRow}>
                    <span className={styles.emotionDot} style={{ background: EMOTION_COLORS[emotion] ?? '#718096' }} />
                    <span className={styles.emotionName}>{emotion}</span>
                    <div className={styles.emotionTrack}>
                      <div className={styles.emotionFill} style={{ width: `${(count / mem.history.length) * 100}%`, background: EMOTION_COLORS[emotion] ?? '#718096' }} />
                    </div>
                    <span className={styles.emotionCount}>{count}x</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.col}>
            <div className={styles.card}>
              <div className={styles.cardTitle}>
                Problèmes de continuité
                {issues.length > 0 && <span className={styles.issueBadge}>{issues.length}</span>}
              </div>
              {issues.length === 0 ? (
                <div className={styles.noIssues}>✅ Aucun problème détecté</div>
              ) : (
                <div className={styles.issueList}>
                  {issues.map((issue, i) => (
                    <div key={i} className={`${styles.issue} ${issue.severity === 'error' ? styles.issueError : styles.issueWarning}`}>
                      <div className={styles.issueMeta}>
                        EP{String(issue.episodeId).padStart(2,'0')} · Sc.{issue.sceneId} · {issue.type}
                      </div>
                      <div className={styles.issueDesc}>{issue.description}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.card}>
              <div className={styles.cardTitle}>Historique des scènes</div>
              <div className={styles.history}>
                {mem.history.map((state, i) => (
                  <div key={i} className={styles.historyRow}>
                    <span className={styles.historyEp}>EP{String(state.episodeId).padStart(2,'0')}·S{state.sceneId}</span>
                    <span className={styles.historyEmotion} style={{ color: EMOTION_COLORS[state.emotionalState] ?? 'var(--text-muted)' }}>{state.emotionalState}</span>
                    <span className={styles.historyLoc}>{state.location}</span>
                    {state.props.length > 0 && <span className={styles.historyProps}>{state.props.join(', ')}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
