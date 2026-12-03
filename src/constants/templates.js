export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const RESERVED_SLUGS = new Set([
  'data',
  'img',
  'css',
  'js',
  'assets',
  'static',
  'index',
  'admin',
  'api',
  'uploads',
]);

export function slugify(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function validateSlug(slug) {
  if (!slug || !SLUG_REGEX.test(slug)) {
    return 'El slug solo permite minúsculas, números y guiones internos (sin acentos ni espacios).';
  }
  if (RESERVED_SLUGS.has(slug)) {
    return `El slug "${slug}" es un nombre reservado y no puede usarse.`;
  }
  return '';
}

export const BLOG_FROZEN_TEMPLATE = {
  theme: {
    primary_color: '#7c5cf0',
    background_color: '#f7f5ff',
    card_background: '#ffffff',
    text_color: '#1f1b3a',
    font_family: "'Poppins','Segoe UI',system-ui,sans-serif",
  },
};

export const DESIGN_STYLES = [
  { id: 'lavanda', label: 'Lavanda clásico', desc: 'Tonos morados del blog', bg: '#cdbcf0', accent: '#7c5cf0' },
  { id: 'oceano', label: 'Azul técnico', desc: 'Fresco para tutoriales', bg: '#bfdbfe', accent: '#2563eb' },
  { id: 'editorial', label: 'Editorial cálido', desc: 'Ámbar y lectura suave', bg: '#fde68a', accent: '#d97706' },
  { id: 'nocturno', label: 'Nocturno', desc: 'Fondo oscuro elegante', bg: '#1b192b', accent: '#a78bfa' },
];

export const QUARTO_THEMES = DESIGN_STYLES.map((d) => d.id);

export const TEMPLATES = [
  {
    id: 'articulo',
    name: 'Artículo',
    description: 'Estructura editorial completa para artículos y ensayos del blog.',
    targetType: 'DEV_BLOG',
    targetLabel: 'Solo blog',
    theme: 'lavanda',
    toc: true,
    frozen_template: BLOG_FROZEN_TEMPLATE,
    blocks: [
      { block_type: 'HEADING', order_index: 0, content_payload: { level: 2, text: 'Introducción' } },
      { block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: '' } },
      { block_type: 'SECTION', order_index: 2, content_payload: { title: 'Desarrollo', text: '' } },
      { block_type: 'QUOTE', order_index: 3, content_payload: { text: '', author: '' } },
      { block_type: 'SECTION', order_index: 4, content_payload: { title: 'Conclusión', text: '' } },
    ],
  },
  {
    id: 'tutorial-codigo',
    name: 'Tutorial con código',
    description: 'Guía paso a paso con bloques de código listos para documentación técnica.',
    targetType: 'DEV_BLOG',
    targetLabel: 'Solo blog',
    theme: 'oceano',
    toc: true,
    frozen_template: BLOG_FROZEN_TEMPLATE,
    blocks: [
      { block_type: 'HEADING', order_index: 0, content_payload: { level: 2, text: 'Qué vas a lograr' } },
      { block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: '' } },
      { block_type: 'SECTION', order_index: 2, content_payload: { title: 'Paso 1', text: '' } },
      { block_type: 'CODE', order_index: 3, content_payload: { language: 'python', code: '' } },
      { block_type: 'SECTION', order_index: 4, content_payload: { title: 'Paso 2', text: '' } },
      { block_type: 'CODE', order_index: 5, content_payload: { language: 'python', code: '' } },
    ],
  },
  {
    id: 'seccion-landing',
    name: 'Sección de landing',
    description: 'Bloque visual con encabezado, texto descriptivo e imagen para la landing.',
    targetType: 'LANDING_PAGE',
    targetLabel: 'Solo landing',
    theme: 'lavanda',
    toc: false,
    frozen_template: {},
    blocks: [
      { block_type: 'HEADING', order_index: 0, content_payload: { level: 2, text: '' } },
      { block_type: 'PARAGRAPH', order_index: 1, content_payload: { text: '' } },
      { block_type: 'IMAGE', order_index: 2, content_payload: { url: '', caption: '' } },
    ],
  },
  {
    id: 'en-blanco',
    name: 'En blanco',
    description: 'Lienzo vacío para construir cualquier estructura desde cero.',
    targetType: 'BOTH',
    targetLabel: 'Blog y landing',
    theme: 'lavanda',
    toc: false,
    frozen_template: {},
    blocks: [],
  },
];
