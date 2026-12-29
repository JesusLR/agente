# Colibrí Assistant — v0.1.0

Asistente móvil independiente para Joyería Colibrí. Proyecto Android en Capacitor 7, HTML, Bootstrap 5 y JavaScript modular (Vite). No modifica ni necesita acceso al proyecto `punto_de_venta` para funcionar en demostración.

## Qué incluye

- Inicio de sesión: modo demo sin credenciales o modo API con usuario/contraseña.
- Dashboard: ventas de hoy, ganancia bruta, saldos por cobrar, stock bajo, ventas recientes y tendencia de 7 días.
- Agente: chat con sugerencias y respuestas por reglas en demo; en modo API, delega la conversación al backend.
- Ventas y ganancias: periodos predefinidos, filtros por fechas, gráfico y detalle.
- Inventario: buscador, filtro de stock mínimo y productos sin venta en 30/60/90 días.
- Cobranza: saldos, vencimientos, borradores de recordatorios editables y copia manual.
- Reportes: ventas, ganancias, existencias y cobranza; vista previa y exportación CSV (descarga web o compartir archivo en Android).
- Ajustes: conexión, cierre de sesión y descripción de privacidad.

**El modo demo no usa IA real.** Sus datos y respuestas son ficticios. No envía WhatsApp, no registra pagos ni ventas y no cambia existencias. El modo API requiere que Laravel implemente el contrato de integración en [docs/API-LARAVEL.md](docs/API-LARAVEL.md).

## 1. Probar en tu computadora (Windows, sin Android Studio)

Instala Node.js 22 LTS y Git; puedes utilizar VS Code o Laragon como editor/terminal.
Descomprime el ZIP y abre la carpeta `colibri-assistant` (la que contiene `package.json`).

En la terminal:

```bash
npm ci
npm run dev
```

