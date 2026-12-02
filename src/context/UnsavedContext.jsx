import React, { createContext, useCallback, useContext, useState } from 'react';

const UnsavedContext = createContext(null);

export function UnsavedProvider({ children }) {
  const [isDirty, setIsDirty] = useState(false);

  const confirmIfDirty = useCallback(() => {
    if (!isDirty) return true;
    return window.confirm('Tienes cambios sin guardar. ¿Seguro que deseas salir?');
  }, [isDirty]);

  return (
    <UnsavedContext.Provider value={{ isDirty, setIsDirty, confirmIfDirty }}>
      {children}
    </UnsavedContext.Provider>
  );
}

export function useUnsaved() {
  const ctx = useContext(UnsavedContext);
  if (!ctx) throw new Error('useUnsaved debe usarse dentro de UnsavedProvider');
  return ctx;
}
