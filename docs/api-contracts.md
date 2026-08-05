# Contratos de la API

Este documento define el contrato REST mínimo del MVP. No implementa la API. El contrato mantiene separadas las responsabilidades de Angular, Node, PostgreSQL, S3, el worker Python y React Viewer.

## 1. Convenciones generales

### URL base

La URL base propuesta para el MVP es:

```text
/api/v1
```

Ejemplo local: `http://localhost:<node-port>/api/v1`.

### Formato y nombres

- Las peticiones y respuestas usan `application/json`, salvo la subida directa del archivo a S3.
- Las propiedades JSON utilizan `camelCase`.
- Las fechas usan ISO 8601 en UTC, por ejemplo `2026-08-05T10:30:00Z`.
- Los identificadores son UUID representados como strings.
- Los archivos pesados no pasan por Node ni se almacenan en PostgreSQL; Angular los sube directamente a S3.
- Node valida los payloads de entrada mediante Zod.
- La respuesta correcta utiliza el código HTTP más específico posible.

### Códigos HTTP

- `200 OK`: consulta o acción completada.
- `201 Created`: recurso creado.
- `400 Bad Request`: petición inválida o subida no confirmada.
- `404 Not Found`: recurso inexistente.
- `409 Conflict`: operación incompatible con el estado actual.
- `422 Unprocessable Entity`: datos con formato válido pero no aceptables para el MVP.
- `500 Internal Server Error`: error no controlado.

