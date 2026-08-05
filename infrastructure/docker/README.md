# Entorno Docker local

Este directorio contiene el entorno de desarrollo local mínimo del MVP. Proporciona PostgreSQL, MinIO y Adminer. Angular, React Viewer, Node API y Python Worker se ejecutarán inicialmente desde el host para facilitar el desarrollo y el debugging.

## Requisitos previos

- Docker Desktop instalado y abierto.
- Docker Compose disponible mediante `docker compose`.
- Puertos locales libres: `5432`, `9000`, `9001` y `8082`.

No es necesario instalar PostgreSQL, MinIO ni Adminer en el host.

## Estructura del entorno

```text
infrastructure/docker/
├── docker-compose.yml
├── .env.example
└── README.md
```

El Compose crea una red privada llamada `miniscanbim-local` y dos volúmenes persistentes:

```text
miniscanbim-postgres-data → datos de PostgreSQL
miniscanbim-minio-data    → objetos almacenados en MinIO
```

## Servicios

### PostgreSQL

Es la base de datos local del MVP. Almacena proyectos, metadatos de archivos, jobs, estados, tolerancias, métricas y referencias a objetos almacenados en MinIO.

Los archivos IFC, LAS/LAZ y los resultados pesados no se almacenan en PostgreSQL.

### MinIO

MinIO es un servidor de almacenamiento de objetos compatible con la API de Amazon S3. Sustituye a S3 durante el desarrollo local para que Node y Python puedan trabajar con el mismo modelo de almacenamiento sin depender de AWS.

MinIO almacena los archivos originales, la nube de referencia y los resultados derivados. El bucket indicado por `MINIO_BUCKET` debe crearse inicialmente desde la consola web de MinIO.

### Adminer

Adminer es una interfaz web ligera para consultar y administrar PostgreSQL durante el aprendizaje y el debugging. No forma parte del flujo de negocio ni será necesario en el despliegue AWS.

## Puertos locales

| Servicio | Puerto del host | Uso |
|---|---:|---|
| PostgreSQL | `5432` | Conexiones desde Node, Python y herramientas SQL. |
| MinIO API | `9000` | API compatible con S3. |
| MinIO Console | `9001` | Consola web de MinIO. |
| Adminer | `8082` | Interfaz web para PostgreSQL. |

Los puertos pueden cambiarse mediante el archivo `.env` local.

## Variables de entorno

`.env.example` contiene todas las variables requeridas por el Compose:

- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`.
- `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD`, `MINIO_API_PORT`, `MINIO_CONSOLE_PORT`, `MINIO_BUCKET`.
- `ADMINER_PORT`.

Los valores incluidos son únicamente ejemplos locales. No deben utilizarse en producción.

### Crear el `.env`

Desde este directorio, copia el archivo de ejemplo:

```powershell
Copy-Item .env.example .env
```

Después, cambia las credenciales locales si lo consideras necesario. El archivo `.env` no debe publicarse ni reutilizarse en AWS.

## Iniciar el entorno

Ejecuta los comandos desde `infrastructure/docker`:

```powershell
Copy-Item .env.example .env
docker compose up -d
```

Para validar sin crear todavía `.env`, puede utilizarse el archivo de ejemplo explícitamente:

```powershell
docker compose --env-file .env.example up -d
```

El comando habitual `docker compose up -d` utiliza automáticamente el archivo `.env` del directorio actual.

## Acceso a los servicios

### PostgreSQL

Parámetros para Node, Python o un cliente SQL:

```text
Host:     localhost
Port:     5432
Database: scanbim
User:     scanbim_user
Password: el valor de POSTGRES_PASSWORD
```

Desde otro contenedor de la misma red, el host es `postgres` y el puerto es `5432`.

### Adminer

Abre [http://localhost:8082](http://localhost:8082) y utiliza:

```text
Sistema:   PostgreSQL
Servidor:  postgres
Usuario:   el valor de POSTGRES_USER
Contraseña: el valor de POSTGRES_PASSWORD
Base de datos: el valor de POSTGRES_DB
```

Desde el navegador, `postgres` es el nombre DNS interno de Docker; no debe sustituirse por `localhost` en el campo **Servidor** de Adminer.

### MinIO

Abre [http://localhost:9001](http://localhost:9001) e inicia sesión con `MINIO_ROOT_USER` y `MINIO_ROOT_PASSWORD`.

La API compatible con S3 está disponible en:

```text
http://localhost:9000
```

Desde otro contenedor de la red, el endpoint es:

```text
http://minio:9000
```

Crea un bucket con el nombre indicado en `MINIO_BUCKET`, por ejemplo `scanbim-local`. Node y Python utilizarán posteriormente ese nombre mediante variables de entorno.

## Comandos habituales

Ver el estado de los contenedores:

```powershell
docker compose ps
```

Ver los logs de todos los servicios:

```powershell
docker compose logs -f
```

Ver los logs de un servicio concreto:

```powershell
docker compose logs -f postgres
docker compose logs -f minio
docker compose logs -f adminer
```

Detener los contenedores sin eliminar los datos:

```powershell
docker compose down
```

Eliminar completamente los contenedores, la red y los volúmenes persistentes:

```powershell
docker compose down -v --remove-orphans
```

La última orden elimina permanentemente los datos locales de PostgreSQL y MinIO. El bucket y los archivos almacenados en MinIO también se perderán.

## Healthchecks

Los tres servicios tienen healthcheck:

- PostgreSQL utiliza `pg_isready`.
- MinIO utiliza `mc ready local`.
- Adminer comprueba que su interfaz HTTP responde.

Comprueba el estado con:

```powershell
docker compose ps
```

El estado esperado es `healthy` para los tres contenedores.

## Limitaciones del entorno local

- MinIO sustituye S3, pero no reproduce toda la infraestructura ni todas las políticas de AWS.
- No se incluyen Angular, React, Node ni Python en Compose.
- No se incluyen autenticación, colas, procesamiento distribuido ni escalabilidad.
- Adminer es una herramienta de desarrollo y no forma parte del runtime de producción.
- Las credenciales son locales y no proporcionan seguridad de producción.
- El bucket debe crearse manualmente en la consola de MinIO.
- Los datos solo persisten mientras se conserven los volúmenes Docker.

## Diferencias respecto a AWS

| Entorno local | AWS |
|---|---|
| PostgreSQL en un contenedor | RDS PostgreSQL |
| MinIO | S3 |
| Adminer | No se despliega |
| Red Docker local | VPC y grupos de seguridad |
| Volúmenes Docker | Almacenamiento gestionado de AWS |
| Credenciales de ejemplo | IAM y permisos mínimos |
| Logs de Docker | CloudWatch |

El objetivo de este entorno es reproducir las dependencias básicas para desarrollar y depurar. No pretende simular completamente el despliegue AWS.
