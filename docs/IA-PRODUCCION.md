# Análisis sin servicios de IA de pago

Usa Colibri-Analisis-Local.zip en el punto de venta con la API de Colibrí ya instalada. No requiere claves de IA, paquetes adicionales ni migraciones.

1. Respalda routes/api.php y config/colibri.php en /var/www/punto_venta. Si hay cambios propios en esos archivos, conserva tus cambios al integrar la actualización. Sube los seis archivos del ZIP a las rutas correspondientes, fuera de public. El acceso a GET analisis debe quedar dentro de ColibriAccess.
2. Si instalaste la versión anterior elimina COLIBRI_OPENAI_KEY y COLIBRI_OPENAI_MODEL de tu .env. Mantén COLIBRI_EMAIL y COLIBRI_PASSWORD_HASH.
3. En la raíz del proyecto ejecuta php artisan config:clear y php artisan route:clear. Comprueba con php artisan route:list --path=api/colibri/analisis que solo existe GET|HEAD analisis. Si usas caché de configuración, regénérala con php artisan config:cache.
4. Actualiza la web de Colibri-Assistant o genera una nueva APK. En Agente elige Joyería o Servidores. El chat de análisis usa reglas en el dispositivo y las cifras visibles. Las consultas básicas de versiones anteriores se resuelven en tu servidor.

El periodo incluye hoy incompleto. El flujo neto suma cobros directos, abonos e ingresos manuales y resta egresos. Los márgenes usan costos actuales. El capital sin rotación excluye artículos sin código o con menos de 90 días de antigüedad. El monitor muestra la última comprobación de MySQL.