### Formato común de error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": []
  }
}
```

`details` es un array de objetos opcionalmente detallados, por ejemplo:

```json
[
  { "field": "name", "message": "Required" }
]
```

### Versionado

La API utilizará el prefijo `/api/v1`. Los cambios incompatibles requerirán una nueva versión. No se define todavía una versión posterior.

## 2. Estados del job

| Estado | Significado | Quién puede establecerlo |
|---|---|---|
| `PENDING` | El job está creado y preparado para ser recogido. | Node al crear el job. |
| `PROCESSING` | El worker ha comenzado el procesamiento. | Worker mediante el endpoint interno de Node. |
| `COMPLETED` | El procesamiento terminó y los resultados están registrados. | Worker comunica el resultado; Node persiste el estado. |
| `FAILED` | El procesamiento terminó con error. | Worker comunica el error; Node persiste el estado. |

### Transiciones permitidas

```text
PENDING → PROCESSING
PROCESSING → COMPLETED
PROCESSING → FAILED
```

### Transiciones no permitidas

- `PENDING → COMPLETED`.
- `PENDING → FAILED`.
- `PROCESSING → PENDING`.
- `COMPLETED → PROCESSING`.
- `COMPLETED → FAILED`.
- `FAILED → PROCESSING`.
- Cualquier transición desde `COMPLETED` o `FAILED`.

Angular solo consulta estados. No puede cambiarlos directamente.

## 3. Recursos principales

### `Project`

Representa un proyecto BIM que agrupa archivos y jobs.

| Propiedad | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `id` | string UUID | respuesta | Identificador del proyecto. |
| `name` | string | sí al crear | Nombre del proyecto. |
| `createdAt` | string fecha | respuesta | Fecha de creación. |
| `updatedAt` | string fecha | respuesta | Fecha de actualización. |
| `files` | `FileAsset[]` | respuesta | Archivos registrados, si se solicitan. |
| `jobs` | `ProcessingJob[]` | respuesta | Jobs del proyecto, si se solicitan. |

### `FileAsset`

Representa los metadatos y la referencia S3 de un archivo asociado al proyecto.

| Propiedad | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `id` | string UUID | respuesta | Identificador del archivo. |
| `projectId` | string UUID | sí | Proyecto asociado. |
| `kind` | `IFC` \| `POINT_CLOUD` | sí | Tipo lógico del archivo subido. |
| `fileName` | string | sí | Nombre original. |
| `contentType` | string | sí | Tipo MIME declarado. |
| `sizeBytes` | integer | opcional | Tamaño declarado o confirmado. |
| `s3Key` | string | respuesta | Referencia interna al objeto S3. |
| `uploadConfirmed` | boolean | respuesta | Indica si Node confirmó la subida. |
| `createdAt` | string fecha | respuesta | Fecha de registro. |

Los valores de `kind` del MVP corresponden al IFC original y a la nube LAS/LAZ original. Los resultados derivados usan `ProcessingResult`.

### `ProcessingJob`

Representa una ejecución del procesamiento geométrico de un proyecto.

| Propiedad | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `id` | string UUID | respuesta | Identificador del job. |
| `projectId` | string UUID | sí | Proyecto asociado. |
| `status` | `PENDING` \| `PROCESSING` \| `COMPLETED` \| `FAILED` | respuesta | Estado actual. |
| `inputFileIds` | string UUID[] | sí | IFC y nube LAS/LAZ confirmados. |
| `tolerances` | object | sí | Tolerancias utilizadas. |
| `error` | object | opcional | Error de procesamiento, si existe. |
| `createdAt` | string fecha | respuesta | Fecha de creación. |
| `startedAt` | string fecha | opcional | Inicio del procesamiento. |
| `completedAt` | string fecha | opcional | Finalización del procesamiento. |

`tolerances` contiene las tolerancias básicas definidas para clasificar desviaciones. Sus unidades y valores por defecto deberán coincidir con el dataset controlado del MVP.

### `ProcessingMetrics`

Contiene las métricas finales calculadas por el worker.

| Propiedad | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `jobId` | string UUID | sí | Job al que pertenecen las métricas. |
| `totalPoints` | integer | sí | Puntos evaluados. |
| `withinTolerance` | integer | sí | Puntos dentro de tolerancia. |
| `outsideTolerance` | integer | sí | Puntos fuera de tolerancia. |
| `meanDeviation` | number | sí | Desviación media. |
| `maxDeviation` | number | sí | Desviación máxima. |
| `computedAt` | string fecha | sí | Fecha de cálculo. |

### `ProcessingResult`

Representa un archivo o recurso derivado disponible después del procesamiento.

| Propiedad | Tipo | Obligatorio | Descripción |
|---|---|---:|---|
| `id` | string UUID | respuesta | Identificador del resultado. |
| `jobId` | string UUID | sí | Job que lo generó. |
| `kind` | `FRAGMENTS` \| `POTREE_DATASET` \| `COLORED_POINT_CLOUD` \| `REFERENCE_POINT_CLOUD` | sí | Tipo de resultado. |
| `s3Key` | string | sí | Referencia interna en S3. |
| `accessUrl` | string | respuesta | URL de acceso generada para el visor. |
| `createdAt` | string fecha | respuesta | Fecha de creación. |

Relaciones: un `Project` tiene muchos `FileAsset` y `ProcessingJob`; un `ProcessingJob` pertenece a un `Project`, usa archivos confirmados, puede tener unas `ProcessingMetrics` y genera varios `ProcessingResult`.

## 4. Proyectos

### `POST /api/v1/projects`

Crea un proyecto vacío.

Request:

```json
{ "name": "Demo BIM 01" }
```

Response `201`:

```json
{
  "data": {
    "id": "11111111-1111-1111-1111-111111111111",
    "name": "Demo BIM 01",
    "createdAt": "2026-08-05T10:00:00Z",
    "updatedAt": "2026-08-05T10:00:00Z"
  }
}
```

Errores previsibles: `VALIDATION_ERROR`, `INTERNAL_ERROR`.

### `GET /api/v1/projects`

Lista proyectos.

Response `200`:

```json
{ "data": [{ "id": "11111111-1111-1111-1111-111111111111", "name": "Demo BIM 01", "createdAt": "2026-08-05T10:00:00Z", "updatedAt": "2026-08-05T10:00:00Z" }] }
```

Error previsible: `INTERNAL_ERROR`.

### `GET /api/v1/projects/:projectId`

Obtiene un proyecto con sus archivos y jobs registrados.

Response `200`:

```json
{ "data": { "id": "11111111-1111-1111-1111-111111111111", "name": "Demo BIM 01", "files": [], "jobs": [], "createdAt": "2026-08-05T10:00:00Z", "updatedAt": "2026-08-05T10:00:00Z" } }
```

Errores previsibles: `NOT_FOUND`, `INTERNAL_ERROR`.

## 5. Subidas directas a S3

### `POST /api/v1/projects/:projectId/uploads/presign`

Solicita a Node una URL prefirmada. Node no recibe el archivo. Angular utilizará la URL para subir directamente a S3.

Request:

```json
{ "kind": "IFC", "fileName": "modelo.ifc", "contentType": "application/octet-stream", "sizeBytes": 1200000 }
```

Response `201`:

```json
{ "data": { "fileId": "22222222-2222-2222-2222-222222222222", "uploadUrl": "https://s3.example/upload", "s3Key": "projects/111.../inputs/modelo.ifc", "expiresInSeconds": 900 } }
```

Errores previsibles: `VALIDATION_ERROR`, `NOT_FOUND`, `INTERNAL_ERROR`.

### `POST /api/v1/projects/:projectId/uploads/confirm`

Confirma que Angular ha completado la subida directa a S3. Node valida la existencia del objeto y almacena en PostgreSQL sus metadatos y referencia S3.

Request:

```json
{ "fileId": "22222222-2222-2222-2222-222222222222", "etag": "demo-etag" }
```

Response `200`:

```json
{ "data": { "fileId": "22222222-2222-2222-2222-222222222222", "uploadConfirmed": true } }
```

Errores previsibles: `VALIDATION_ERROR`, `NOT_FOUND`, `UPLOAD_NOT_CONFIRMED`, `CONFLICT`.

PostgreSQL almacena únicamente metadatos y referencias; el IFC y el LAS/LAZ permanecen en S3.

## 6. Procesamiento

### `POST /api/v1/projects/:projectId/jobs`

Crea un job después de que estén confirmados el IFC y el LAS/LAZ. El job necesita ambos archivos y las tolerancias básicas. Se crea con estado `PENDING`.

Request:

```json
{
  "ifcFileId": "22222222-2222-2222-2222-222222222222",
  "pointCloudFileId": "33333333-3333-3333-3333-333333333333",
  "tolerances": { "warning": 0.02, "error": 0.05 }
}
```

Response `201`:

```json
{ "data": { "id": "44444444-4444-4444-4444-444444444444", "projectId": "11111111-1111-1111-1111-111111111111", "status": "PENDING", "tolerances": { "warning": 0.02, "error": 0.05 }, "createdAt": "2026-08-05T10:05:00Z" } }
```

Errores previsibles: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `UPLOAD_NOT_CONFIRMED`, `INTERNAL_ERROR`.

### `GET /api/v1/jobs/:jobId`

Obtiene el job completo y, si ya están disponibles, sus métricas y resultados.

Response `200`:

```json
{ "data": { "id": "44444444-4444-4444-4444-444444444444", "projectId": "11111111-1111-1111-1111-111111111111", "status": "COMPLETED", "tolerances": { "warning": 0.02, "error": 0.05 }, "metrics": { "totalPoints": 1000, "withinTolerance": 920, "outsideTolerance": 80, "meanDeviation": 0.018, "maxDeviation": 0.09 }, "results": [], "createdAt": "2026-08-05T10:05:00Z", "completedAt": "2026-08-05T10:08:00Z" } }
```

Errores previsibles: `NOT_FOUND`, `INTERNAL_ERROR`.

### `GET /api/v1/jobs/:jobId/status`

Devuelve el estado mínimo que Angular necesita para realizar polling.

Response `200`:

```json
{ "data": { "jobId": "44444444-4444-4444-4444-444444444444", "status": "PROCESSING", "updatedAt": "2026-08-05T10:06:00Z" } }
```

Angular continúa consultando mientras el estado sea `PENDING` o `PROCESSING`. Deja de hacer polling en `COMPLETED` o `FAILED`.

Errores previsibles: `NOT_FOUND`, `INTERNAL_ERROR`.

### `GET /api/v1/jobs/:jobId/results`

Obtiene las métricas y referencias de los resultados almacenados en S3. Solo debe devolver resultados completos cuando el job está `COMPLETED`.

Response `200`:

```json
{ "data": { "metrics": { "totalPoints": 1000, "withinTolerance": 920, "outsideTolerance": 80, "meanDeviation": 0.018, "maxDeviation": 0.09 }, "results": [{ "id": "55555555-5555-5555-5555-555555555555", "jobId": "44444444-4444-4444-4444-444444444444", "kind": "COLORED_POINT_CLOUD", "s3Key": "projects/111.../results/cloud-colored", "accessUrl": "https://s3.example/result", "createdAt": "2026-08-05T10:08:00Z" }] } }
```

Errores previsibles: `NOT_FOUND`, `CONFLICT` si el job aún no está completado, `INTERNAL_ERROR`.

## 7. Comunicación del worker

El contrato recomendado para el MVP es un endpoint interno de Node. El worker no modificará directamente PostgreSQL: comunicará los cambios a Node y Node persistirá los estados, métricas, errores y referencias S3.

El mecanismo concreto de autenticación interna queda fuera del alcance del MVP; el endpoint debe estar restringido al worker dentro de la infraestructura local o AWS.

### Inicio del procesamiento

`POST /api/v1/internal/jobs/:jobId/processing-started`

Request:

```json
{ "startedAt": "2026-08-05T10:06:00Z" }
```

Response `200`:

```json
{ "data": { "jobId": "44444444-4444-4444-4444-444444444444", "status": "PROCESSING" } }
```

Solo permite `PENDING → PROCESSING`. Errores: `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Finalización

