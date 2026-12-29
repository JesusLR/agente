# Contrato API REST — propuesta para Laravel

Esta documentación **no modifica** el sistema existente. Implementa estas rutas cuando estés listo para conectar `punto_de_venta`. Se usa una URL base que ya incluye el prefijo `/api/mobile`, configurable desde la APK. No agregues el prefijo dos veces.

## Seguridad y acceso

- HTTPS con certificado válido; no permitas HTTP ni certificados autofirmados en producción.
- Utiliza Laravel Sanctum compatible con tu versión real de Laravel (o una autenticación equivalente de tokens). Aplica `auth:sanctum` y políticas/permisos a todas las rutas excepto login; agrega rate limiting a login y agente.
- Login verifica credenciales y autorización de acceso móvil, crea un token por dispositivo y devuelve el token una sola vez. Configura expiración y revocación. Logout revoca **el token actual**, no los de otros dispositivos.
- Respeta el ámbito de negocio, sucursal y usuario autenticado. No aceptes IDs de negocio enviados por el agente sin validar pertenencia.
- Para el navegador y Capacitor, configura CORS: origen de Android `https://localhost` y, solo en desarrollo, `http://localhost:5173`, `http://localhost:4173`. Permite métodos GET/POST/OPTIONS y cabeceras Authorization, Accept y Content-Type en las rutas API. No necesitas cookies (credentials omit).
- Devuelve JSON directamente, no envuelvas las respuestas en `{data:...}` salvo que adaptes el cliente. Usa 401, 403, 422, 429 y 5xx en errores. Responde 204 en logout si no hay cuerpo. Evita exponer trazas.
- El agente no debe ejecutar SQL libre ni aceptar instrucciones de sistema enviadas por el usuario. Define herramientas permitidas, valida parámetros/fechas/límites por servidor y registra las acciones. En modo real, el backend decide si utiliza IA. Nunca incluyas secretos de OpenAI/OpenWA en respuestas o APK.
- Cobranza: solo preparar mensajes bajo autorización; no enviar ni modificar registros desde este contrato.
- Ganancias: el demo muestra ganancias brutas (ventas - costo de mercancías). En producción conserva el cálculo contable oficial de tu sistema y documenta cualquier diferencia. Fechas y vencimientos deben corresponder a la zona horaria del negocio.

## Rutas

| Método | Ruta relativa | Entrada | Resultado |
|---|---|---|---|
| POST | /login | email, password, device_name | token y user |
| POST | /logout | — | 204 |
| GET | /dashboard | — | métricas, serie 7 días, top productos y ventas recientes |
| GET | /ventas | from, to | ventas, costos, ganancias, serie y detalle |
| GET | /inventario | days = 30/60/90 | array de productos con alertas |
| GET | /cobranza | — | array de apartados |
| POST | /cobranza/recordatorios | id de apartado | borrador de mensaje |
| POST | /agente/chat | message, history | reply y action opcional |
| POST | /reportes | type, from, to | title, columns, rows |

Todas salvo login usan `Authorization: Bearer <token>`. Envía `Accept: application/json` y, para cuerpos JSON, `Content-Type: application/json`. Los importes numéricos están en MXN; las fechas son YYYY-MM-DD. Si no existen registros, devuelve arrays vacíos y métricas 0 donde corresponda.

### POST login

Entrada:
```json
{"email":"usuario@example.com","password":"<contraseña>","device_name":"Colibrí Assistant"}
```
Respuesta:
```json
{"token":"<token-personal-sanctum>","user":{"id":12,"name":"Jesús","email":"usuario@example.com"}}
```

### GET dashboard
```json
{
  "todaySales":3450,"todayProfit":1280,"todayCount":2,
  "weekSales":8500,"previousWeekSales":7500,
  "series":[{"date":"2026-12-29","total":3450}],
  "pendingBalance":4500,"pendingCount":5,"overdueCount":3,
  "lowStockCount":2,"slowMovingCount":1,
  "bestSellers":[{"id":1,"name":"Cadena Cartier 14K","quantity":1,"total":2850}],
  "recentSales":[{"id":1,"folio":"V-001","date":"2026-12-29","productId":1,"product":"Cadena Cartier 14K","quantity":1,"total":2850,"cost":1790}]
}
```
El ejemplo omite otras fechas y filas para brevedad. Devuelve los 7 días de la semana en orden cronológico, incluyendo ceros. Comparación con los 7 días inmediatamente anteriores.

### GET ventas?from=2026-12-23&to=2026-12-29

