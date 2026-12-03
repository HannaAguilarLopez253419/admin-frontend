import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  IconDashboard,
  IconGlobe,
  IconLogout,
  IconMedia,
  IconMoon,
  IconPosts,
  IconStats,
  IconSun,
  IconTemplates,
} from './Icons';
import { useAuth } from '../context/AuthContext';
import { useUnsaved } from '../context/UnsavedContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: IconDashboard, end: true },
  { to: '/entradas', label: 'Entradas', icon: IconPosts },
  { to: '/landing', label: 'Mi Landing', icon: IconGlobe },
  { to: '/plantillas', label: 'Plantillas', icon: IconTemplates },
  { to: '/estadisticas', label: 'Estadísticas', icon: IconStats },
  { to: '/medios', label: 'Medios', icon: IconMedia },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { confirmIfDirty } = useUnsaved();
  const location = useLocation();
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('cms_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('cms_theme', theme);
    } catch {
      // Ignorar
    }
  }, [theme]);

  const initials = (user?.full_name || user?.email || 'U')
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const headerInfo = (() => {
    const p = location.pathname;
    if (p === '/') {
      return {
        title: `Hola, ${user?.full_name || 'Hanna'}`,
        subtitle: 'Administra tu blog y tu landing desde un solo lugar.',
      };
    }
    if (p.startsWith('/entradas/')) {
      return { title: 'Editor de entrada', subtitle: 'Edición de bloques y publicación.' };
    }
    if (p.startsWith('/entradas')) {
      return { title: 'Entradas', subtitle: 'Crea, edita, publica o despublica contenido.' };
    }
    if (p.startsWith('/landing')) {
      return { title: 'Mi Landing', subtitle: 'Actualiza la información de tu landing sin mezclarla con el blog.' };
    }
    if (p.startsWith('/plantillas')) {
      return { title: 'Plantillas', subtitle: 'Estructuras predefinidas para tus entradas.' };
    }
    if (p.startsWith('/estadisticas')) {
      return { title: 'Estadísticas', subtitle: 'Visitas y métricas reales de tus sitios.' };
    }
    if (p.startsWith('/medios')) {
      return { title: 'Medios', subtitle: 'Imágenes subidas y sincronizadas con GitHub.' };
    }
    return { title: 'CMS Admin', subtitle: '' };
  })();

  return (
    <div className="app-outer">
      <div className="app-shell">
        <aside className="sidebar" aria-label="Navegación principal">
          <div>
            <div className="brand">
              <div className="brand-mark">C</div>
              <span className="brand-name">CMS Admin</span>
            </div>

            <nav className="nav-list">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={(e) => {
                      if (!confirmIfDirty()) e.preventDefault();
                    }}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="sidebar-footer">
            <div className="theme-switch" role="group" aria-label="Tema de la interfaz">
              <button
                type="button"
                className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => setTheme('light')}
                aria-label="Modo claro"
                title="Modo claro"
              >
                <IconSun />
              </button>
              <button
                type="button"
                className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => setTheme('dark')}
                aria-label="Modo oscuro"
                title="Modo oscuro"
              >
                <IconMoon />
              </button>
            </div>

            <button
              type="button"
              className="btn-logout"
              onClick={() => {
                if (confirmIfDirty()) logout('');
              }}
            >
              <IconLogout size={18} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </aside>

        <main className="main-area">
          <header className="topbar">
            <div>
              <h1 className="page-title">{headerInfo.title}</h1>
              {headerInfo.subtitle && <p className="page-subtitle">{headerInfo.subtitle}</p>}
            </div>

            <div className="user-chip">
              <div className="user-avatar" aria-hidden="true">
                {initials}
              </div>
              <div>
                <div className="user-name">{user?.full_name || 'Administradora'}</div>
                <div className="user-email">{user?.email}</div>
              </div>
            </div>
          </header>

          <Outlet />
        </main>
      </div>
    </div>
  );
}
