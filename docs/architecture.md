                 Usuario

                    │

             Angular Dashboard

                    │

             REST API (Node)

          ┌─────────┴─────────┐

          │                   │

      PostgreSQL             S3

          │                   │

          └─────────┬─────────┘

                    │

            Worker Python

             (Open3D + ICP)

                    │

          genera resultados

                    │

              Node actualiza

                PostgreSQL

                    │

             Angular consulta

                    │

          React Viewer embebido

            ├── Three.js

            ├── Fragments

            └── Potree

1. Angular crea un proyecto y solicita URLs prefirmadas a Node.

2. Angular sube directamente a S3:
   - IFC
   - LAS/LAZ

3. Angular confirma la subida a Node.

4. Node registra en PostgreSQL:
   - proyecto
   - archivos
   - job
   - estado PENDING

5. El worker Python recoge el job y cambia su estado a PROCESSING.

6. El worker descarga desde S3:
   - nube escaneada
   - nube de referencia
   - transformación inicial

7. Python utiliza Open3D para:
   - limpiar y reducir puntos
   - aplicar la transformación inicial
   - ejecutar ICP
   - calcular desviaciones
   - generar métricas y resultados

8. El worker sube los resultados a S3 y comunica su finalización.

9. Node actualiza PostgreSQL:
   - COMPLETED
   - FAILED, si ocurre un error

10. Angular consulta periódicamente el estado.

11. El visor React muestra:

- IFC convertido a Fragments
- nube Potree
- resultado coloreado
- métricas y herramientas 3D

# Estructura del proyecto

```text
mini-ScanBIM-validator/
│
├── AGENTS.md
├── README.md
│
├── apps/
│   ├── angular/
│   ├── react-viewer/
│   └── node/
│
├── workers/
│   └── processor-python/
│
├── packages/
│   ├── api-contracts/
│   └── shared-config/
│
├── infrastructure/
│   ├── docker/
│   └── aws/
│
├── data/
│   └── demo-small/
│
├── demo/
│
├── tools/
│   └── training-roadmap/
│       ├── index.html
│       ├── styles.css
│       ├── app.js
│       ├── data.js
│       └── README.md
│
└── docs/
    ├── architecture.md
    ├── mvp-scope.md
    ├── angular-notes.md
    ├── react-viewer-notes.md
    ├── node-api-notes.md
    ├── python-worker-notes.md
    ├── database-notes.md
    ├── aws-notes.md
    │
    └── knowledge/
        ├── angular-troubleshooting.md
        ├── react-troubleshooting.md
        ├── node-troubleshooting.md
        ├── python-troubleshooting.md
        ├── postgresql-troubleshooting.md
        ├── docker-troubleshooting.md
        ├── aws-troubleshooting.md
        ├── git-troubleshooting.md
        ├── threejs-troubleshooting.md
        └── bim-troubleshooting.md
```

| Element                   | Pregunta que responde                                              |
| ------------------------- | ------------------------------------------------------------------ |
| `AGENTS.md`               | ¿Cómo debe trabajar Codex dentro del proyecto?                     |
| `README.md`               | ¿Qué es el proyecto y cómo se utiliza?                             |
| `apps/`                   | ¿Qué aplicaciones ejecutables forman el sistema?                   |
| `workers/`                | ¿Qué procesos trabajan en segundo plano?                           |
| `packages/`               | ¿Qué contratos o configuraciones comparten varias aplicaciones?    |
| `infrastructure/`         | ¿Cómo se ejecuta y despliega el sistema?                           |
| `data/`                   | ¿Qué datasets controlados utiliza el MVP?                          |
| `demo/`                   | ¿Qué recursos se utilizan para demostrar el funcionamiento?        |
| `tools/`                  | ¿Qué herramientas internas apoyan el desarrollo y la formación?    |
| `tools/training-roadmap/` | ¿Cuál es la hoja de ruta interactiva del aprendizaje y desarrollo? |
| `docs/`                   | ¿Cómo funciona el sistema y qué decisiones se han tomado?          |
| `docs/knowledge/`         | ¿Qué errores frecuentes pueden aparecer y cómo se resuelven?       |

## Responsabilidad de cada aplicación

| Ruta                        | Responsabilidad                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------- |
| `apps/angular/`             | Dashboard principal, proyectos, uploads, estados, métricas e integración del visor. |
| `apps/react-viewer/`        | Visor 3D con Three.js, Fragments y Potree.                                          |
| `apps/node/`                | API REST, validación, PostgreSQL, S3 y orquestación de jobs.                        |
| `workers/processor-python/` | Procesamiento geométrico con Open3D, transformación inicial, ICP y métricas.        |

## Responsabilidad de los paquetes compartidos

| Ruta                      | Responsabilidad                                                           |
| ------------------------- | ------------------------------------------------------------------------- |
| `packages/api-contracts/` | DTO, tipos, estados y contratos compartidos entre frontend, API y worker. |
| `packages/shared-config/` | Configuración común, nombres de variables y valores compartidos.          |

## Responsabilidad de la documentación

| Archivo                          | Contenido                                                                   |
| -------------------------------- | --------------------------------------------------------------------------- |
| `architecture.md`                | Arquitectura, servicios, flujo de datos y límites entre componentes.        |
| `mvp-scope.md`                   | Alcance, requisitos, exclusiones y definición de terminado.                 |
| `*-notes.md`                     | Conceptos aprendidos de cada tecnología.                                    |
| `knowledge/*-troubleshooting.md` | Síntomas, causas, diagnóstico, solución y prevención de errores frecuentes. |

## Criterio general

Cada carpeta debe tener una única responsabilidad:

```text
Aplicaciones        → apps
Procesamiento       → workers
Código compartido   → packages
Despliegue          → infrastructure
Datos de prueba     → data
Demostraciones      → demo
Herramientas        → tools
Conocimiento        → docs
Reglas para agentes → AGENTS.md
```
