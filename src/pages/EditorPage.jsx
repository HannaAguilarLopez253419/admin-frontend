import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import EntryPreview from '../components/EntryPreview';
import { IconExternal } from '../components/Icons';
import ImagePickerModal from '../components/ImagePickerModal';
import { QUARTO_THEMES, validateSlug } from '../constants/templates';
import { useUnsaved } from '../context/UnsavedContext';

const STATUS_LABELS = {
  PUBLISHED: { label: 'Publicado', cls: 'chip-published' },
  DRAFT: { label: 'Borrador', cls: 'chip-draft' },
  ARCHIVED: { label: 'Archivado', cls: 'chip-archived' },
};

const ADD_BUTTONS = [
  { key: 'PARAGRAPH', label: 'Párrafo' },
  { key: 'H2', label: 'H2' },
  { key: 'H3', label: 'H3' },
  { key: 'CODE', label: 'Código' },
  { key: 'QUOTE', label: 'Cita' },
  { key: 'IMAGE', label: 'Imagen' },
  { key: 'SECTION', label: 'Sección' },
];

let localBlockSeq = 0;
function nextKey() {
  localBlockSeq += 1;
  return `blk-${Date.now()}-${localBlockSeq}`;
}

function normalizeBlocks(raw = []) {
  return raw.map((b, idx) => ({
    _key: nextKey(),
    block_type: (b.block_type || 'PARAGRAPH').toUpperCase(),
    order_index: idx,
    content_payload: { ...(b.content_payload || {}) },
  }));
}

