import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { IconExternal, IconPlus } from '../components/Icons';
import ImagePickerModal from '../components/ImagePickerModal';

const LANDING_SLUG = 'landing-secciones';

const DEFAULT_SECTIONS = {
  about:
    'SOY HANNA, ESTUDIANTE DE DESARROLLO DE SOFTWARE CON UNA GRAN CURIOSIDAD POR EL MUNDO DE LA TECNOLOGIA. ACTUALMENTE ESTOY ENFOCADA EN MEJORAR MIS HABILIDADES EN HTML, CSS Y JAVASCRIPT.',
  languages: [
    { name: 'JAVASCRIPT', image: '../img/js.png' },
    { name: 'C', image: '../img/c.png' },
    { name: 'C++', image: '../img/c++.png' },
    { name: 'JAVA', image: '../img/java.png' },
    { name: 'KOTLIN', image: '../img/ko.png' },
  ],
  projects: [
    {
      title: 'FUNUSH',
      description: 'APLICACION WEB ENFOCADO PARA EL APRENDIZAJE DE NIÑOS.',
      image: '../img/funlish.png',
      url: 'https://funlish-frontend.vercel.app/login',
    },
    {
      title: 'MINICATALOGO',
      description: 'PROYECTO PARA MOSTRAR LOS DIFERENTES PRODUCTOS DE VARIAS TIENDAS.',
      image: '../img/mini.png',
      url: 'https://minicatalago.vercel.app/',
    },
    {
      title: 'CALCULADORA DE VIAJES',
      description: 'APLICACION PARA CALCULAR DIFERENTES ASPECTOS EN UN VIAJE.',
      image: '../img/calculadora.jpg',
      url: '#',
    },
  ],
  figma: [
    { alt: 'Prototipo Figma 1', image: '../img/1.png' },
    { alt: 'Prototipo Figma 2', image: '../img/2.png' },
    { alt: 'Prototipo Figma 3', image: '../img/3.png' },
  ],
};

