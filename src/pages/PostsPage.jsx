import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { IconExternal, IconPlus } from '../components/Icons';
import NewPostModal from '../components/NewPostModal';

const STATUS_LABELS = {
  PUBLISHED: { label: 'Publicado', cls: 'chip-published' },
  DRAFT: { label: 'Borrador', cls: 'chip-draft' },
  ARCHIVED: { label: 'Archivado', cls: 'chip-archived' },
};

export default function PostsPage() {
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { text, url? }

  const [siteFilter, setSiteFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [busyId, setBusyId] = useState('');

  const [showNewModal, setShowNewModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sitesData, pubsData] = await Promise.all([
        api.listSites(),
        api.listPublications({ siteId: siteFilter, status: statusFilter }),
      ]);
      setSites(sitesData);
      setPublications(pubsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [siteFilter, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!confirmDelete) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmDelete(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDelete]);

  const siteNameById = useMemo(
    () => Object.fromEntries(sites.map((s) => [s.id, s.name])),
    [sites]
  );

  const handlePublish = async (pub) => {
    setBusyId(pub.id);
    setError('');
    setNotice(null);
    try {
      const res = await api.publishPublication(pub.id);
      setNotice({
        text: `Entrada "${pub.title}" publicada correctamente.`,
        url: res.public_url || null,
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleUnpublish = async (pub) => {
    setBusyId(pub.id);
    setError('');
    setNotice(null);
    try {
      await api.updatePublication(pub.id, { status: 'DRAFT' });
      setNotice({ text: `Entrada "${pub.title}" pasada a borrador y retirada del sitio.` });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    setError('');
    setNotice(null);
    try {
      await api.deletePublication(confirmDelete.id);
      setConfirmDelete(null);
      await loadData();
    } catch (err) {
      setError(err.message);
      setConfirmDelete(null);
    } finally {
      setBusyId('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="alert alert-success" role="status">
          <span>{notice.text}</span>
          {notice.url && (
            <a href={notice.url} target="_blank" rel="noreferrer" className="btn-pill-outline" style={{ padding: '5px 12px', fontSize: 12 }}>
              Ver en GitHub Pages <IconExternal size={13} />
            </a>
          )}
        </div>
      )}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
          <div className="filters-bar" style={{ marginBottom: 0 }}>
            <select
              aria-label="Filtrar por sitio"
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
            >
              <option value="">Todos los sitios</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Todos los estados</option>
              <option value="PUBLISHED">Publicadas</option>
              <option value="DRAFT">Borradores</option>
              <option value="ARCHIVED">Archivadas</option>
            </select>
          </div>

          <button
            type="button"
            className="btn-pill"
            onClick={() => setShowNewModal(true)}
            disabled={sites.length === 0}
          >
            <IconPlus /> Nueva entrada
          </button>
        </div>

        {loading ? (
          <div className="empty-state">Cargando entradas...</div>
        ) : publications.length === 0 ? (
          <div className="empty-state">No hay entradas que coincidan con el filtro actual.</div>
        ) : (
          <div className="table-wrap">
            <table className="fin-table">
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Sitio</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {publications.map((pub) => {
                  const st = STATUS_LABELS[pub.status] || STATUS_LABELS.DRAFT;
                  const isBusy = busyId === pub.id;
                  return (
                    <tr key={pub.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{pub.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>/{pub.slug}</div>
                      </td>
                      <td>{siteNameById[pub.site_id] || '—'}</td>
                      <td>
                        <span className={`chip ${st.cls}`}>{st.label}</span>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                        {(pub.published_at || pub.updated_at || pub.created_at || '').slice(0, 10)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn-pill-outline"
                            style={{ padding: '6px 12px', fontSize: 12 }}
                            onClick={() => navigate(`/entradas/${pub.id}`)}
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="btn-pill"
                            style={{ padding: '6px 12px', fontSize: 12 }}
                            disabled={isBusy}
                            onClick={() => handlePublish(pub)}
                          >
                            {isBusy ? 'Procesando...' : pub.status === 'PUBLISHED' ? 'Republicar' : 'Publicar'}
                          </button>

                          {pub.status === 'PUBLISHED' && (
                            <button
                              type="button"
                              className="btn-pill-outline"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                              disabled={isBusy}
                              onClick={() => handleUnpublish(pub)}
                            >
                              Despublicar
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn-pill-danger"
                            disabled={isBusy}
                            onClick={() => setConfirmDelete(pub)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showNewModal && (
        <NewPostModal
          sites={sites}
          onClose={() => setShowNewModal(false)}
          onCreated={loadData}
        />
      )}

      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)} role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title">
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 id="confirm-delete-title" style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
              Eliminar entrada
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20 }}>
              ¿Segura que deseas eliminar <strong>{confirmDelete.title}</strong>? Si estaba publicada, también se retirará de GitHub Pages.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-pill-outline" onClick={() => setConfirmDelete(null)}>
                Cancelar
              </button>
              <button type="button" className="btn-pill" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={handleDelete}>
                Eliminar definitivamente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
