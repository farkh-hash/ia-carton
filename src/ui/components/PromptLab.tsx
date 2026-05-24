import { useState, useMemo } from 'react';
import type { Series } from '../../parser/types.js';
import { PRESETS, applyPresetToImagePrompt, applyPresetToVideoPrompt } from '../../presets/index.js';
import type { Preset, ToolName } from '../../parser/types.js';
import { CopyButton } from './CopyButton.js';
import styles from './PromptLab.module.css';

interface Props {
  series: Series;
}

type PromptType = 'image' | 'video';

export function PromptLab({ series }: Props) {
  const [selectedPresetId, setSelectedPresetId] = useState<ToolName>('runway');
  const [promptType, setPromptType] = useState<PromptType>('video');
  const [filterEpId, setFilterEpId] = useState<number | 'all'>('all');
  const [editedPrompts, setEditedPrompts] = useState<Record<string, string>>({});

  const preset = PRESETS.find(p => p.id === selectedPresetId) as Preset;

  const getPromptKey = (epId: number, sceneId: number, type: PromptType) =>
    `${epId}-${sceneId}-${type}`;

  const getBasePrompt = (epId: number, sceneId: number) => {
    const ep = series.episodes.find(e => e.id === epId);
    const scene = ep?.scenes.find(s => s.id === sceneId);
    if (!scene) return '';
    return promptType === 'image' ? scene.promptImage : scene.promptVideo;
  };

  const getEditedOrBase = (epId: number, sceneId: number): string => {
    const key = getPromptKey(epId, sceneId, promptType);
    return editedPrompts[key] ?? getBasePrompt(epId, sceneId);
  };

  const getFormattedPrompt = (epId: number, sceneId: number): string => {
    const base = getEditedOrBase(epId, sceneId);
    return promptType === 'image'
      ? applyPresetToImagePrompt(base, preset)
      : applyPresetToVideoPrompt(base, preset);
  };

  const handleEdit = (epId: number, sceneId: number, value: string) => {
    const key = getPromptKey(epId, sceneId, promptType);
    setEditedPrompts(prev => ({ ...prev, [key]: value }));
  };

  const resetPrompt = (epId: number, sceneId: number) => {
    const key = getPromptKey(epId, sceneId, promptType);
    setEditedPrompts(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const isEdited = (epId: number, sceneId: number) => {
    const key = getPromptKey(epId, sceneId, promptType);
    return key in editedPrompts;
  };

  const filteredEpisodes = useMemo(
    () =>
      filterEpId === 'all'
        ? series.episodes
        : series.episodes.filter(e => e.id === filterEpId),
    [series.episodes, filterEpId]
  );

  const activePresets = PRESETS.filter(p =>
    promptType === 'image' ? p.supportsImage : p.supportsVideo
  );

  // Auto-switch preset type si incompatible
  const handlePresetChange = (id: ToolName) => {
    const p = PRESETS.find(pr => pr.id === id) as Preset;
    if (promptType === 'image' && !p.supportsImage) setPromptType('video');
    if (promptType === 'video' && !p.supportsVideo) setPromptType('image');
    setSelectedPresetId(id);
  };

  return (
    <div className={styles.lab}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>Type</span>
          {(['image', 'video'] as PromptType[]).map(t => (
            <button
              key={t}
              className={`${styles.typeBtn} ${promptType === t ? styles.active : ''}`}
              onClick={() => setPromptType(t)}
            >
              {t === 'image' ? '🖼 Image' : '🎬 Vidéo'}
            </button>
          ))}
        </div>

        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>Outil</span>
          <div className={styles.presetBtns}>
            {PRESETS.map(p => {
              const compatible = promptType === 'image' ? p.supportsImage : p.supportsVideo;
              return (
                <button
                  key={p.id}
                  className={`${styles.presetBtn} ${selectedPresetId === p.id ? styles.active : ''} ${!compatible ? styles.dim : ''}`}
                  onClick={() => handlePresetChange(p.id)}
                  title={p.notes}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>Épisode</span>
          <select
            className={styles.epSelect}
            value={filterEpId}
            onChange={e =>
              setFilterEpId(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
          >
            <option value="all">Tous</option>
            {series.episodes.map(ep => (
              <option key={ep.id} value={ep.id}>
                Ép. {ep.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Preset info */}
      <div className={styles.presetInfo}>
        <strong>{preset.name}</strong> · Format : {preset.aspectRatio} ·
        Max : {preset.maxPromptLength} car. · <span className={styles.note}>{preset.notes}</span>
      </div>

      {/* Scènes */}
      {filteredEpisodes.map(ep => (
        <div key={ep.id} className={styles.epSection}>
          <div className={styles.epTitle}>{ep.title}</div>
          {ep.scenes.map(scene => {
            const formatted = getFormattedPrompt(ep.id, scene.id);
            const edited = isEdited(ep.id, scene.id);
            const sceneLabel = scene.title.replace(/^Scène\s+\d+\s*[—-]\s*/i, '');

            return (
              <div key={scene.id} className={styles.sceneRow}>
                <div className={styles.sceneHeader}>
                  <span className={styles.sceneBadge}>{scene.id}</span>
                  <span className={styles.sceneTitle}>{sceneLabel}</span>
                  <span className={styles.sceneTime}>{scene.timeStart}s→{scene.timeEnd}s</span>
                  {edited && (
                    <button
                      className={styles.resetBtn}
                      onClick={() => resetPrompt(ep.id, scene.id)}
                    >
                      ↩ Reset
                    </button>
                  )}
                </div>

                <div className={styles.twoCol}>
                  <div>
                    <div className={styles.colLabel}>Prompt de base {edited ? '(modifié)' : ''}</div>
                    <textarea
                      className={styles.textarea}
                      value={getEditedOrBase(ep.id, scene.id)}
                      onChange={e => handleEdit(ep.id, scene.id, e.target.value)}
                      rows={4}
                    />
                  </div>
                  <div>
                    <div className={styles.colLabel}>Prompt formaté — {preset.name}</div>
                    <div className={styles.formattedPrompt}>{formatted}</div>
                    <CopyButton text={formatted} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