Incluye todos los días del rango, incluso si no hay ventas. El cliente espera partidas de venta (no tickets agrupados). El límite propuesto es 366 días. Limita también resultados en el backend para evitar respuestas enormes; si necesitas paginación, adapta el cliente y mantén los totales agregados.

```json
{
  "from":"2026-12-23","to":"2026-12-29",
  "total":2850,"cost":1790,"profit":1060,"count":1,
  "series":[{"date":"2026-12-29","total":2850}],
  "bestSellers":[{"id":1,"name":"Cadena Cartier 14K","quantity":1,"total":2850}],
  "items":[{"id":1,"folio":"V-001","date":"2026-12-29","productId":1,"product":"Cadena Cartier 14K","quantity":1,"total":2850,"cost":1790}]
}
```

### GET inventario?days=60

`lowStock` significa existencia <= mínimo. `slowMoving` significa ninguna venta en más días que el umbral solicitado o ninguna venta registrada. Usa el historial real y define si productos recién dados de alta deben excluirse.

```json
[
  {"id":1,"name":"Cadena Cartier 14K","sku":"COL-001","category":"Cadenas","stock":3,"minStock":4,"price":2850,"cost":1790,"lastSale":"2026-12-29","lowStock":true,"slowMoving":false}
]
```
`lastSale` puede ser null.

### GET cobranza

Solo apartados activos con saldo > 0 y permitidos para el usuario. `overdue` es verdadero cuando la fecha límite de abono ya pasó, según las reglas del negocio.

```json
[
  {"id":1,"customer":"Cliente demo","reference":"AP-1032","balance":1450,"dueDate":"2026-12-21","overdue":true}
]
```

### POST cobranza/recordatorios
Entrada:
```json
{"id":1}
```
El ID proviene de la lista de cobranza y puede transmitirse como cadena. Autoriza el registro y devuelve solo el borrador, sin enviar WhatsApp:
```json
{"message":"Hola, te recordamos que tu apartado AP-1032 tiene un saldo pendiente de $1,450. ¡Gracias por tu preferencia!"}
```

### POST agente/chat

Entrada:
```json
{"message":"¿Cuánto vendí hoy?","history":[{"role":"user","content":"Hola"},{"role":"assistant","content":"¿Qué quieres consultar?"}]}
```
La aplicación envía hasta las últimas 12 intervenciones más el mensaje nuevo (máx. 500 caracteres desde el input). Limita y valida de nuevo en el backend, no confíes en el historial como instrucciones privilegiadas.

Respuesta:
```json
{"reply":"Hoy registraste $3,450 en ventas.","action":"ventas"}
```
`action` es opcional; valores permitidos: dashboard, agente, ventas, ganancias, inventario, cobranza, reportes, ajustes. La acción solo navega a una pantalla, no ejecuta operaciones. El agente puede utilizar herramientas autorizadas como consultarVentas, consultarGanancias, obtenerStockBajo, consultarApartados y generarReportes. Las cifras siempre deben provenir de los servicios reales. La IA no calcula los totales por su cuenta.

### POST reportes

Entrada:
```json
{"type":"ventas","from":"2026-12-23","to":"2026-12-29"}
```
Tipos: ventas, ganancias, inventario, cobranza. Los últimos dos muestran estado actual e ignoran fechas. Devuelve una matriz de celdas simples (strings o números) con el mismo número de columnas por fila. El móvil genera CSV UTF-8 con BOM y protege fórmulas en campos de texto. Evita datos personales innecesarios.

```json
{
  "title":"Reporte de ventas",
  "columns":["Fecha","Folio","Producto","Cantidad","Importe MXN"],
  "rows":[["2026-12-29","V-001","Cadena Cartier 14K",1,2850]]
}
```

## Plan de integración sugerido

1. Revisar la versión de Laravel del POS, sus modelos, controladores, servicios y permisos. No cambiar las reglas de negocio.
2. Crear controladores API en un namespace independiente y reusar/extraer servicios existentes manteniendo compatibilidad con la interfaz web.
3. Implementar login/logout, luego dashboard y ventas. Probar en Postman con datos no productivos.
4. Agregar inventario, cobranza, reportes y agentes, verificando cifras contra el sistema actual.
5. Configurar HTTPS, CORS, rate limiting, logs y expiración de tokens.
6. Probar primero con entorno staging, luego con una cuenta de permisos mínimos.

Ninguna base de datos adicional es requerida inicialmente. No agregues migraciones al POS sin revisar sus necesidades; Sanctum puede necesitar su propia tabla de tokens y la integración del agente puede necesitar historial o bitácoras según tu diseño.
