# Node API

Base de la API REST de `mini-ScanBIM-validator`.

La API se ejecuta dentro de Docker durante el desarrollo local. PostgreSQL y MinIO también se ejecutan en Docker y Angular, React Viewer y Python Worker se incorporarán en fases posteriores.

En esta fase solo expone el healthcheck. No contiene lógica de negocio, acceso a PostgreSQL o MinIO, autenticación, procesamiento ni logging avanzado.

## Requisitos

- Docker Desktop con Docker Compose.
- Copia local de `.env.example` como `.env` cuando se ejecute la API directamente desde el host.

```powershell
Copy-Item .env.example .env
```

Las variables de PostgreSQL y MinIO están documentadas como preparación para fases posteriores, pero todavía no se utilizan para abrir conexiones.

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

Compose inyecta estos nombres mediante variables de entorno. En esta fase la API solo los recibe; todavía no abre conexiones a PostgreSQL ni MinIO.

Puedes comprobar la red desde el contenedor:

```powershell
docker exec miniscanbim-api-node node -e "require('dns').promises.lookup('postgres').then(() => console.log('postgres DNS OK')); require('dns').promises.lookup('minio').then(() => console.log('minio DNS OK'))"
```

## Scripts

```powershell
npm run dev
npm run build
npm start
```

- `dev`: ejecuta TypeScript directamente con `tsx` y reinicia el proceso cuando cambia el código.
- `build`: compila `src/` en JavaScript dentro de `dist/` mediante TypeScript.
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
    ├── controllers/
    │   └── health.controller.ts
    └── routes/
        └── health.routes.ts
```

- `package.json`: dependencias y scripts del proyecto.
- `tsconfig.json`: reglas de compilación TypeScript.
- `.env.example`: variables de entorno de ejemplo sin credenciales reales.
- `src/config/env.ts`: carga `.env` y configura el puerto y host del servidor.
- `src/app.ts`: crea Express y registra middleware y rutas.
- `src/server.ts`: inicia el servidor HTTP.
- `src/routes/`: asigna URLs y métodos HTTP a controllers.
- `src/controllers/`: contiene la lógica de respuesta de cada endpoint.
- `Dockerfile`: define la imagen de desarrollo de la API y aprovecha la caché copiando primero los manifiestos de npm.
- `.dockerignore`: evita enviar `node_modules`, `dist`, `.env`, logs y archivos del repositorio al contexto de build.

## Endpoint disponible

```text
GET /api/v1/health
```

Respuesta:

```json
{
  "status": "ok"
}
```

## Responsabilidad de Express

Node proporciona las capacidades HTTP básicas, pero Express aporta una forma sencilla y estructurada de registrar rutas, middleware y respuestas. En esta arquitectura, Express será la entrada REST para Angular, el punto de coordinación con PostgreSQL y MinIO y el canal interno de comunicación con el worker Python.
