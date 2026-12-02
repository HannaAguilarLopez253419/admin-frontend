import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

export default function MediaPage() {
  const [sites, setSites] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const selectedSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId) || null,
    [sites, selectedSiteId]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const sitesData = await api.listSites();
      setSites(sitesData);
      const targetSite = selectedSiteId || sitesData[0]?.id || '';
      if (!selectedSiteId && targetSite) {
        setSelectedSiteId(targetSite);
      }
      const mediaData = await api.listMedia(targetSite);
      setMedia(mediaData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedSiteId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!confirmDelete) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmDelete(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDelete]);

  const handleFile = async (file) => {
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
      const hasRepo = Boolean(selectedSite?.github_owner && selectedSite?.github_repo);
      await api.uploadMedia(file, {
        siteId: selectedSiteId,
        syncToGithub: hasRepo,
        githubFolder: 'img',
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.public_url);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      setError('No se pudo copiar al portapapeles.');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await api.deleteMedia(confirmDelete.id);
      setConfirmDelete(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
      setConfirmDelete(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div className="filters-bar" style={{ marginBottom: 0 }}>
            <label htmlFor="media-site-select" style={{ fontSize: 13, fontWeight: 600 }}>
              Sitio:
            </label>
            <select
              id="media-site-select"
              value={selectedSiteId}
              onChange={(e) => setSelectedSiteId(e.target.value)}
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {selectedSite?.github_owner && selectedSite?.github_repo
              ? `Sincroniza a ${selectedSite.github_owner}/${selectedSite.github_repo}/img`
              : 'Almacenamiento en API'}
          </span>
        </div>

        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>
            {uploading ? 'Subiendo imagen...' : 'Arrastra una imagen aquí o selecciónala'}
          </p>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 14 }}>
            PNG, JPG, WEBP, GIF o SVG · Máximo 10 MB
          </p>
          <label className="btn-pill" style={{ cursor: 'pointer' }}>
            Elegir imagen
            <input
              type="file"
              accept="image/*"
              hidden
              disabled={uploading}
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state">Cargando imágenes...</div>
        ) : media.length === 0 ? (
          <div className="empty-state">Aún no hay imágenes subidas para este sitio.</div>
        ) : (
          <div className="media-grid">
            {media.map((item) => (
              <article key={item.id} className="media-card">
                <img src={item.public_url} alt={item.filename} className="media-thumb" />
                <div className="media-card-body">
                  <div style={{ fontSize: 13, fontWeight: 600, wordBreak: 'break-word' }}>
                    {item.filename}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {(item.size_bytes / 1024).toFixed(1)} KB
                    {item.github_path ? ` · ${item.github_path}` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn-pill-outline"
                      style={{ flex: 1, justifyContent: 'center', padding: '6px 10px', fontSize: 12 }}
                      onClick={() => handleCopy(item)}
                    >
                      {copiedId === item.id ? 'Copiada' : 'Copiar URL'}
                    </button>
                    <button
                      type="button"
                      className="btn-pill-danger"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      onClick={() => setConfirmDelete(item)}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {confirmDelete && (
        <div
          className="modal-backdrop"
          onClick={() => setConfirmDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-media-title"
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 id="delete-media-title" style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
              Eliminar imagen
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20 }}>
              ¿Segura que deseas eliminar <strong>{confirmDelete.filename}</strong>?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-pill-outline" onClick={() => setConfirmDelete(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn-pill"
                style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}
                onClick={handleDelete}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
