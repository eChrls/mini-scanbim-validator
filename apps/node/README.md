# Node API

Base de la API REST de `mini-ScanBIM-validator`.

La API se ejecuta dentro de Docker durante el desarrollo local. PostgreSQL y MinIO también se ejecutan en Docker y Angular, React Viewer y Python Worker se incorporarán en fases posteriores.

En esta fase expone el healthcheck y el primer recurso del dominio: `Project`. No contiene uploads, jobs, acceso a MinIO, autenticación, procesamiento ni logging avanzado.

## Requisitos

- Docker Desktop con Docker Compose.
- Copia local de `.env.example` como `.env` cuando se ejecute la API directamente desde el host.

```powershell
Copy-Item .env.example .env
```

Las variables de PostgreSQL se utilizan para abrir la conexión de infraestructura. Las variables de MinIO siguen reservadas para fases posteriores.

## Ejecución con Docker

Desde `infrastructure/docker`, crea el `.env` del entorno y levanta la API junto con sus dependencias:

```powershell
Copy-Item .env.example .env
docker compose build api-node
docker compose up -d
```

La API estará disponible en:

```text
http://localhost:3000/api/v1/health
```

Para desarrollo se monta `apps/node` dentro de `/app` y se ejecuta `tsx watch`. Los cambios en `src/` provocan el reinicio automático del proceso.

### Elección de la imagen Node

La API utiliza `node:22-bookworm-slim` en lugar de `node:22-alpine`. Alpine es más pequeña, pero utiliza musl libc y puede requerir ajustes adicionales al compilar o ejecutar dependencias nativas que esperan glibc. `bookworm-slim` ofrece una base Debian ligera con mayor compatibilidad con binarios, herramientas de compilación y librerías nativas de Node.

El worker Python y Open3D tendrán su propio entorno en una fase posterior; esta elección no mezcla sus dependencias con la API, pero evita imponer desde ahora una limitación de compatibilidad al backend Node.

### Volumen de `node_modules`

Compose monta un volumen separado en `/app/node_modules`:

```text
api-node-node-modules → dependencias instaladas dentro del contenedor
```

El código fuente se monta desde el host para habilitar hot reload, pero las dependencias no se montan desde el host. Esto evita que `node_modules` instalado en Windows, con otra arquitectura o con binarios nativos incompatibles, sobrescriba las dependencias preparadas para Linux dentro del contenedor.

El volumen también evita reinstalar dependencias en cada recreación del contenedor mientras no cambien los manifiestos del proyecto. Si `package.json` cambia, reconstruye la imagen:

```powershell
docker compose build api-node
docker compose up -d api-node
```

## Comunicación con otros servicios

Dentro de la red Docker `miniscanbim-local`, la API no utiliza `localhost` para otros servicios:

```text
PostgreSQL → host postgres, puerto 5432
MinIO      → host minio, puerto 9000
API Node   → host api-node, puerto 3000
```

Compose inyecta estos nombres mediante variables de entorno. `api-node` encuentra PostgreSQL usando el nombre de servicio `postgres` como host y el puerto interno `5432`; no debe usar `localhost`, porque dentro del contenedor `localhost` apunta al propio contenedor de Node.

Puedes comprobar la red desde el contenedor:

```powershell
docker exec miniscanbim-api-node node -e "require('dns').promises.lookup('postgres').then(() => console.log('postgres DNS OK')); require('dns').promises.lookup('minio').then(() => console.log('minio DNS OK'))"
```

## Scripts

```powershell
npm run dev
npm run build
npm run migrate
npm start
```

- `dev`: ejecuta TypeScript directamente con `tsx` y reinicia el proceso cuando cambia el código.
- `build`: compila `src/` en JavaScript dentro de `dist/` mediante TypeScript.
- `migrate`: ejecuta las migraciones SQL pendientes contra PostgreSQL.
- `start`: ejecuta el JavaScript compilado.

### Elección de `tsx`

`tsx` es adecuado para esta fase porque ejecuta TypeScript directamente, ofrece modo `watch` y necesita muy poca configuración. Permite centrarse en la estructura de Express y en el flujo de desarrollo.

`ts-node` también sería válido, pero requiere configurar por separado el modo de observación y suele implicar más decisiones sobre loaders y módulos. Un bundler sería innecesario para una API Node pequeña que todavía no necesita optimización ni empaquetado.

