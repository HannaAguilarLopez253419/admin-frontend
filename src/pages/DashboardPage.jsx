import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { IconAlert, IconExternal, IconPlus } from '../components/Icons';
import NewPostModal from '../components/NewPostModal';

const STATUS_LABELS = {
  PUBLISHED: { label: 'Publicado', cls: 'chip-published' },
  DRAFT: { label: 'Borrador', cls: 'chip-draft' },
  ARCHIVED: { label: 'Archivado', cls: 'chip-archived' },
};

export default function DashboardPage() {
  const [sites, setSites] = useState([]);
  const [publications, setPublications] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingSiteId, setUpdatingSiteId] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sitesData, pubsData] = await Promise.all([
        api.listSites(),
        api.listPublications(),
      ]);
      setSites(sitesData);
      setPublications(pubsData);

      const summaryEntries = await Promise.all(
        sitesData.map(async (s) => {
          try {
            const sum = await api.getSiteMetricsSummary(s.id);
            return [s.id, sum];
          } catch {
            return [s.id, null];
          }
        })
      );
      setSummaries(Object.fromEntries(summaryEntries));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUseQuarto = async (siteId) => {
    setUpdatingSiteId(siteId);
    setError('');
    try {
      await api.updateSite(siteId, { engine_hint: 'quarto' });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingSiteId('');
    }
  };

  const publishedCount = useMemo(
    () => publications.filter((p) => p.status === 'PUBLISHED').length,
    [publications]
  );
  const draftCount = useMemo(
    () => publications.filter((p) => p.status === 'DRAFT').length,
    [publications]
  );
  const totalViews = useMemo(
    () => Object.values(summaries).reduce((acc, s) => acc + (s?.total_views || 0), 0),
    [summaries]
  );
  const totalUnique = useMemo(
    () => Object.values(summaries).reduce((acc, s) => acc + (s?.total_unique_visitors || 0), 0),
    [summaries]
  );

  const siteNameById = useMemo(
    () => Object.fromEntries(sites.map((s) => [s.id, s.name])),
    [sites]
  );

  if (loading) {
    return <div className="card empty-state">Cargando resumen...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn-pill-outline" onClick={loadData}>
            Reintentar
          </button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          className="btn-pill"
          onClick={() => setShowNewModal(true)}
          disabled={sites.length === 0}
        >
          <IconPlus /> Nueva entrada
        </button>
      </div>

      {/* 4 KPI Cards */}
      <section className="kpi-grid" aria-label="Resumen de métricas">
        <div className="card">
          <div className="kpi-label">Publicadas</div>
          <div className="kpi-value">{publishedCount}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Borradores</div>
          <div className="kpi-value">{draftCount}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Visitas</div>
          <div className="kpi-value">{totalViews}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Visitantes únicos</div>
          <div className="kpi-value">{totalUnique}</div>
        </div>
      </section>

      <div className="dashboard-split">
        {/* Entradas recientes (6) */}
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Entradas recientes</h2>
            <Link to="/entradas" className="btn-pill-outline" style={{ padding: '6px 12px', fontSize: 12 }}>
              Ver todas
            </Link>
          </div>

          {publications.length === 0 ? (
            <div className="empty-state">Aún no has creado entradas.</div>
          ) : (
            <div className="table-wrap">
              <table className="fin-table">
                <thead>
                  <tr>
                    <th>Título</th>
                    <th>Sitio</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {publications.slice(0, 6).map((pub) => {
                    const st = STATUS_LABELS[pub.status] || STATUS_LABELS.DRAFT;
                    return (
                      <tr key={pub.id}>
                        <td style={{ fontWeight: 600 }}>
                          <Link to={`/entradas/${pub.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                            {pub.title}
                          </Link>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{siteNameById[pub.site_id] || '—'}</td>
                        <td>
                          <span className={`chip ${st.cls}`}>{st.label}</span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                          {(pub.published_at || pub.updated_at || pub.created_at || '').slice(0, 10)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Tus sitios */}
        <section className="card">
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>Tus sitios</h2>

          {sites.length === 0 ? (
            <div className="empty-state">No hay sitios registrados en la API.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {sites.map((site) => {
                const pubCount = summaries[site.id]?.published_publications ??
                  publications.filter((p) => p.site_id === site.id && p.status === 'PUBLISHED').length;
                const needsQuarto = site.site_type === 'DEV_BLOG' && site.engine_hint !== 'quarto';
                const missingRepo = !site.github_owner || !site.github_repo;

                return (
                  <div
                    key={site.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 16,
                      padding: 14,
                      background: 'var(--surface-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 15 }}>{site.name}</div>
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {site.site_type === 'LANDING_PAGE' ? 'Landing' : 'Blog'} · {pubCount} publicadas
                        </div>
                      </div>
                      <span className="chip chip-purple">{site.engine_hint}</span>
                    </div>

                    {site.pages_url ? (
                      <a
                        href={site.pages_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-pill-outline"
                        style={{ width: 'fit-content', padding: '6px 12px', fontSize: 12 }}
                      >
                        Abrir sitio <IconExternal size={13} />
                      </a>
                    ) : (
                      <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        Sin URL de GitHub Pages configurada
                      </span>
                    )}

                    {needsQuarto && (
                      <div className="alert alert-warning" style={{ padding: '10px 12px', fontSize: 12.5 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <IconAlert size={15} /> Los motores astro/hugo muestran el texto como código.
                        </span>
                        <button
                          type="button"
                          className="btn-pill"
                          style={{ padding: '5px 12px', fontSize: 12 }}
                          disabled={updatingSiteId === site.id}
                          onClick={() => handleUseQuarto(site.id)}
                        >
                          {updatingSiteId === site.id ? 'Aplicando...' : 'Usar quarto'}
                        </button>
                      </div>
                    )}

                    {missingRepo && (
                      <div className="alert alert-error" style={{ padding: '10px 12px', fontSize: 12.5 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <IconAlert size={15} /> Falta github_owner / github_repo: no se podrá publicar.
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {showNewModal && (
        <NewPostModal
          sites={sites}
          onClose={() => setShowNewModal(false)}
          onCreated={loadData}
        />
      )}
    </div>
  );
}
