import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { IconExternal, IconPlus } from '../components/Icons';
import NewPostModal from '../components/NewPostModal';

const STATUS_LABELS = {
  PUBLISHED: { label: 'Publicado', cls: 'chip-published' },
  DRAFT: { label: 'Borrador', cls: 'chip-draft' },
  ARCHIVED: { label: 'Archivado', cls: 'chip-archived' },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [sites, setSites] = useState([]);
  const [landingSite, setLandingSite] = useState(null);
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const sitesData = await api.listSites();
      setSites(sitesData);
      const found = sitesData.find((s) => s.site_type === 'LANDING_PAGE') || null;
      setLandingSite(found);
      if (found) {
        const pubs = await api.listPublications({ siteId: found.id });
        setPublications(pubs);
      } else {
        setPublications([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePublish = async (pub) => {
    setBusyId(pub.id);
    setError('');
    setNotice(null);
    try {
      await api.publishPublication(pub.id);
      setNotice({
        text: `Contenido "${pub.title}" publicado en data/cms-content.json de tu landing.`,
        url: landingSite?.pages_url || null,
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
      setNotice({ text: `"${pub.title}" se pasó a borrador.` });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (pub) => {
    if (!window.confirm(`¿Eliminar "${pub.title}" de tu landing?`)) return;
    setBusyId(pub.id);
    setError('');
    setNotice(null);
    try {
      await api.deletePublication(pub.id);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  if (loading) {
    return <div className="card empty-state">Cargando información de tu landing...</div>;
  }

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
            <a
              href={notice.url}
              target="_blank"
              rel="noreferrer"
              className="btn-pill-outline"
              style={{ padding: '5px 12px', fontSize: 12 }}
            >
              Abrir Landing <IconExternal size={13} />
            </a>
          )}
        </div>
      )}

      {!landingSite ? (
        <div className="card empty-state">
          No hay ningún sitio configurado con tipo <code>LANDING_PAGE</code>.
        </div>
      ) : (
        <>
          <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{landingSite.name}</h2>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Repositorio: <strong>{landingSite.github_owner}/{landingSite.github_repo}</strong> · Actualiza{' '}
                <code>data/cms-content.json</code> sin mezclar esto con tu blog.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {landingSite.pages_url && (
                <a
                  href={landingSite.pages_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-pill-outline"
                >
                  Ver Landing <IconExternal size={14} />
                </a>
              )}
              <button
                type="button"
                className="btn-pill"
                onClick={() => setShowNewModal(true)}
              >
                <IconPlus /> Agregar sección
              </button>
            </div>
          </section>

          <section className="card">
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
              Secciones y contenido de tu Landing
            </h3>

            {publications.length === 0 ? (
              <div className="empty-state">
                Aún no hay secciones registradas para tu landing. Pulsa &quot;Agregar sección&quot; para crear una.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="fin-table">
                  <thead>
                    <tr>
                      <th>Título</th>
                      <th>Slug</th>
                      <th>Estado</th>
                      <th>Actualización</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {publications.map((pub) => {
                      const st = STATUS_LABELS[pub.status] || STATUS_LABELS.DRAFT;
                      const isBusy = busyId === pub.id;
                      return (
                        <tr key={pub.id}>
                          <td style={{ fontWeight: 600 }}>{pub.title}</td>
                          <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>{pub.slug}</td>
                          <td>
                            <span className={`chip ${st.cls}`}>{st.label}</span>
                          </td>
                          <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                            {(pub.published_at || pub.updated_at || '').slice(0, 10)}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn-pill-outline"
                                style={{ padding: '5px 11px', fontSize: 12 }}
                                onClick={() => navigate(`/entradas/${pub.id}`)}
                              >
                                Editar
                              </button>
                              {pub.status !== 'PUBLISHED' ? (
                                <button
                                  type="button"
                                  className="btn-pill"
                                  style={{ padding: '5px 11px', fontSize: 12 }}
                                  disabled={isBusy}
                                  onClick={() => handlePublish(pub)}
                                >
                                  {isBusy ? 'Publicando...' : 'Publicar'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn-pill-outline"
                                  style={{ padding: '5px 11px', fontSize: 12 }}
                                  disabled={isBusy}
                                  onClick={() => handleUnpublish(pub)}
                                >
                                  Despublicar
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn-pill-danger"
                                style={{ padding: '5px 11px', fontSize: 12 }}
                                disabled={isBusy}
                                onClick={() => handleDelete(pub)}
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
          </section>
        </>
      )}

      {showNewModal && (
        <NewPostModal
          sites={sites}
          defaultSiteType="LANDING_PAGE"
          initialTemplateId="seccion-landing"
          onClose={() => setShowNewModal(false)}
          onCreated={() => loadData()}
        />
      )}
    </div>
  );
}
