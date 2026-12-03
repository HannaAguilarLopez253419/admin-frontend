import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { DESIGN_STYLES, TEMPLATES, slugify, validateSlug } from '../constants/templates';
import { useAuth } from '../context/AuthContext';

export default function NewPostModal({ sites, onClose, onCreated, initialTemplateId = '', defaultSiteType = 'DEV_BLOG' }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const targetSites = useMemo(() => {
    const filtered = sites.filter((s) => s.site_type === defaultSiteType);
    return filtered.length > 0 ? filtered : sites;
  }, [sites, defaultSiteType]);

  const [siteId, setSiteId] = useState(targetSites[0]?.id || '');
  const selectedSite = useMemo(
    () => targetSites.find((s) => s.id === siteId) || targetSites[0],
    [targetSites, siteId]
  );

  useEffect(() => {
    if (targetSites.length > 0 && !targetSites.some((s) => s.id === siteId)) {
      setSiteId(targetSites[0].id);
    }
  }, [targetSites, siteId]);

  const availableTemplates = useMemo(() => {
    if (!selectedSite) return TEMPLATES;
    return TEMPLATES.filter(
      (t) => t.targetType === 'BOTH' || t.targetType === selectedSite.site_type
    );
  }, [selectedSite]);

  const [templateId, setTemplateId] = useState(
    () => initialTemplateId || availableTemplates[0]?.id || 'en-blanco'
  );
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!availableTemplates.some((t) => t.id === templateId)) {
      setTemplateId(availableTemplates[0]?.id || 'en-blanco');
    }
  }, [availableTemplates, templateId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleTitleChange = (val) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const slugValidationError = slug ? validateSlug(slug) : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSite) {
      setError('No hay ningún sitio seleccionado.');
      return;
    }
    const slugErr = validateSlug(slug);
    if (slugErr) {
      setError(slugErr);
      return;
    }

    const tpl = availableTemplates.find((t) => t.id === templateId) || TEMPLATES[3];
    let preferredTheme = tpl.theme || 'lavanda';
    try {
      const savedTheme = localStorage.getItem('cms_default_theme');
      if (savedTheme && DESIGN_STYLES.some((d) => d.id === savedTheme)) {
        preferredTheme = savedTheme;
      }
    } catch {
      // Ignorar
    }
    setSubmitting(true);
    setError('');
    try {
      const created = await api.createPublication({
        site_id: selectedSite.id,
        slug,
        title: title.trim(),
        summary: '',
        content_type: selectedSite.site_type,
        frozen_template: tpl.frozen_template || {},
        canvas_blocks: tpl.blocks.map((b, idx) => ({ ...b, order_index: idx })),
        metadata_values: {
          theme: preferredTheme,
          toc: Boolean(tpl.toc),
          author: user?.full_name || 'Hanna Aguilar',
        },
      });
      onCreated?.(created);
      onClose();
      navigate(`/entradas/${created.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-new-post-title">
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 id="modal-new-post-title" style={{ fontSize: 19, fontWeight: 700, marginBottom: 16 }}>
          Nueva entrada
        </h2>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }} role="alert">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {targetSites.length > 1 ? (
            <div className="field">
              <label htmlFor="new-post-site">Sitio destino</label>
              <select
                id="new-post-site"
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                required
              >
                {targetSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.site_type === 'LANDING_PAGE' ? 'Landing' : 'Blog'})
                  </option>
                ))}
              </select>
            </div>
          ) : selectedSite ? (
            <div
              style={{
                marginBottom: 14,
                padding: '8px 12px',
                borderRadius: 12,
                background: 'var(--surface-subtle)',
                border: '1px solid var(--border)',
                fontSize: 13,
                color: 'var(--text-muted)',
              }}
            >
              Destino: <strong style={{ color: 'var(--text)' }}>{selectedSite.name}</strong>
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="new-post-template">Plantilla inicial</label>
            <select
              id="new-post-template"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              {availableTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="new-post-title">Título</label>
            <input
              id="new-post-title"
              type="text"
              placeholder="Ej. Mi primer artículo"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="new-post-slug">Slug (ruta URL)</label>
            <input
              id="new-post-slug"
              type="text"
              placeholder="mi-primer-articulo"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
              }}
              required
            />
            {slugValidationError ? (
              <div className="field-error">{slugValidationError}</div>
            ) : (
              <div className="field-hint">Solo minúsculas, números y guiones internos.</div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn-pill-outline" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-pill" disabled={submitting || Boolean(slugValidationError)}>
              {submitting ? 'Creando...' : 'Crear y abrir editor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
