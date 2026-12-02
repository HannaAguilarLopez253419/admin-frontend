import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

export default function StatsPage() {
  const [sites, setSites] = useState([]);
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [summary, setSummary] = useState(null);
  const [publications, setPublications] = useState([]);
  const [snapshotsByPub, setSnapshotsByPub] = useState({});

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadSiteStats = useCallback(async (siteId, forceRefresh = false) => {
    if (!siteId) return;
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [sumData, pubsData] = await Promise.all([
        api.getSiteMetricsSummary(siteId),
        api.listPublications({ siteId }),
      ]);
      setSummary(sumData);
      setPublications(pubsData);

      const results = { ...snapshotsByPub };
      const uniqueErrors = new Set();
      const targetPubs = forceRefresh
        ? pubsData.filter((p) => p.status === 'PUBLISHED')
        : pubsData;

      for (const pub of targetPubs) {
        try {
          const list = await api.getPublicationMetrics(pub.id, forceRefresh);
          results[pub.id] = Array.isArray(list) && list.length > 0 ? list[0] : null;
        } catch (err) {
          if (!forceRefresh) {
            results[pub.id] = null;
          }
          if (err?.message) uniqueErrors.add(err.message);
        }
      }
      setSnapshotsByPub(results);
      if (forceRefresh && uniqueErrors.size > 0) {
        setError(Array.from(uniqueErrors).join(' · '));
      } else if (forceRefresh) {
        // Reconsultar summary tras actualizar snapshots en BD
        const updatedSummary = await api.getSiteMetricsSummary(siteId);
        setSummary(updatedSummary);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .listSites()
      .then((list) => {
        if (!active) return;
        setSites(list);
        if (list.length > 0) {
          setSelectedSiteId(list[0].id);
          loadSiteStats(list[0].id, false);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [loadSiteStats]);

  const handleSiteChange = (siteId) => {
    setSelectedSiteId(siteId);
    loadSiteStats(siteId, false);
  };

  const chartRows = useMemo(() => {
    return publications.map((p) => {
      const snap = snapshotsByPub[p.id];
      return {
        id: p.id,
        title: p.title,
        views: snap?.views_total ?? 0,
        unique: snap?.unique_visitors ?? 0,
        stage: snap?.post_lifecycle_stage || '—',
        capturedAt: snap?.captured_at || null,
      };
    });
  }, [publications, snapshotsByPub]);

  const hasSnapshots = useMemo(
    () => Object.values(snapshotsByPub).some((s) => s !== null),
    [snapshotsByPub]
  );

  const maxViews = useMemo(
    () => Math.max(1, ...chartRows.map((r) => r.views)),
    [chartRows]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <label htmlFor="stats-site-select" style={{ fontSize: 13, fontWeight: 600 }}>
            Sitio:
          </label>
          <select
            id="stats-site-select"
            value={selectedSiteId}
            onChange={(e) => handleSiteChange(e.target.value)}
            disabled={sites.length === 0}
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          className="btn-pill"
          disabled={!selectedSiteId || refreshing || loading}
          onClick={() => loadSiteStats(selectedSiteId, true)}
        >
          {refreshing ? 'Actualizando métricas...' : 'Actualizar métricas'}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card empty-state">Cargando estadísticas...</div>
      ) : sites.length === 0 ? (
        <div className="card empty-state">No hay sitios registrados en la API.</div>
      ) : (
        <>
          <section className="kpi-grid" aria-label="Resumen del sitio">
            <div className="card">
              <div className="kpi-label">Entradas totales</div>
              <div className="kpi-value">{summary?.total_publications ?? 0}</div>
            </div>
            <div className="card">
              <div className="kpi-label">Publicadas</div>
              <div className="kpi-value">{summary?.published_publications ?? 0}</div>
            </div>
            <div className="card">
              <div className="kpi-label">Vistas totales</div>
              <div className="kpi-value">{summary?.total_views ?? 0}</div>
            </div>
            <div className="card">
              <div className="kpi-label">Visitantes únicos</div>
              <div className="kpi-value">{summary?.total_unique_visitors ?? 0}</div>
            </div>
          </section>

          <section className="card">
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
              Vistas por entrada
            </h2>

            {!hasSnapshots ? (
              <div className="empty-state">
                Aún no hay visitas registradas. Las métricas aparecen cuando el sitio publicado tiene el beacon instalado y ha recibido visitas, o al pulsar &quot;Actualizar métricas&quot;.
              </div>
            ) : (
              <>
                {/* Gráfica de barras SVG puro */}
                <div style={{ overflowX: 'auto', marginBottom: 20 }}>
                  <svg
                    role="img"
                    aria-label="Gráfica de barras de vistas por entrada"
                    viewBox={`0 0 680 ${Math.max(120, chartRows.length * 42 + 20)}`}
                    style={{ width: '100%', minWidth: 420, height: 'auto' }}
                  >
                    {chartRows.map((row, idx) => {
                      const y = 14 + idx * 42;
                      const barWidth = Math.round((row.views / maxViews) * 380);
                      const label =
                        row.title.length > 26 ? `${row.title.slice(0, 26)}…` : row.title;
                      return (
                        <g key={row.id}>
                          <text
                            x="0"
                            y={y + 18}
                            fontSize="12.5"
                            fill="currentColor"
                            style={{ fontWeight: 500 }}
                          >
                            {label}
                          </text>
                          <rect
                            x="210"
                            y={y + 4}
                            width="380"
                            height="20"
                            rx="10"
                            fill="var(--surface-subtle)"
                            stroke="var(--border)"
                          />
                          {barWidth > 0 && (
                            <rect
                              x="210"
                              y={y + 4}
                              width={Math.max(8, barWidth)}
                              height="20"
                              rx="10"
                              fill="var(--primary)"
                            />
                          )}
                          <text
                            x="604"
                            y={y + 19}
                            fontSize="12.5"
                            fill="currentColor"
                            style={{ fontWeight: 600 }}
                          >
                            {row.views}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Tabla de últimos snapshots */}
                <div className="table-wrap">
                  <table className="fin-table">
                    <thead>
                      <tr>
                        <th>Entrada</th>
                        <th>Vistas</th>
                        <th>Visitantes únicos</th>
                        <th>Ciclo</th>
                        <th>Última captura</th>
                      </tr>
                    </thead>
                    <tbody>
                      {chartRows.map((row) => (
                        <tr key={row.id}>
                          <td style={{ fontWeight: 600 }}>{row.title}</td>
                          <td>{row.views}</td>
                          <td>{row.unique}</td>
                          <td>
                            <span className="chip chip-purple">{row.stage}</span>
                          </td>
                          <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                            {row.capturedAt ? row.capturedAt.slice(0, 16).replace('T', ' ') : 'Sin captura'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
