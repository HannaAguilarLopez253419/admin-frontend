import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { IconPlus } from '../components/Icons';
import NewPostModal from '../components/NewPostModal';
import { DESIGN_STYLES, TEMPLATES } from '../constants/templates';

export default function TemplatesPage() {
  const [sites, setSites] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('cms_default_theme') || 'lavanda';
      return DESIGN_STYLES.some((d) => d.id === saved) ? saved : 'lavanda';
    } catch {
      return 'lavanda';
    }
  });
  const [modalTemplateId, setModalTemplateId] = useState('');

  useEffect(() => {
    api.listSites().then(setSites).catch(() => {});
  }, []);

  const handleSelectTheme = (themeKey) => {
    setSelectedTheme(themeKey);
    try {
      localStorage.setItem('cms_default_theme', themeKey);
    } catch {
      // Ignorar
    }
  };

  const blogTemplates = TEMPLATES.filter((t) => t.targetType !== 'LANDING_PAGE');
  const activeStyle = DESIGN_STYLES.find((d) => d.id === selectedTheme) || DESIGN_STYLES[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Selector de estilo visual real para los artículos publicados */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>
              Estilo visual para nuevas entradas
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Cambia los colores y el aspecto real del artículo cuando se publica en tu blog.
            </p>
          </div>
          <span className="chip chip-purple">Activo: {activeStyle.label}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
          {DESIGN_STYLES.map((style) => {
            const active = selectedTheme === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => handleSelectTheme(style.id)}
                style={{
                  textAlign: 'left',
                  padding: '14px',
                  borderRadius: 14,
                  border: active ? `2px solid ${style.accent}` : '1px solid var(--border)',
                  background: active ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 24,
                      height: 16,
                      borderRadius: 6,
                      background: `linear-gradient(135deg, ${style.bg} 55%, ${style.accent} 55%)`,
                      border: '1px solid rgba(0,0,0,0.1)',
                      display: 'inline-block',
                    }}
                  />
                  <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{style.label}</strong>
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{style.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Plantillas de estructura */}
      <div className="templates-grid">
        {blogTemplates.map((tpl) => (
          <article key={tpl.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>{tpl.name}</h2>
                <span className="chip chip-purple">{tpl.targetLabel}</span>
              </div>

              <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>{tpl.description}</p>

              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Índice automático: <strong>{tpl.toc ? 'Sí' : 'No'}</strong>
              </div>

              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>Bloques iniciales</div>
                {tpl.blocks.length === 0 ? (
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Sin bloques iniciales</span>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {tpl.blocks.map((b, idx) => (
                      <span key={idx} className="chip chip-archived">
                        {b.block_type}
                        {b.content_payload?.text || b.content_payload?.title
                          ? `: ${b.content_payload.text || b.content_payload.title}`
                          : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <button
                type="button"
                className="btn-pill"
                style={{ width: '100%', justifyContent: 'center' }}
                disabled={sites.length === 0}
                onClick={() => setModalTemplateId(tpl.id)}
              >
                <IconPlus /> Usar esta plantilla
              </button>
            </div>
          </article>
        ))}
      </div>

      {modalTemplateId && (
        <NewPostModal
          sites={sites}
          initialTemplateId={modalTemplateId}
          onClose={() => setModalTemplateId('')}
        />
      )}
    </div>
  );
}
