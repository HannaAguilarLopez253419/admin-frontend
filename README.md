# CMS Admin (`cms-admin`)

Panel de administración personal en **React 18 + Vite + React Router v6** para publicar entradas con bloques, subir imágenes y consultar estadísticas reales de mi blog y mi landing (`HannaLanding`) en GitHub Pages, consumiendo exclusivamente la API `cms-api`.

---

## Desarrollo local

```bash
npm install
# En Linux / macOS:
cp .env.example .env
# En Windows:
copy .env.example .env

npm run dev
```

Abre `http://localhost:5173`.

### Variables de entorno
- `VITE_API_URL`: URL base de `cms-api` con `/api/v1` al final y sin diagonal final (por defecto `http://localhost:8080/api/v1`).

---

## Despliegue en Vercel

1. **Subir a GitHub**: sube este repositorio a GitHub (`.gitignore` ya excluye `node_modules`, `dist` y `.env`).
2. **Importar en Vercel**:
   - Ve a **Add New → Project** e importa el repositorio.
   - **Framework Preset**: `Vite` (se detecta automáticamente).
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - El archivo `vercel.json` ya incluye `{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}` para que todas las rutas funcionen al recargar.
3. **Configurar variable de entorno en Vercel**:
   - En **Settings → Environment Variables**, agrega:
     ```dotenv
     VITE_API_URL=https://TU-DOMINIO-API/api/v1
     ```
   - **Importante:** la API debe responder por **HTTPS**; de lo contrario, el navegador bloqueará las peticiones desde Vercel (Mixed Content).
   - Si cambias `VITE_API_URL` después de desplegar, ejecuta un **Redeploy** en Vercel para que se incorpore en el build.
4. **Autorizar CORS en AWS EC2 (`cms-api`)**:
   - En el archivo `.env` de `~/apps/cms-api` en tu EC2, agrega tu URL exacta de producción de Vercel y `http://localhost:5173` a `FRONTEND_ORIGINS` (separadas por coma y sin `/` al final):
     ```dotenv
     FRONTEND_ORIGINS=http://localhost:5173,https://tu-admin.vercel.app
     ```
     *(Nota: `cms-api` también permite subdominios `*.vercel.app` por expresión regular, pero se recomienda mantener `FRONTEND_ORIGINS` actualizado con el dominio de producción).*
   - Reinicia `cms-api` en la EC2:
     ```bash
     cd ~/apps/cms-api
     docker compose -f docker-compose.ec2.yml up -d cms-api
     ```
