import { useRef } from 'react';
import type { Series } from '../../parser/types.js';
import styles from './LoadView.module.css';

interface Props {
  onLoad: (series: Series) => void;
  onError: (msg: string) => void;
  error: string | null;
}

export function LoadView({ onLoad, onError, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result as string) as Series;
        if (!json.episodes || !Array.isArray(json.episodes)) {
          onError('Format JSON invalide. Assurez-vous de charger un fichier series.json ou episode-XX.json généré par le pipeline.');
          return;
        }
        onLoad(json);
      } catch {
        onError('Impossible de lire le fichier JSON. Vérifiez le format.');
      }
    };
    reader.readAsText(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.icon}>🎬</div>
        <h1 className={styles.title}>SAPHIR VS PIOUPIOU</h1>
        <p className={styles.sub}>Pipeline de production IA — Mini-série</p>
      </div>

      <div
        className={styles.dropzone}
        onDrop={handleDrop}
        onDragOver={e => e.preventDefault()}
        onClick={() => inputRef.current?.click()}
      >
        <div className={styles.dropIcon}>📂</div>
        <p className={styles.dropText}>Glissez <strong>series.json</strong> ici</p>
        <p className={styles.dropSub}>ou cliquez pour sélectionner le fichier</p>
        <p className={styles.dropHint}>
          Générez d'abord les fichiers avec : <code>npm run export</code>
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".json"
          onChange={handleChange}
          style={{ display: 'none' }}
        />
      </div>

      {error && <div className={styles.error}>⚠️ {error}</div>}

      <div className={styles.instructions}>
        <h2>Démarrage rapide</h2>
        <ol>
          <li>Installez les dépendances : <code>npm install</code></li>
          <li>Copiez le fichier Markdown source dans <code>data/input/</code></li>
          <li>Lancez le parsing : <code>npm run parse</code></li>
          <li>Exportez les fichiers : <code>npm run export</code></li>
          <li>Chargez <code>data/output/series.json</code> dans cette interface</li>
        </ol>
      </div>
    </div>
  );
}
