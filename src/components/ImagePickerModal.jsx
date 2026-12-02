import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

const ALLOWED_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);
const MAX_BYTES = 10 * 1024 * 1024;

function buildContentUrl(site, item) {
  if (site?.pages_url && item?.github_path) {
    const base = site.pages_url.replace(/\/+$/, '');
    const path = item.github_path.replace(/^\/+/, '');
    return `${base}/${path}`;
  }
  return item.public_url;
}

export default function ImagePickerModal({ site, onSelect, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.listMedia(site?.id || '');
      setItems(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [site?.id]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Formato no permitido. Usa PNG, JPG, WEBP, GIF o SVG.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('La imagen supera el límite de 10 MB.');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const hasRepo = Boolean(site?.github_owner && site?.github_repo);
      const uploaded = await api.uploadMedia(file, {
        siteId: site?.id || '',
        syncToGithub: hasRepo,
        githubFolder: 'img',
      });
      onSelect({ url: buildContentUrl(site, uploaded), previewUrl: uploaded.public_url });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-picker-title"
    >
      <div
        className="modal-box"
        style={{ maxWidth: 740 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 id="image-picker-title" style={{ fontSize: 18, fontWeight: 700 }}>
            Elegir o subir imagen
          </h2>
          <button type="button" className="btn-pill-outline" onClick={onClose}>
            Cerrar
          </button>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }} role="alert">
            <span>{error}</span>
          </div>
        )}

        <div style={{ marginBottom: 18, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <label className="btn-pill" style={{ cursor: 'pointer' }}>
            {uploading ? 'Subiendo...' : 'Subir nueva imagen'}
            <input type="file" accept="image/*" hidden onChange={handleUpload} disabled={uploading} />
          </label>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Máximo 10 MB (PNG, JPG, WEBP, GIF, SVG).
          </span>
        </div>

        {loading ? (
          <div className="empty-state">Cargando galería...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">No hay imágenes subidas para este sitio todavía.</div>
        ) : (
          <div className="media-grid">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className="media-card"
                style={{ textAlign: 'left', cursor: 'pointer' }}
                onClick={() => {
                  onSelect({ url: buildContentUrl(site, item), previewUrl: item.public_url });
                  onClose();
                }}
              >
                <img src={item.public_url} alt={item.filename} className="media-thumb" />
                <div className="media-card-body">
                  <div style={{ fontSize: 12.5, fontWeight: 600, wordBreak: 'break-word' }}>
                    {item.filename}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
