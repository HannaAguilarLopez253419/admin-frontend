import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { IconPlus } from '../components/Icons';
import NewPostModal from '../components/NewPostModal';
import { QUARTO_THEMES, TEMPLATES } from '../constants/templates';

const THEME_META = {
  cosmo: { label: 'Cosmo', desc: 'Limpio y moderno', color: '#3b82f6' },
  flatly: { label: 'Flatly', desc: 'Plano y técnico', color: '#18bc9c' },
  darkly: { label: 'Darkly', desc: 'Oscuro elegante', color: '#375a7f' },
  journal: { label: 'Journal', desc: 'Editorial clásico', color: '#eb6864' },
  litera: { label: 'Litera', desc: 'Lectura minimalista', color: '#4582ec' },
  solar: { label: 'Solar', desc: 'Cálido y contrastado', color: '#b58900' },
};

export default function TemplatesPage() {
  const [sites, setSites] = useState([]);
  const [selectedTheme, setSelectedTheme] = useState(() => {
    try {
      return localStorage.getItem('cms_default_theme') || 'cosmo';
    } catch {
      return 'cosmo';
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Selector de diseño / tema Quarto predeterminado */}
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>
              Diseño predeterminado para nuevas entradas
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Elige el tema Quarto que se aplicará automáticamente al crear nuevos artículos en tu blog.
            </p>
          </div>
          <span className="chip chip-purple">Activo: {THEME_META[selectedTheme]?.label || selectedTheme}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {QUARTO_THEMES.map((key) => {
            const meta = THEME_META[key] || { label: key, desc: '', color: '#7c6cf6' };
            const active = selectedTheme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectTheme(key)}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  borderRadius: 14,
                  border: active ? '2px solid var(--primary)' : '1px solid var(--border)',
                  background: active ? 'var(--primary-soft)' : 'var(--surface-subtle)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: meta.color,
                      display: 'inline-block',
                    }}
                  />
                  <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{meta.label}</strong>
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{meta.desc}</span>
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
                Índice automático: <strong>{tpl.toc ? 'Sí' : 'No'}</strong> · Tema sugerido: <strong>{tpl.theme}</strong>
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
