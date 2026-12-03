import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';

const CHART_COLORS = ['#3b82f6', '#7c6cf6', '#10b981', '#f97316', '#ec4899', '#06b6d4'];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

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

      const results = {};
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
      setSnapshotsByPub((prev) => (forceRefresh ? { ...prev, ...results } : results));
      if (forceRefresh && uniqueErrors.size > 0) {
        setError(Array.from(uniqueErrors).join(' · '));
      } else if (forceRefresh) {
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
        const preferred = list.find((s) => s.site_type === 'DEV_BLOG') || list[0];
        if (preferred) {
          setSelectedSiteId(preferred.id);
          loadSiteStats(preferred.id, false);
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
    return publications.map((p, idx) => {
      const snap = snapshotsByPub[p.id];
      const dwellSec = snap?.avg_dwell_time_sec ?? 0;
      const bouncePct = snap?.bounce_rate_bp ? Math.round(snap.bounce_rate_bp / 100) : 0;
      return {
        id: p.id,
        title: p.title,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        views: snap?.views_total ?? 0,
        unique: snap?.unique_visitors ?? 0,
        dwellSec,
        retentionMin: Number((dwellSec / 60).toFixed(1)),
        bouncePct,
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

  const avgRetentionMin = useMemo(() => {
    const withDwell = chartRows.filter((r) => r.dwellSec > 0);
    if (withDwell.length === 0) return 0;
    const sum = withDwell.reduce((acc, r) => acc + r.retentionMin, 0);
    return Number((sum / withDwell.length).toFixed(1));
  }, [chartRows]);

  const maxRetention = useMemo(
    () => Math.max(1, ...chartRows.map((r) => r.retentionMin), avgRetentionMin),
    [chartRows, avgRetentionMin]
  );

  const donutSlices = useMemo(() => {
    const positive = chartRows.filter((r) => r.views > 0);
    const total = positive.reduce((acc, r) => acc + r.views, 0);
    if (total === 0) return { total: 0, slices: [] };
    let cursor = 0;
    const slices = positive.map((row) => {
      const pct = (row.views / total) * 100;
      const sweep = (row.views / total) * 359.99;
      const startAngle = cursor;
      const endAngle = cursor + sweep;
      cursor = endAngle;
      return {
        ...row,
        pct: Math.round(pct),
        startAngle,
        endAngle,
      };
    });
    return { total, slices };
  }, [chartRows]);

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
              <div className="kpi-label">Número de visitas</div>
              <div className="kpi-value">{summary?.total_views ?? 0}</div>
            </div>
            <div className="card">
              <div className="kpi-label">Visitantes únicos</div>
              <div className="kpi-value">{summary?.total_unique_visitors ?? 0}</div>
            </div>
            <div className="card">
              <div className="kpi-label">Retención promedio</div>
              <div className="kpi-value">{avgRetentionMin} min</div>
            </div>
            <div className="card">
              <div className="kpi-label">Publicadas</div>
              <div className="kpi-value">
                {summary?.published_publications ?? 0}
                <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-muted)' }}>
                  {' '}
                  / {summary?.total_publications ?? 0}
                </span>
              </div>
            </div>
          </section>

          {!hasSnapshots ? (
            <section className="card">
              <div className="empty-state">
                Aún no hay visitas registradas. Las gráficas aparecen cuando los artículos publicados reciben visitas y pulsas &quot;Actualizar métricas&quot;.
              </div>
            </section>
          ) : (
            <>
              {/* Histograma de retención + Proporción de visitas */}
              <section className="stats-charts-grid">
                {/* Histograma vertical de retención */}
                <div className="card">
                  <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                    Histograma de retención (minutos por usuario)
                  </h2>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 14 }}>
                    Tiempo promedio de lectura por entrada y línea de promedio general ({avgRetentionMin} min).
                  </p>

                  {chartRows.length === 0 ? (
                    <div className="empty-state">Sin entradas en este sitio.</div>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      {(() => {
                        const barW = 46;
                        const gap = 26;
                        const padLeft = 40;
                        const padTop = 22;
                        const chartH = 150;
                        const width = Math.max(360, padLeft + chartRows.length * (barW + gap) + 20);
                        const avgY = padTop + chartH - (avgRetentionMin / maxRetention) * chartH;

                        return (
                          <svg
                            role="img"
                            aria-label="Histograma de retención en minutos por entrada"
                            viewBox={`0 0 ${width} 225`}
                            style={{ width: '100%', minWidth: 320, height: 'auto' }}
                          >
                            {/* Líneas guía horizontales */}
                            {[0, 0.5, 1].map((ratio) => {
                              const y = padTop + chartH - ratio * chartH;
                              const val = (maxRetention * ratio).toFixed(1);
                              return (
                                <g key={ratio}>
                                  <line
                                    x1={padLeft}
                                    y1={y}
                                    x2={width - 12}
                                    y2={y}
                                    stroke="var(--border)"
                                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                                  />
                                  <text x="4" y={y + 4} fontSize="10.5" fill="var(--text-muted)">
                                    {val}m
                                  </text>
                                </g>
                              );
                            })}

                            {/* Línea promedio */}
                            {avgRetentionMin > 0 && (
                              <g>
                                <line
                                  x1={padLeft}
                                  y1={avgY}
                                  x2={width - 12}
                                  y2={avgY}
                                  stroke="#f97316"
                                  strokeWidth="1.5"
                                  strokeDasharray="5 4"
                                />
                              </g>
                            )}

                            {/* Barras del histograma */}
                            {chartRows.map((row, idx) => {
                              const x = padLeft + 14 + idx * (barW + gap);
                              const h = row.retentionMin > 0
                                ? Math.max(8, Math.round((row.retentionMin / maxRetention) * chartH))
                                : 4;
                              const y = padTop + chartH - h;
                              const shortTitle =
                                row.title.length > 10 ? `${row.title.slice(0, 10)}…` : row.title;

                              return (
                                <g key={row.id}>
                                  <rect
                                    x={x}
                                    y={y}
                                    width={barW}
                                    height={h}
                                    rx="8"
                                    fill={row.retentionMin > 0 ? row.color : 'var(--border)'}
                                  />
                                  <text
                                    x={x + barW / 2}
                                    y={y - 6}
                                    textAnchor="middle"
                                    fontSize="11"
                                    fontWeight="600"
                                    fill="currentColor"
                                  >
                                    {row.retentionMin}m
                                  </text>
                                  <text
                                    x={x + barW / 2}
                                    y={padTop + chartH + 18}
                                    textAnchor="middle"
                                    fontSize="11"
                                    fill="var(--text-muted)"
                                  >
                                    {shortTitle}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* Proporción de visitas por entrada */}
                <div className="card">
                  <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
                    Proporción de visitas por entrada
                  </h2>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 14 }}>
                    Distribución del tráfico entre tus publicaciones.
                  </p>

                  {donutSlices.total === 0 ? (
                    <div className="empty-state">Aún no hay visitas para calcular proporción.</div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                      <svg
                        role="img"
                        aria-label="Gráfica circular de proporción de visitas"
                        viewBox="0 0 180 180"
                        style={{ width: 160, height: 160, flexShrink: 0 }}
                      >
                        {donutSlices.slices.length === 1 ? (
                          <circle
                            cx="90"
                            cy="90"
                            r="62"
                            fill="none"
                            stroke={donutSlices.slices[0].color}
                            strokeWidth="28"
                          />
                        ) : (
                          donutSlices.slices.map((s) => (
                            <path
                              key={s.id}
                              d={describeArc(90, 90, 62, s.startAngle, s.endAngle)}
                              fill="none"
                              stroke={s.color}
                              strokeWidth="28"
                            />
                          ))
                        )}
                        <text x="90" y="86" textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor">
                          {donutSlices.total}
                        </text>
                        <text x="90" y="104" textAnchor="middle" fontSize="11" fill="var(--text-muted)">
                          visitas
                        </text>
                      </svg>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 160 }}>
                        {donutSlices.slices.map((s) => (
                          <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 13 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                              <span style={{ width: 10, height: 10, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {s.title}
                              </span>
                            </div>
                            <strong style={{ flexShrink: 0 }}>
                              {s.views} ({s.pct}%)
                            </strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Vistas totales vs detalle */}
              <section className="card">
                <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
                  Vistas por entrada
                </h2>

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
                              fill={row.color}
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
                        <th>Retención</th>
                        <th>Rebote</th>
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
                          <td>{row.retentionMin} min</td>
                          <td>{row.bouncePct}%</td>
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
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
