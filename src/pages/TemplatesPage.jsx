import React from 'react';
import { TEMPLATES } from '../constants/templates';

export default function TemplatesPage() {
  return (
    <div className="templates-grid">
      {TEMPLATES.map((tpl) => (
        <article key={tpl.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>{tpl.name}</h2>
            <span className="chip chip-purple">{tpl.targetLabel}</span>
          </div>

          <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>{tpl.description}</p>

          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            Tema Quarto: <strong>{tpl.theme}</strong> · Índice automático: <strong>{tpl.toc ? 'Sí' : 'No'}</strong>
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
        </article>
      ))}
    </div>
  );
}
