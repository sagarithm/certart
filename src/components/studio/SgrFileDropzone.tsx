'use client';

import { useState } from 'react';

interface SgrDropFileMeta {
  name: string;
  ext: string;
  sub: string;
  previewUrl?: string | null;
  previewAlt?: string;
  thumbReady?: boolean;
}

interface SgrFileDropzoneProps {
  id?: string;
  inputId?: string;
  compact?: boolean;
  loading?: boolean;
  error?: boolean;
  idleTitle: string;
  hoverLabel?: string;
  idleSub: string;
  accept: string;
  inputAriaLabel: string;
  clearAriaLabel: string;
  fileMeta: SgrDropFileMeta | null;
  onFileSelect: (file: File) => void;
  onClear: () => void;
}

export function SgrFileDropzone({
  id,
  inputId,
  compact = true,
  loading = false,
  error = false,
  idleTitle,
  hoverLabel = 'Drop to upload',
  idleSub,
  accept,
  inputAriaLabel,
  clearAriaLabel,
  fileMeta,
  onFileSelect,
  onClear,
}: SgrFileDropzoneProps) {
  const [dragOver, setDragOver] = useState(false);

  return (
    <div
      id={id}
      className={[
        'sgr-drop',
        compact ? 'compact' : '',
        dragOver ? 'drag' : '',
        fileMeta ? 'has-file' : '',
        loading ? 'loading' : '',
        error ? 'error' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onDragEnter={() => setDragOver(true)}
      onDragOver={() => setDragOver(true)}
      onDragLeave={() => setDragOver(false)}
      onDrop={() => setDragOver(false)}
    >
      <input
        id={inputId}
        type="file"
        accept={accept}
        aria-label={inputAriaLabel}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelect(file);
          e.target.value = '';
        }}
      />
      <div className="sgr-drop-idle" aria-hidden="true">
        <span className="sgr-drop-icon">
          <i className="sgr-i sgr-i-upload" />
        </span>
        <strong className="sgr-roll">
          <span data-label={hoverLabel}>{idleTitle}</span>
        </strong>
        <span className="sgr-drop-sub">{idleSub}</span>
      </div>
      {fileMeta && (
        <div className="sgr-drop-file" aria-live="polite">
          <div className="sgr-thumb">
            {fileMeta.previewUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileMeta.previewUrl}
                alt={fileMeta.previewAlt ?? ''}
                className={fileMeta.thumbReady === false ? undefined : 'ready'}
              />
            ) : null}
            <span className="sgr-badge">{fileMeta.ext}</span>
          </div>
          <div className="sgr-file-meta">
            <strong>{fileMeta.name}</strong>
            <span className="sgr-file-sub">{fileMeta.sub}</span>
            {loading && (
              <span className="sgr-bar">
                <i />
              </span>
            )}
          </div>
          <button
            type="button"
            className="sgr-remove"
            aria-label={clearAriaLabel}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClear();
            }}
          >
            <i className="sgr-i sgr-i-close" />
          </button>
        </div>
      )}
    </div>
  );
}