Las herramientas futuras se elegirán cuando aparezca la necesidad correspondiente. Por ejemplo, la validación, el acceso a datos y las pruebas se incorporarán en sus fases previstas, no en esta base.

## Estructura

```text
apps/node/
├── .env.example
├── package.json
├── README.md
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   └── env.ts
    ├── database/
    │   ├── migrate.ts
    │   └── postgres.ts
    ├── migrations/
    │   └── 001_create_projects.sql
    ├── models/
    │   └── project.ts
    ├── middleware/
    │   └── error.middleware.ts
    ├── errors/
    │   └── app-error.ts
    ├── repositories/
    │   └── project.repository.ts
    ├── services/
    │   └── project.service.ts
    ├── schemas/
    │   └── project.schema.ts
    ├── controllers/
    │   └── health.controller.ts
    └── routes/
        └── health.routes.ts
```

- `package.json`: dependencias y scripts del proyecto.
- `tsconfig.json`: reglas de compilación TypeScript.
- `.env.example`: variables de entorno de ejemplo sin credenciales reales.
- `src/config/env.ts`: carga `.env` y centraliza la configuración del servidor y PostgreSQL.
- `src/database/postgres.ts`: crea un único connection pool reutilizable y expone la comprobación `SELECT 1`.
- `migrations/`: contiene SQL versionado y reproducible. Una migración describe un cambio de esquema y el runner registra las versiones aplicadas.
- `src/repositories/`: accede exclusivamente a PostgreSQL mediante consultas parametrizadas.
- `src/services/`: contiene la lógica de aplicación del dominio.
- `src/controllers/`: traduce HTTP a llamadas del servicio y construye respuestas HTTP.
- `src/routes/`: conecta métodos y URLs con controllers.
- `src/app.ts`: crea Express y registra middleware y rutas.
- `src/server.ts`: inicia el servidor HTTP.
- `src/routes/`: asigna URLs y métodos HTTP a controllers.
- `src/controllers/`: contiene la lógica de respuesta de cada endpoint.
- `Dockerfile`: define la imagen de desarrollo de la API y aprovecha la caché copiando primero los manifiestos de npm.
- `.dockerignore`: evita enviar `node_modules`, `dist`, `.env`, logs y archivos del repositorio al contexto de build.

## Endpoints disponibles

```text
GET /api/v1/health
POST /api/v1/projects
GET /api/v1/projects
GET /api/v1/projects/:projectId
```

El flujo de un proyecto es `Route → Controller → Service → Repository`. Zod valida el cuerpo de creación antes de llamar al service. El repository usa consultas parametrizadas (`$1`) para que los valores recibidos no se interpreten como SQL.

Para ejecutar las migraciones dentro de Docker:

```powershell
docker exec miniscanbim-api-node npm run migrate
```

La migración crea `projects` con UUID generado por PostgreSQL, nombre y fechas de creación y actualización. En PostgreSQL 16, `gen_random_uuid()` forma parte de las funciones UUID del núcleo, por lo que no es necesario instalar `pgcrypto`.

Respuesta cuando Node y PostgreSQL están disponibles:

```json
{
  "status": "ok",
  "services": { "node": "ok", "postgres": "ok" }
}
```

### `pg` y el connection pool

`pg` es el cliente de PostgreSQL para Node.js. Un connection pool mantiene y reutiliza varias conexiones, evitando abrir una conexión nueva en cada petición. En esta fase el pool solo ejecuta `SELECT 1` para comprobar que PostgreSQL está disponible.

Si la base de datos no está disponible, el endpoint responde HTTP `503` sin exponer credenciales, stack traces ni detalles internos:

```json
{
  "status": "degraded",
  "services": { "node": "ok", "postgres": "unavailable" }
}
```

El healthcheck de Docker consulta este endpoint, por lo que `api-node` solo se considera healthy cuando Node responde y PostgreSQL también supera `SELECT 1`.

## Responsabilidad de Express

Node proporciona las capacidades HTTP básicas, pero Express aporta una forma sencilla y estructurada de registrar rutas, middleware y respuestas. En esta arquitectura, Express será la entrada REST para Angular, el punto de coordinación con PostgreSQL y MinIO y el canal interno de comunicación con el worker Python.
