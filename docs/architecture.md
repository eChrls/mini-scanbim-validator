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

bim-processing-platform/
│
├── README.md
│
├── docs/
│ ├── architecture.md
│ ├── angular-notes.md
│ ├── react-viewer-notes.md
│ ├── node-api-notes.md
│ ├── python-worker-notes.md
│ ├── database-notes.md
│ └── aws-notes.md
│
├── apps/
│ ├── web-angular/
│ ├── viewer-react/
│ └── api-node/
│
├── workers/
│ └── processor-python/
│
├── infrastructure/
│ ├── docker/
│ └── aws/
│
├── packages/
│ ├── api-contracts/
│ └── shared-config/
│
└── datasets/
└── demo-small/

| Carpeta          | Pregunta que responde                    |
| ---------------- | ---------------------------------------- |
| `apps`           | ¿Qué aplicaciones tiene el sistema?      |
| `workers`        | ¿Qué procesos trabajan en segundo plano? |
| `packages`       | ¿Qué código compartimos?                 |
| `docs`           | ¿Cómo funciona el sistema?               |
| `datasets`       | ¿Con qué datos hacemos pruebas?          |
| `infrastructure` | ¿Cómo se ejecuta y despliega?            |