export default function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setIsDirty, confirmIfDirty } = useUnsaved();
  const editorPaneRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const [site, setSite] = useState(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [status, setStatus] = useState('DRAFT');
  const [slug, setSlug] = useState('');
  const [publishedAt, setPublishedAt] = useState(null);
  const [blocks, setBlocks] = useState([]);

  // metadata_values
  const [coverImage, setCoverImage] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [author, setAuthor] = useState('');
  const [theme, setTheme] = useState('cosmo');
  const [toc, setToc] = useState(true);

  const [viewMode, setViewMode] = useState('split'); // 'split' | 'edit' | 'preview'
  const [showAside, setShowAside] = useState(true);
  const [asideTab, setAsideTab] = useState('publicacion'); // 'publicacion' | 'apariencia' | 'seo'

  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Selector de imágenes: { target: 'cover' } | { target: 'block', key: string }
  const [pickerTarget, setPickerTarget] = useState(null);
  const [previewUrlMap, setPreviewUrlMap] = useState({});
  const [unpublishing, setUnpublishing] = useState(false);

  useEffect(() => {
    setIsDirty(dirty);
  }, [dirty, setIsDirty]);

  useEffect(() => {
    return () => setIsDirty(false);
  }, [setIsDirty]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([api.getPublication(id), api.listSites()])
      .then(([pub, sites]) => {
        if (!active) return;
        const foundSite = sites.find((s) => s.id === pub.site_id) || null;
        setSite(foundSite);
        setTitle(pub.title || '');
        setSummary(pub.summary || '');
        setStatus(pub.status || 'DRAFT');
        setSlug(pub.slug || '');
        setPublishedAt(pub.published_at || pub.updated_at || null);
        setBlocks(normalizeBlocks(pub.canvas_blocks || []));

        const m = pub.metadata_values || {};
        setCoverImage(m.cover_image || '');
        setCategory(m.category || '');
        setTags(Array.isArray(m.tags) ? m.tags : []);
        setAuthor(m.author || '');
        setTheme(m.theme || 'cosmo');
        setToc(Boolean(m.toc ?? true));
        setDirty(false);

        if (foundSite?.pages_url) {
          const base = foundSite.pages_url.replace(/\/+$/, '');
          api
            .listMedia(foundSite.id)
            .then((mediaList) => {
              if (!active) return;
              const map = {};
              for (const item of mediaList) {
                if (item.github_path && item.public_url) {
                  map[`${base}/${item.github_path.replace(/^\/+/, '')}`] = item.public_url;
                }
              }
              setPreviewUrlMap(map);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Advertir si cierra pestaña con cambios sin guardar
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const slugError = useMemo(() => validateSlug(slug), [slug]);

  const markDirty = () => setDirty(true);

  const handleSave = async () => {
    if (slugError) {
      setError(slugError);
      return false;
    }
    setSaving(true);
    setError('');
    setNotice(null);
    try {
      const payload = {
        title: title.trim() || 'Sin título',
        summary,
        slug,
        status,
        canvas_blocks: blocks.map((b, idx) => ({
          block_type: b.block_type,
          order_index: idx,
          content_payload: b.content_payload,
        })),
        metadata_values: {
          theme,
          toc,
          author,
          category,
          cover_image: coverImage,
          tags,
        },
      };
      const updated = await api.updatePublication(id, payload);
      setStatus(updated.status);
      setDirty(false);
      setSavedAt(
        new Date().toLocaleTimeString('es-MX', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
      if (updated.status === 'PUBLISHED') {
        setNotice({
          text: 'Guardado. Para ver los cambios en tu sitio, pulsa Publicar.',
        });
      }
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    const ok = await handleSave();
    if (!ok) return;
    setPublishing(true);
    setError('');
    setNotice(null);
    try {
      const res = await api.publishPublication(id);
      setStatus(res.publication.status);
      setPublishedAt(res.publication.published_at);
      setNotice({
        text: 'Entrada publicada correctamente.',
        url: res.public_url || null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const handleBack = () => {
    if (!confirmIfDirty()) {
      return;
    }
    navigate('/entradas');
  };

  const handleUnpublish = async () => {
    setUnpublishing(true);
    setError('');
    setNotice(null);
    try {
      const updated = await api.updatePublication(id, { status: 'DRAFT' });
      setStatus(updated.status);
      setNotice({ text: 'Entrada despublicada. Ahora está en borrador.' });
    } catch (err) {
      setError(err.message);
    } finally {
      setUnpublishing(false);
    }
  };

  const addBlock = (kind) => {
    markDirty();
    let newBlock;
    if (kind === 'H2') {
      newBlock = { _key: nextKey(), block_type: 'HEADING', content_payload: { level: 2, text: '' } };
    } else if (kind === 'H3') {
      newBlock = { _key: nextKey(), block_type: 'HEADING', content_payload: { level: 3, text: '' } };
    } else if (kind === 'CODE') {
      newBlock = { _key: nextKey(), block_type: 'CODE', content_payload: { language: 'python', code: '' } };
    } else if (kind === 'QUOTE') {
      newBlock = { _key: nextKey(), block_type: 'QUOTE', content_payload: { text: '', author: '' } };
    } else if (kind === 'IMAGE') {
      newBlock = { _key: nextKey(), block_type: 'IMAGE', content_payload: { url: '', caption: '' } };
    } else if (kind === 'SECTION') {
      newBlock = { _key: nextKey(), block_type: 'SECTION', content_payload: { title: '', text: '' } };
    } else {
      newBlock = { _key: nextKey(), block_type: 'PARAGRAPH', content_payload: { text: '' } };
    }
    setBlocks((prev) => [...prev, newBlock].map((b, i) => ({ ...b, order_index: i })));
    requestAnimationFrame(() => {
      if (editorPaneRef.current) {
        editorPaneRef.current.scrollTo({
          top: editorPaneRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    });
  };

  const updateBlockPayload = (key, patch) => {
    markDirty();
    setBlocks((prev) =>
      prev.map((b) =>
        b._key === key ? { ...b, content_payload: { ...b.content_payload, ...patch } } : b
      )
    );
  };

  const moveBlock = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    markDirty();
    setBlocks((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((b, i) => ({ ...b, order_index: i }));
    });
  };

  const duplicateBlock = (index) => {
    markDirty();
    setBlocks((prev) => {
      const next = [...prev];
      const src = next[index];
      next.splice(index + 1, 0, {
        ...src,
        _key: nextKey(),
        content_payload: { ...src.content_payload },
      });
      return next.map((b, i) => ({ ...b, order_index: i }));
    });
  };

  const removeBlock = (key) => {
    markDirty();
    setBlocks((prev) => prev.filter((b) => b._key !== key).map((b, i) => ({ ...b, order_index: i })));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const val = tagInput.trim();
      if (!tags.includes(val)) {
        markDirty();
        setTags([...tags, val]);
      }
      setTagInput('');
    }
  };

  if (loading) {
    return <div className="card empty-state">Cargando editor...</div>;
  }

  const st = STATUS_LABELS[status] || STATUS_LABELS.DRAFT;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Barra superior del Editor */}
      <div className="editor-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn-pill-outline" onClick={handleBack}>
            ← Volver
          </button>
          <strong style={{ fontSize: 15 }}>{title || 'Sin título'}</strong>
          <span className={`chip ${st.cls}`}>{st.label}</span>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            {dirty ? 'Cambios sin guardar' : savedAt ? `Guardado ${savedAt}` : 'Sin cambios'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="segmented" role="group" aria-label="Modo de vista">
            {[
              { id: 'split', label: 'Dividida' },
              { id: 'edit', label: 'Solo edición' },
              { id: 'preview', label: 'Solo vista previa' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                className={viewMode === m.id ? 'active' : ''}
                onClick={() => setViewMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button type="button" className="btn-pill-outline" onClick={() => setShowAside((v) => !v)}>
            {showAside ? 'Ocultar panel' : 'Configuración'}
          </button>

          <button type="button" className="btn-pill-outline" onClick={handleSave} disabled={saving || publishing}>
            {saving ? 'Guardando...' : 'Guardar'}
          </button>

          <button type="button" className="btn-pill" onClick={handlePublish} disabled={saving || publishing}>
            {publishing ? 'Publicando...' : 'Publicar'}
          </button>
        </div>
      </div>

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

      {/* Área principal + Panel lateral */}
      <div className={`editor-layout ${!showAside ? 'no-aside' : ''}`}>
        <div className={viewMode === 'split' ? 'editor-split' : ''}>
          {/* Columna Edición */}
          {viewMode !== 'preview' && (
            <div ref={editorPaneRef} className="editor-pane-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Portada */}
              <div className="card">
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Portada</div>
                {coverImage && (
                  <img
                    src={previewUrlMap[coverImage] || coverImage}
                    alt="Portada"
                    style={{ width: '100%', maxHeight: 190, objectFit: 'cover', borderRadius: 14, marginBottom: 10 }}
                  />
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  <button
                    type="button"
                    className="btn-pill-outline"
                    style={{ padding: '6px 12px', fontSize: 12.5 }}
                    onClick={() => setPickerTarget({ target: 'cover' })}
                  >
                    Elegir o subir imagen
                  </button>
                  {coverImage && (
                    <button
                      type="button"
                      className="btn-pill-danger"
                      onClick={() => {
                        markDirty();
                        setCoverImage('');
                      }}
                    >
                      Quitar portada
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  aria-label="URL de la portada"
                  placeholder="O pega la URL de la portada..."
                  value={coverImage}
                  onChange={(e) => {
                    markDirty();
                    setCoverImage(e.target.value);
                  }}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface)', fontSize: 13 }}
                />
              </div>

              {/* Título y Resumen */}
              <div className="card">
                <div className="field">
                  <label htmlFor="editor-title">Título</label>
                  <input
                    id="editor-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      markDirty();
                      setTitle(e.target.value);
                    }}
                  />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="editor-summary">Resumen</label>
                  <textarea
                    id="editor-summary"
                    rows={2}
                    value={summary}
                    onChange={(e) => {
                      markDirty();
                      setSummary(e.target.value);
                    }}
                  />
                </div>
              </div>

              {/* Bloques */}
              <div>
                {blocks.map((block, index) => {
                  const p = block.content_payload || {};
                  const badgeLabel =
                    block.block_type === 'HEADING'
                      ? `HEADING H${p.level || 2}`
                      : block.block_type;

                  return (
                    <div key={block._key} className="block-card">
                      <div className="block-card-head">
                        <span className="chip chip-purple">{badgeLabel}</span>
                        <div className="block-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={index === 0}
                            onClick={() => moveBlock(index, -1)}
                            aria-label="Subir bloque"
                            title="Subir"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            disabled={index === blocks.length - 1}
                            onClick={() => moveBlock(index, 1)}
                            aria-label="Bajar bloque"
                            title="Bajar"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => duplicateBlock(index)}
                            aria-label="Duplicar bloque"
                            title="Duplicar"
                          >
                            Duplicar
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ color: 'var(--danger)' }}
                            onClick={() => removeBlock(block._key)}
                            aria-label="Eliminar bloque"
                            title="Eliminar"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>

                      {block.block_type === 'HEADING' && (
                        <div className="field" style={{ marginBottom: 0 }}>
                          <input
                            type="text"
                            placeholder="Texto del encabezado..."
                            value={p.text || ''}
                            onChange={(e) => updateBlockPayload(block._key, { text: e.target.value })}
                          />
                        </div>
                      )}

                      {block.block_type === 'PARAGRAPH' && (
                        <div className="field" style={{ marginBottom: 0 }}>
                          <textarea
                            rows={3}
                            placeholder="Texto plano del párrafo..."
                            value={p.text || ''}
                            onChange={(e) => updateBlockPayload(block._key, { text: e.target.value })}
                          />
                        </div>
                      )}

                      {block.block_type === 'CODE' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div className="field" style={{ marginBottom: 0 }}>
                            <input
                              type="text"
                              placeholder="Lenguaje (ej. python, javascript)..."
                              value={p.language || ''}
                              onChange={(e) => updateBlockPayload(block._key, { language: e.target.value })}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 0 }}>
                            <textarea
                              rows={4}
                              placeholder="Código..."
                              value={p.code || ''}
                              onChange={(e) => updateBlockPayload(block._key, { code: e.target.value })}
                              style={{ fontFamily: 'ui-monospace, monospace' }}
                            />
                          </div>
                        </div>
                      )}

                      {block.block_type === 'QUOTE' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div className="field" style={{ marginBottom: 0 }}>
                            <textarea
                              rows={2}
                              placeholder="Texto de la cita..."
                              value={p.text || ''}
                              onChange={(e) => updateBlockPayload(block._key, { text: e.target.value })}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 0 }}>
                            <input
                              type="text"
                              placeholder="Autor (opcional)..."
                              value={p.author || ''}
                              onChange={(e) => updateBlockPayload(block._key, { author: e.target.value })}
                            />
                          </div>
                        </div>
                      )}

                      {block.block_type === 'IMAGE' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn-pill-outline"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                              onClick={() => setPickerTarget({ target: 'block', key: block._key })}
                            >
                              Elegir / Subir
                            </button>
                            <input
                              type="url"
                              placeholder="URL de la imagen..."
                              value={p.url || ''}
                              onChange={(e) => updateBlockPayload(block._key, { url: e.target.value })}
                              style={{ flex: 1, minWidth: 160, padding: '7px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface)', fontSize: 13 }}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 0 }}>
                            <input
                              type="text"
                              placeholder="Pie de foto (caption)..."
                              value={p.caption || ''}
                              onChange={(e) => updateBlockPayload(block._key, { caption: e.target.value })}
                            />
                          </div>
                        </div>
                      )}

                      {block.block_type === 'SECTION' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div className="field" style={{ marginBottom: 0 }}>
                            <input
                              type="text"
                              placeholder="Título de la sección..."
                              value={p.title || ''}
                              onChange={(e) => updateBlockPayload(block._key, { title: e.target.value })}
                            />
                          </div>
                          <div className="field" style={{ marginBottom: 0 }}>
                            <textarea
                              rows={3}
                              placeholder="Contenido de la sección..."
                              value={p.text || ''}
                              onChange={(e) => updateBlockPayload(block._key, { text: e.target.value })}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="add-blocks-bar">
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginRight: 4 }}>
                    Agregar sección:
                  </span>
                  {ADD_BUTTONS.map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      className="btn-pill-outline"
                      style={{ padding: '5px 11px', fontSize: 12 }}
                      onClick={() => addBlock(btn.key)}
                    >
                      + {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Columna Vista Previa */}
          {viewMode !== 'edit' && (
            <div className="preview-pane-scroll">
              <EntryPreview
                title={title}
                summary={summary}
                coverImage={coverImage}
                category={category}
                author={author}
                tags={tags}
                toc={toc}
                publishedAt={publishedAt}
                blocks={blocks}
                previewUrlMap={previewUrlMap}
              />
            </div>
          )}
        </div>

        {/* Panel lateral derecho: Configuración */}
        {showAside && (
          <aside className="card" aria-label="Configuración de la entrada">
            <div className="aside-tabs" role="tablist">
              {[
                { id: 'publicacion', label: 'Publicación' },
                { id: 'apariencia', label: 'Apariencia' },
                { id: 'seo', label: 'SEO' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={asideTab === t.id}
                  className={asideTab === t.id ? 'active' : ''}
                  onClick={() => setAsideTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {asideTab === 'publicacion' && (
              <div>
                <div className="field">
                  <label htmlFor="cfg-status">Estado</label>
                  {status === 'PUBLISHED' ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface-subtle)' }}>
                      <span style={{ fontWeight: 600, fontSize: 13.5 }}>Publicado</span>
                      <button
                        type="button"
                        className="btn-pill-outline"
                        style={{ padding: '5px 12px', fontSize: 12 }}
                        onClick={handleUnpublish}
                        disabled={unpublishing}
                      >
                        {unpublishing ? 'Despublicando...' : 'Despublicar'}
                      </button>
                    </div>
                  ) : (
                    <select
                      id="cfg-status"
                      value={status}
                      onChange={(e) => {
                        markDirty();
                        setStatus(e.target.value);
                      }}
                    >
                      <option value="DRAFT">Borrador</option>
                      <option value="ARCHIVED">Archivado</option>
                    </select>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="cfg-slug">Slug</label>
                  <input
                    id="cfg-slug"
                    type="text"
                    value={slug}
                    disabled={status === 'PUBLISHED'}
                    onChange={(e) => {
                      markDirty();
                      setSlug(e.target.value.toLowerCase());
                    }}
                  />
                  {status === 'PUBLISHED' ? (
                    <div className="field-hint">Despublica la entrada para cambiar su URL.</div>
                  ) : slugError ? (
                    <div className="field-error">{slugError}</div>
                  ) : (
                    <div className="field-hint">
                      Advertencia: cambiar el slug modifica la URL pública de la entrada.
                    </div>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="cfg-category">Categoría</label>
                  <input
                    id="cfg-category"
                    type="text"
                    value={category}
                    onChange={(e) => {
                      markDirty();
                      setCategory(e.target.value);
                    }}
                  />
                </div>

                <div className="field">
                  <label htmlFor="cfg-tags">Etiquetas (Enter para agregar)</label>
                  <input
                    id="cfg-tags"
                    type="text"
                    placeholder="Nueva etiqueta..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                  />
                  {tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {tags.map((t) => (
                        <span key={t} className="chip chip-purple" style={{ gap: 6 }}>
                          {t}
                          <button
                            type="button"
                            onClick={() => {
                              markDirty();
                              setTags(tags.filter((x) => x !== t));
                            }}
                            aria-label={`Quitar ${t}`}
                            style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 700 }}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="cfg-author">Autor</label>
                  <input
                    id="cfg-author"
                    type="text"
                    value={author}
                    onChange={(e) => {
                      markDirty();
                      setAuthor(e.target.value);
                    }}
                  />
                </div>
              </div>
            )}

            {asideTab === 'apariencia' && (
              <div>
                <div className="field">
                  <label htmlFor="cfg-theme">Tema (Quarto)</label>
                  <select
                    id="cfg-theme"
                    value={theme}
                    onChange={(e) => {
                      markDirty();
                      setTheme(e.target.value);
                    }}
                  >
                    {QUARTO_THEMES.map((th) => (
                      <option key={th} value={th}>
                        {th}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="cfg-toc">Mostrar índice (tabla de contenido)</label>
                  <select
                    id="cfg-toc"
                    value={toc ? 'yes' : 'no'}
                    onChange={(e) => {
                      markDirty();
                      setToc(e.target.value === 'yes');
                    }}
                  >
                    <option value="yes">Sí</option>
                    <option value="no">No</option>
                  </select>
                </div>
              </div>
            )}

            {asideTab === 'seo' && (
              <div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="cfg-seo-desc">Resumen / Descripción</label>
                  <textarea
                    id="cfg-seo-desc"
                    rows={4}
                    value={summary}
                    onChange={(e) => {
                      markDirty();
                      setSummary(e.target.value);
                    }}
                  />
                  <div className="field-hint">
                    {summary.length} / 160 caracteres recomendados
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {pickerTarget && (
        <ImagePickerModal
          site={site}
          onClose={() => setPickerTarget(null)}
          onSelect={({ url, previewUrl }) => {
            if (url && previewUrl && url !== previewUrl) {
              setPreviewUrlMap((prev) => ({ ...prev, [url]: previewUrl }));
            }
            if (pickerTarget.target === 'cover') {
              markDirty();
              setCoverImage(url);
            } else if (pickerTarget.target === 'block') {
              updateBlockPayload(pickerTarget.key, { url });
            }
          }}
        />
      )}
    </div>
  );
}