export default function LandingPage() {
  const [landingSite, setLandingSite] = useState(null);
  const [sectionPub, setSectionPub] = useState(null);
  const [sections, setSections] = useState(DEFAULT_SECTIONS);

  // Formularios para agregar elementos nuevos
  const [newLang, setNewLang] = useState({ name: '', image: '' });
  const [newProject, setNewProject] = useState({ title: '', description: '', image: '', url: '' });
  const [newFigma, setNewFigma] = useState({ alt: '', image: '' });

  // Selector de imagen: 'lang' | 'project' | 'figma' | null
  const [pickerTarget, setPickerTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const sitesData = await api.listSites();
      const found = sitesData.find((s) => s.site_type === 'LANDING_PAGE') || null;
      setLandingSite(found);
      if (found) {
        const pubs = await api.listPublications({ siteId: found.id });
        const existing = pubs.find((p) => p.slug === LANDING_SLUG) || null;
        setSectionPub(existing);
        const saved = existing?.metadata_values?.landing_sections;
        if (saved && typeof saved === 'object') {
          setSections({
            about: saved.about ?? DEFAULT_SECTIONS.about,
            languages: Array.isArray(saved.languages) ? saved.languages : DEFAULT_SECTIONS.languages,
            projects: Array.isArray(saved.projects) ? saved.projects : DEFAULT_SECTIONS.projects,
            figma: Array.isArray(saved.figma) ? saved.figma : DEFAULT_SECTIONS.figma,
          });
        }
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

  const handleSaveAndPublish = async () => {
    if (!landingSite) return;
    setSaving(true);
    setError('');
    setNotice(null);
    try {
      let targetPub = sectionPub;
      const payload = {
        title: 'Contenido de Landing',
        summary: sections.about.slice(0, 140),
        canvas_blocks: [
          {
            block_type: 'SECTION',
            order_index: 0,
            content_payload: { title: 'Acerca de mí', text: sections.about },
          },
        ],
        metadata_values: {
          landing_sections: sections,
        },
      };

      if (!targetPub) {
        targetPub = await api.createPublication({
          site_id: landingSite.id,
          slug: LANDING_SLUG,
          content_type: 'LANDING_PAGE',
          frozen_template: {},
          ...payload,
        });
      } else {
        targetPub = await api.updatePublication(targetPub.id, payload);
      }

      await api.publishPublication(targetPub.id);
      setSectionPub(targetPub);
      setNotice({
        text: 'Landing actualizada y publicada en data/cms-content.json.',
        url: landingSite.pages_url || null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const addLanguage = (e) => {
    e.preventDefault();
    if (!newLang.name.trim()) return;
    setSections((prev) => ({
      ...prev,
      languages: [...prev.languages, { name: newLang.name.trim(), image: newLang.image.trim() }],
    }));
    setNewLang({ name: '', image: '' });
  };

  const addProject = (e) => {
    e.preventDefault();
    if (!newProject.title.trim()) return;
    setSections((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          title: newProject.title.trim(),
          description: newProject.description.trim(),
          image: newProject.image.trim(),
          url: newProject.url.trim() || '#',
        },
      ],
    }));
    setNewProject({ title: '', description: '', image: '', url: '' });
  };

  const addFigma = (e) => {
    e.preventDefault();
    if (!newFigma.image.trim()) return;
    setSections((prev) => ({
      ...prev,
      figma: [
        ...prev.figma,
        { alt: newFigma.alt.trim() || `Prototipo Figma ${prev.figma.length + 1}`, image: newFigma.image.trim() },
      ],
    }));
    setNewFigma({ alt: '', image: '' });
  };

  const handleImagePicked = ({ contentUrl }) => {
    if (pickerTarget === 'lang') {
      setNewLang((prev) => ({ ...prev, image: contentUrl }));
    } else if (pickerTarget === 'project') {
      setNewProject((prev) => ({ ...prev, image: contentUrl }));
    } else if (pickerTarget === 'figma') {
      setNewFigma((prev) => ({ ...prev, image: contentUrl }));
    }
    setPickerTarget(null);
  };

  if (loading) {
    return <div className="card empty-state">Cargando secciones de tu landing...</div>;
  }

  if (!landingSite) {
    return (
      <div className="card empty-state">
        No hay ningún sitio configurado con tipo <code>LANDING_PAGE</code>.
      </div>
    );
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
            <a href={notice.url} target="_blank" rel="noreferrer" className="btn-pill-outline" style={{ padding: '5px 12px', fontSize: 12 }}>
              Abrir Landing <IconExternal size={13} />
            </a>
          )}
        </div>
      )}

      {/* Cabecera de acción */}
      <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{landingSite.name}</h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Edita las secciones reales de tu landing y pulsa guardar para publicarlas en GitHub Pages.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {landingSite.pages_url && (
            <a href={landingSite.pages_url} target="_blank" rel="noreferrer" className="btn-pill-outline">
              Ver Landing <IconExternal size={14} />
            </a>
          )}
          <button
            type="button"
            className="btn-pill"
            disabled={saving}
            onClick={handleSaveAndPublish}
          >
            {saving ? 'Publicando...' : 'Guardar y publicar Landing'}
          </button>
        </div>
      </section>

      {/* Acerca de mí */}
      <section className="card">
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>Acerca de mí</h3>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="landing-about">Descripción personal</label>
          <textarea
            id="landing-about"
            rows={3}
            value={sections.about}
            onChange={(e) => setSections((prev) => ({ ...prev, about: e.target.value }))}
          />
        </div>
      </section>

      {/* Lenguajes + Prototipos en Figma */}
      <div className="templates-grid">
        {/* Lenguajes */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>
            Lenguajes ({sections.languages.length})
          </h3>

          <form onSubmit={addLanguage} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderRadius: 14, background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="lang-name">Nombre del lenguaje</label>
              <input
                id="lang-name"
                type="text"
                placeholder="ej. Python, TypeScript, React"
                value={newLang.name}
                onChange={(e) => setNewLang((prev) => ({ ...prev, name: e.target.value }))}
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="lang-img">Imagen / Logo</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="lang-img"
                  type="text"
                  placeholder="URL del icono o sube una imagen"
                  value={newLang.image}
                  onChange={(e) => setNewLang((prev) => ({ ...prev, image: e.target.value }))}
                />
                <button
                  type="button"
                  className="btn-pill-outline"
                  style={{ flexShrink: 0 }}
                  onClick={() => setPickerTarget('lang')}
                >
                  Subir
                </button>
              </div>
            </div>

            <button type="submit" className="btn-pill" style={{ justifyContent: 'center' }}>
              <IconPlus /> Agregar Lenguaje
            </button>
          </form>

          {sections.languages.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sections.languages.map((item, idx) => (
                <div key={`${item.name}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 12, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    {item.image && (
                      <img src={item.image} alt={item.name} style={{ width: 24, height: 24, objectFit: 'contain', borderRadius: 4 }} />
                    )}
                    <strong style={{ fontSize: 13 }}>{item.name}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn-pill-danger"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() =>
                      setSections((prev) => ({
                        ...prev,
                        languages: prev.languages.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Prototipos en Figma */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>
            Prototipos en Figma ({sections.figma.length})
          </h3>

          <form onSubmit={addFigma} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, borderRadius: 14, background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="figma-alt">Nombre / Descripción del prototipo</label>
              <input
                id="figma-alt"
                type="text"
                placeholder="ej. App de reservas en Figma"
                value={newFigma.alt}
                onChange={(e) => setNewFigma((prev) => ({ ...prev, alt: e.target.value }))}
              />
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="figma-img">Captura del prototipo</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="figma-img"
                  type="text"
                  placeholder="URL o sube la captura"
                  value={newFigma.image}
                  onChange={(e) => setNewFigma((prev) => ({ ...prev, image: e.target.value }))}
                />
                <button
                  type="button"
                  className="btn-pill-outline"
                  style={{ flexShrink: 0 }}
                  onClick={() => setPickerTarget('figma')}
                >
                  Subir
                </button>
              </div>
            </div>

            <button type="submit" className="btn-pill" style={{ justifyContent: 'center' }}>
              <IconPlus /> Agregar Prototipo
            </button>
          </form>

          {sections.figma.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sections.figma.map((item, idx) => (
                <div key={`${item.alt}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 12, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    {item.image && (
                      <img src={item.image} alt={item.alt} style={{ width: 34, height: 24, objectFit: 'cover', borderRadius: 6 }} />
                    )}
                    <span style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.alt}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-pill-danger"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() =>
                      setSections((prev) => ({
                        ...prev,
                        figma: prev.figma.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Proyectos */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700 }}>
          Proyectos ({sections.projects.length})
        </h3>

        <form onSubmit={addProject} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, padding: 14, borderRadius: 14, background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}>
          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="proj-title">Título del proyecto</label>
            <input
              id="proj-title"
              type="text"
              placeholder="ej. Mi Portafolio Web"
              value={newProject.title}
              onChange={(e) => setNewProject((prev) => ({ ...prev, title: e.target.value }))}
            />
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="proj-url">Enlace del proyecto</label>
            <input
              id="proj-url"
              type="url"
              placeholder="https://..."
              value={newProject.url}
              onChange={(e) => setNewProject((prev) => ({ ...prev, url: e.target.value }))}
            />
          </div>

          <div className="field" style={{ marginBottom: 0 }}>
            <label htmlFor="proj-img">Imagen del proyecto</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="proj-img"
                type="text"
                placeholder="URL o sube una imagen"
                value={newProject.image}
                onChange={(e) => setNewProject((prev) => ({ ...prev, image: e.target.value }))}
              />
              <button
                type="button"
                className="btn-pill-outline"
                style={{ flexShrink: 0 }}
                onClick={() => setPickerTarget('project')}
              >
                Subir
              </button>
            </div>
          </div>

          <div className="field" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
            <label htmlFor="proj-desc">Descripción</label>
            <textarea
              id="proj-desc"
              rows={2}
              placeholder="Breve descripción del proyecto..."
              value={newProject.description}
              onChange={(e) => setNewProject((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="btn-pill">
              <IconPlus /> Agregar Proyecto
            </button>
          </div>
        </form>

        {sections.projects.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {sections.projects.map((proj, idx) => (
              <article key={`${proj.title}-${idx}`} style={{ padding: 14, borderRadius: 14, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {proj.image && (
                    <img src={proj.image} alt={proj.title} style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 10 }} />
                  )}
                  <strong style={{ fontSize: 14 }}>{proj.title}</strong>
                  <p style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{proj.description}</p>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  {proj.url && proj.url !== '#' ? (
                    <a href={proj.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--primary)' }}>
                      Ver enlace
                    </a>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Sin enlace</span>
                  )}
                  <button
                    type="button"
                    className="btn-pill-danger"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() =>
                      setSections((prev) => ({
                        ...prev,
                        projects: prev.projects.filter((_, i) => i !== idx),
                      }))
                    }
                  >
                    Quitar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {pickerTarget && (
        <ImagePickerModal
          siteId={landingSite.id}
          site={landingSite}
          onClose={() => setPickerTarget(null)}
          onSelect={handleImagePicked}
        />
      )}
    </div>
  );
}