Abre la dirección que aparece (normalmente http://localhost:5173). Elige **Demostración → Entrar a la demostración**.

Para comprobar la versión de producción:

```bash
npm test
npm run build
npm run preview
```

Vite empaqueta Bootstrap, el código y las dependencias en `dist/`. No hay CDN en tiempo de ejecución. El modo demo funciona sin acceso a internet una vez instalada la aplicación Android.

## 2. Compilar la APK en GitHub Actions (sin Android Studio)

El proyecto Android nativo de Capacitor ya está incluido. No necesitas instalar JDK, Gradle ni Android SDK en tu PC si usas GitHub Actions.

1. Crea un repositorio vacío **privado** en GitHub, por ejemplo `colibri-assistant`. No agregues README al crearlo si utilizarás los comandos siguientes.
2. Descomprime el ZIP. En VS Code, abre la carpeta que contiene `package.json`. Asegúrate de incluir las carpetas ocultas, especialmente `.github/workflows/`.
3. Ejecuta en esa carpeta (sustituye TU_USUARIO):

```bash
git init
git add .
git commit -m "Proyecto inicial Colibri Assistant"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/colibri-assistant.git
git push -u origin main
```

4. En GitHub entra al repositorio → **Actions** → **Compilar APK de prueba**. El push a main dispara el trabajo automáticamente. También puedes seleccionar **Run workflow** → **Run workflow** para lanzarlo manualmente.
5. Espera el resultado verde. Abre la ejecución y, en la sección **Artifacts**, descarga el paquete **Colibri-Assistant-debug**.
6. Descomprime ese paquete y encontrarás `Colibri-Assistant-debug.apk` y su SHA-256.
7. Transfiere la APK a tu teléfono Android y ábrela. Si Android pregunta, permite temporalmente instalar aplicaciones de esa fuente de confianza; revoca ese permiso después.

La compilación utiliza Node 22, JDK 21, Gradle Wrapper 8.11.1 y Android SDK 35. Android mínimo: API 23 (Android 6), aunque se recomienda un Android con WebView actualizado. El repositorio no contiene secretos ni credenciales. El artefacto se conserva 14 días en GitHub, sujeto a tu cuenta y permisos.

### APK de desarrollo vs. producción

La APK del workflow es **debug**, firmada con la clave de prueba creada por Gradle. No se recomienda distribuirla como versión comercial. Una compilación en otro runner puede generar una clave diferente; si Android no permite actualizarla por firma incompatible, desinstala la versión de prueba anterior y vuelve a instalar (se pierden sus preferencias locales). Para distribución estable, agrega una clave de firma propia y un workflow release seguro.

## 3. Conectar a tu Laravel (cuando exista la API)

1. En la pantalla de inicio, selecciona **Mi servidor**.
2. Introduce la URL base HTTPS de tu API, por ejemplo `https://tudominio.mx/api/mobile` (ejemplo, no un servicio real).
3. Inicia sesión con una cuenta autorizada de tu punto de venta.
4. La aplicación utiliza autenticación Bearer. **No** se conecta directamente a MySQL.
5. Para cambiar la dirección, entra a Ajustes y presiona Cambiar; se cierra la sesión y vuelves a la pantalla de conexión.

Las rutas, ejemplos JSON, CORS y reglas de autorización están documentados en `docs/API-LARAVEL.md`. No se ejecutaron cambios contra el sistema de joyería. Ajusta los servicios de Laravel a tus modelos, permisos y definiciones contables reales antes de utilizar datos de producción.

## 4. Recursos y diseño

- El teléfono muestra la interfaz; no descarga modelos de IA.
- Sin servicio persistente en segundo plano, sin rastreo ni Firebase en esta primera versión.
- Sin claves de OpenAI/OpenWA en la APK.
- Solo incluye plugins nativos Filesystem y Share para exportar reportes.
- El token de sesión se guarda en memoria y se elimina al cerrar sesión o finalizar el proceso. Mantener la app en segundo plano no equivale a cerrar sesión.
- Solo se persisten modo y URL de conexión. Los CSV compartidos se crean en la caché privada de la aplicación; el archivo compartido puede quedar también en el destino elegido. Borrar datos/caché elimina los archivos locales.
- No se ha medido el tamaño de la APK, memoria RAM ni batería en un teléfono.

## 5. Automatización futura

La APK ofrece consultas a petición. Los reportes diarios automáticos, alertas push, recordatorios programados y llamadas a OpenAI/OpenWA se deben ejecutar en el servidor (Laravel Scheduler / Jobs / Queue y FCM si lo deseas). La APK no permanece ejecutándose para monitorear el negocio. Para automatizar reportes, el backend puede ejecutar diariamente los mismos servicios de ventas/ganancias y conservar el resultado; no hace falta llamar a la IA para sumar o detectar umbrales.

## 6. Estructura

```
colibri-assistant/
  .github/workflows/android.yml
  android/                 # Plataforma nativa, Gradle Wrapper, manifiesto e icono
  docs/API-LARAVEL.md      # Contrato para integración
  tests/demo.test.js       # Pruebas Node
  www/
    index.html
    css/app.css
    js/
      main.js             # Renderizado, componentes y navegación
      api.js              # Cliente REST y configuración
      demo.js             # Datos ficticios y respuestas del agente
      utils.js            # Fechas, moneda, sanitización y CSV
  capacitor.config.json
  vite.config.js
  package.json
  package-lock.json
```

## 7. Solución rápida de problemas

| Situación | Revisión |
|---|---|
| Actions no muestra el workflow | Comprueba que `.github/workflows/android.yml` se subió y Actions está habilitado. |
| Falla npm ci | Usa Node 22 o superior y conserva package-lock.json sin alterarlo manualmente. |
| Falla Gradle | Revisa los logs de Android SDK, Java y dependencias. No requiere Android Studio. |
| Login API no conecta | Comprueba HTTPS válido, URL, CORS para https://localhost, credenciales y endpoint login. |
| Error 401/403 | Vuelve a iniciar sesión; verifica los permisos del usuario y las políticas Laravel. |
| Reporte incompatible | Comprueba el JSON devuelto y los tipos de columnas/filas en el contrato. |
| No aparece el instalador APK | Extrae el archivo APK del ZIP de Artifacts; revisa la versión de Android y el permiso de instalación. |

## Verificación realizada

- Se instalaron las dependencias fijadas, se ejecutaron cinco pruebas automatizadas y se compiló el frontend.
- Se generó y sincronizó el proyecto Android con Capacitor.
- Se verificó el frontend compilado con Chromium: login demo, dashboard móvil y escritorio, chat, filtro de stock bajo, recordatorio, exportación CSV, ganancias y cierre de sesión.
- El workflow está incluido; no se ha ejecutado en un repositorio GitHub ni se ha compilado el APK final porque este entorno no dispone del Android SDK.
- No se ha realizado conexión al punto de venta real.
