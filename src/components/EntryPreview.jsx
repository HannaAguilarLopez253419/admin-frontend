import React from 'react';

export default function EntryPreview({
  title,
  summary,
  coverImage,
  category,
  author,
  tags = [],
  toc,
  publishedAt,
  blocks = [],
  previewUrlMap = {},
}) {
  const tocItems = blocks.filter(
    (b) => b.block_type === 'HEADING' || (b.block_type === 'SECTION' && b.content_payload?.title)
  );

  const formattedDate = publishedAt
    ? new Date(publishedAt).toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Sin publicar';

  return (
    <article className="preview-article" aria-label="Vista previa de la entrada">
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 12 }}>
        {category && <span className="chip chip-purple">{category}</span>}
        <span>{formattedDate}</span>
      </div>

      <h2 style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.25, marginBottom: 10 }}>
        {title || 'Sin título'}
      </h2>

      {summary && (
        <p style={{ fontSize: 15.5, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 14 }}>
          {summary}
        </p>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingBottom: 16, borderBottom: '1px solid var(--border)', marginBottom: 18, fontSize: 13 }}>
        <strong>{author || 'Hanna Aguilar'}</strong>
        {tags.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {tags.map((tag) => (
              <span key={tag} className="chip chip-archived">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {coverImage && (
        <img
          src={previewUrlMap[coverImage] || coverImage}
          alt={title || 'Portada'}
          style={{ width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: 16, marginBottom: 18 }}
        />
      )}

      {toc && tocItems.length > 0 && (
        <nav className="preview-toc" aria-label="Tabla de contenido">
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
            Tabla de contenido
          </div>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13.5 }}>
            {tocItems.map((b, idx) => {
              const label =
                b.block_type === 'HEADING'
                  ? b.content_payload?.text || 'Encabezado'
                  : b.content_payload?.title || 'Sección';
              const indent = b.block_type === 'HEADING' && b.content_payload?.level === 3 ? 14 : 0;
              return (
                <li key={idx} style={{ paddingLeft: indent }}>
                  {label}
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <div>
        {blocks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Sin bloques de contenido.</p>
        ) : (
          blocks.map((b, idx) => {
            const p = b.content_payload || {};
            switch (b.block_type) {
              case 'HEADING':
                return p.level === 3 ? (
                  <h3 key={idx} style={{ fontSize: 19, fontWeight: 700, margin: '20px 0 8px' }}>
                    {p.text || 'Subtítulo H3'}
                  </h3>
                ) : (
                  <h2 key={idx} style={{ fontSize: 22, fontWeight: 700, margin: '24px 0 10px' }}>
                    {p.text || 'Subtítulo H2'}
                  </h2>
                );
              case 'PARAGRAPH':
                return (
                  <p key={idx} style={{ fontSize: 15, lineHeight: 1.7, marginBottom: 14, whiteSpace: 'pre-wrap' }}>
                    {p.text}
                  </p>
                );
              case 'CODE':
                return (
                  <pre key={idx} className="preview-code">
                    <code>{p.code}</code>
                  </pre>
                );
              case 'QUOTE':
                return (
                  <blockquote key={idx} className="preview-quote">
                    <p style={{ fontSize: 15, fontStyle: 'italic' }}>{p.text}</p>
                    {p.author && (
                      <footer style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6 }}>
                        — {p.author}
                      </footer>
                    )}
                  </blockquote>
                );
              case 'IMAGE':
                return p.url ? (
                  <figure key={idx} style={{ margin: '18px 0' }}>
                    <img
                      src={previewUrlMap[p.url] || p.url}
                      alt={p.caption || 'Imagen'}
                      style={{ width: '100%', borderRadius: 14 }}
                    />
                    {p.caption && (
                      <figcaption style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' }}>
                        {p.caption}
                      </figcaption>
                    )}
                  </figure>
                ) : null;
              case 'SECTION':
                return (
                  <section key={idx} style={{ margin: '22px 0', paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                    {p.title && (
                      <h3 style={{ fontSize: 19, fontWeight: 700, marginBottom: 8 }}>{p.title}</h3>
                    )}
                    {p.text && (
                      <p style={{ fontSize: 15, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{p.text}</p>
                    )}
                  </section>
                );
              default:
                return null;
            }
          })
        )}
      </div>
    </article>
  );
}
