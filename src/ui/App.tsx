import { useState, useCallback } from 'react';
import type { Series } from '../parser/types.js';
import { EpisodeList } from './components/EpisodeList.js';
import { EpisodeDetail } from './components/EpisodeDetail.js';
import { LoadView } from './components/LoadView.js';
import { Dashboard } from './components/Dashboard.js';
import { PromptLab } from './components/PromptLab.js';
import { QualityReport } from './components/QualityReport.js';
import { AssetsView } from './components/AssetsView.js';
import { RenderQueue } from './components/RenderQueue.js';
import { FinalCut } from './components/FinalCut.js';
import { Publishing } from './components/Publishing.js';
import { Analytics } from './components/Analytics.js';
import { Continuity } from './components/Continuity.js';
import styles from './App.module.css';

type Page = 'episodes' | 'dashboard' | 'promptlab' | 'quality' | 'assets' | 'queue' | 'finalcut' | 'publishing' | 'analytics' | 'continuity';

const PAGES: { id: Page; label: string; icon: string }[] = [
  { id: 'episodes',   label: 'Épisodes',    icon: '🎬' },
  { id: 'dashboard',  label: 'Dashboard',   icon: '📊' },
  { id: 'promptlab',  label: 'Prompt Lab',  icon: '✍️'  },
  { id: 'quality',    label: 'Qualité',     icon: '🔍' },
  { id: 'assets',     label: 'Assets',      icon: '📦' },
  { id: 'queue',      label: 'Queue',       icon: '⚙️'  },
  { id: 'finalcut',   label: 'Final Cut',   icon: '🎞️'  },
  { id: 'publishing', label: 'Publication', icon: '🚀' },
  { id: 'analytics',  label: 'Analytics',   icon: '📈' },
  { id: 'continuity', label: 'Continuité',  icon: '🧠' },
];

export default function App() {
  const [series, setSeries] = useState<Series | null>(null);
  const [selectedEpId, setSelectedEpId] = useState<number | null>(null);
  const [activePage, setActivePage] = useState<Page>('episodes');
  const [error, setError] = useState<string | null>(null);

  const handleLoad = useCallback((data: Series) => {
    setSeries(data);
    setSelectedEpId(null);
    setActivePage('episodes');
    setError(null);
  }, []);

  const handleError = useCallback((msg: string) => {
    setError(msg);
  }, []);

  const selectedEp = series?.episodes.find(e => e.id === selectedEpId) ?? null;
  const showSidebar = activePage === 'episodes';

  if (!series) {
    return <LoadView onLoad={handleLoad} onError={handleError} error={error} />;
  }

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.title}>{series.title}</h1>
          <p className={styles.subtitle}>
            {series.season} · {series.episodes.length} ép. ·{' '}
            {series.episodes.reduce((a, e) => a + e.scenes.length, 0)} scènes ·{' '}
            {series.episodes.length * 30}s
          </p>
        </div>

        <nav className={styles.tabs}>
          {PAGES.map(p => (
            <button
              key={p.id}
              className={`${styles.tab} ${activePage === p.id ? styles.activeTab : ''}`}
              onClick={() => setActivePage(p.id)}
            >
              <span className={styles.tabIcon}>{p.icon}</span>
              <span className={styles.tabLabel}>{p.label}</span>
            </button>
          ))}
        </nav>

        <button className={styles.resetBtn} onClick={() => setSeries(null)}>
          ↩ Changer
        </button>
      </header>

      <div className={`${styles.body} ${!showSidebar ? styles.noSidebar : ''}`}>
        {showSidebar && (
          <aside className={styles.sidebar}>
            <EpisodeList
              episodes={series.episodes}
              selectedId={selectedEpId}
              onSelect={setSelectedEpId}
            />
          </aside>
        )}

        <main className={styles.main}>
          {activePage === 'episodes' && (
            selectedEp ? (
              <EpisodeDetail episode={selectedEp} />
            ) : (
              <div className={styles.welcome}>
                <div className={styles.welcomeIcon}>🎬</div>
                <h2>Sélectionnez un épisode</h2>
                <p>Choisissez un épisode dans le panneau gauche.</p>
              </div>
            )
          )}

          {activePage === 'dashboard' && <Dashboard series={series} />}
          {activePage === 'promptlab' && <PromptLab series={series} />}
          {activePage === 'quality' && <QualityReport series={series} />}
          {activePage === 'assets' && <AssetsView />}
          {activePage === 'queue' && <RenderQueue />}
          {activePage === 'finalcut'   && <FinalCut series={series} />}
          {activePage === 'publishing' && <Publishing series={series} />}
          {activePage === 'analytics'  && <Analytics series={series} />}
          {activePage === 'continuity' && <Continuity series={series} />}
        </main>
      </div>
    </div>
  );
}