`POST /api/v1/internal/jobs/:jobId/processing-completed`

Request:

```json
{ "completedAt": "2026-08-05T10:08:00Z", "metrics": { "totalPoints": 1000, "withinTolerance": 920, "outsideTolerance": 80, "meanDeviation": 0.018, "maxDeviation": 0.09 }, "results": [{ "kind": "COLORED_POINT_CLOUD", "s3Key": "projects/111.../results/cloud-colored" }] }
```

Response `200`:

```json
{ "data": { "jobId": "44444444-4444-4444-4444-444444444444", "status": "COMPLETED" } }
```

Solo permite `PROCESSING → COMPLETED`. Errores: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Error de procesamiento

`POST /api/v1/internal/jobs/:jobId/processing-failed`

Request:

```json
{ "failedAt": "2026-08-05T10:07:00Z", "error": { "code": "PROCESSING_FAILED", "message": "ICP did not converge" } }
```

Response `200`:

```json
{ "data": { "jobId": "44444444-4444-4444-4444-444444444444", "status": "FAILED" } }
```

Solo permite `PROCESSING → FAILED`. Errores: `VALIDATION_ERROR`, `NOT_FOUND`, `CONFLICT`, `INTERNAL_ERROR`.

### Alternativas consideradas

| Alternativa | Ventajas | Inconvenientes |
|---|---|---|
| Endpoint interno de Node | Mantiene la persistencia bajo responsabilidad de Node y es sencillo de observar y probar. | Requiere que el worker pueda alcanzar Node. |
| Acceso directo controlado a PostgreSQL | Reduce una llamada intermedia. | Acopla el worker al esquema de datos y duplica responsabilidades. |
| Cola o sistema intermedio | Facilita desacoplamiento y reintentos futuros. | Añade infraestructura y complejidad fuera del alcance del MVP. |

La alternativa seleccionada para el MVP es el endpoint interno de Node. No se añaden colas, WebSockets ni SSE.

## 8. Errores mínimos

| Código | Uso |
|---|---|
| `VALIDATION_ERROR` | El payload no cumple el esquema Zod. |
| `NOT_FOUND` | El proyecto, archivo o job no existe. |
| `CONFLICT` | La operación no es válida para el estado actual. |
| `UPLOAD_NOT_CONFIRMED` | El archivo no está confirmado o no existe en S3. |
| `PROCESSING_FAILED` | El worker informa de un error de procesamiento. |
| `INTERNAL_ERROR` | Error interno no controlado. |

Ejemplo de error de validación:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [{ "field": "tolerances.error", "message": "Must be greater than warning" }]
  }
}
```

## 9. Reglas del contrato

- No se incluye autenticación compleja.
- No se incluye un sistema completo de incidencias.
- No se utiliza GraphQL.
- No se añaden WebSockets ni SSE.
- Angular consulta el estado mediante polling HTTP.
- El polling termina en `COMPLETED` o `FAILED`.
- Solo se definen endpoints necesarios para demostrar el flujo principal.
- PostgreSQL contiene metadatos; S3 contiene archivos y resultados pesados.
