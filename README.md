# BIM Processing Platform

Plataforma full-stack para subir, procesar, comparar y visualizar un modelo BIM IFC y una nube de puntos LAS/LAZ mediante un flujo controlado.

## Objetivo del MVP

Construir en seis semanas un MVP técnico sencillo, estable y completamente funcional que permita:

1. Crear un proyecto.
2. Subir un archivo IFC.
3. Subir una nube LAS/LAZ.
4. Iniciar su procesamiento.
5. Consultar el estado del trabajo.
6. Obtener métricas de desviación.
7. Visualizar el modelo BIM y la nube procesada.
8. Ejecutar el sistema localmente mediante Docker Compose.
9. Desplegar una versión funcional en AWS.

El MVP utilizará un dataset de demostración conocido, una nube de referencia derivada previamente y una transformación inicial definida. No pretende admitir cualquier archivo IFC o LAS/LAZ.

## Flujo funcional

```text
Usuario
  ↓
Angular Dashboard
  ↓
Node REST API
  ├── PostgreSQL: proyectos, archivos, jobs, estados y métricas
  └── S3: IFC, LAS/LAZ y archivos derivados
          ↓
     Worker Python
          ↓
Open3D: limpieza, transformación, ICP y desviaciones
          ↓
Resultados y nube coloreada
          ↓
Angular + React Viewer
  ├── Fragments: modelo IFC
  ├── Potree: nubes de puntos
  └── Three.js: escena 3D
```

# Requisitos funcionales

## Angular Dashboard

Debe permitir:

- Listar proyectos.
- Crear un proyecto.
- Seleccionar y subir IFC y LAS/LAZ.
- Configurar tolerancias básicas.
- Iniciar el procesamiento.
- Consultar periódicamente el estado del job.
- Mostrar los estados:
  - `PENDING`
  - `PROCESSING`
  - `COMPLETED`
  - `FAILED`

- Mostrar mensajes de error comprensibles.
- Mostrar las métricas obtenidas.
- Integrar el visor React.
- Acceder al resultado procesado.

No incluirá diseño visual avanzado, autenticación compleja ni administración de usuarios.

## React Viewer

Debe permitir:

- Inicializar y destruir correctamente la escena 3D.
- Mostrar el modelo IFC convertido a Fragments.
- Mostrar la nube LAS/LAZ convertida al formato utilizado por Potree.
- Mostrar la nube de resultados coloreada.
- Controlar la cámara.
- Seleccionar elementos BIM.
- Consultar propiedades básicas.
- Utilizar clipping.
- Realizar mediciones básicas.
- Mostrar una leyenda de colores y tolerancias.
- Limpiar recursos, eventos y memoria al desmontarse.

## Node REST API

Debe encargarse de:

- Exponer una API REST.
- Validar las peticiones mediante Zod.
- Crear y consultar proyectos.
- Registrar archivos y jobs.
- Generar URLs prefirmadas para S3.
- Confirmar que una subida se ha completado.
- Iniciar o registrar un trabajo de procesamiento.
- Consultar el estado de un job.
- Registrar métricas y resultados.
- Gestionar correctamente errores de validación, almacenamiento y procesamiento.
- Mantener el contrato entre Angular, React y Python.

Node no realizará cálculos geométricos pesados.

## PostgreSQL

Debe almacenar:

- Proyectos.
- Archivos asociados.
- Ubicaciones de archivos en S3.
- Jobs de procesamiento.
- Estado actual de cada job.
- Historial básico de errores.
- Parámetros de tolerancia.
- Métricas finales.
- Referencias a los resultados almacenados en S3.

PostgreSQL no almacenará directamente los archivos IFC, LAS/LAZ ni las nubes procesadas.

## Amazon S3

Debe almacenar:

- IFC original.
- LAS/LAZ original.
- Fragments generados.
- Dataset Potree generado.
- Nube de referencia.
- Nube alineada o coloreada.
- Resultados derivados.

Los archivos deberán organizarse mediante una estructura predecible por proyecto y tipo de recurso.

## Worker Python

Debe:

- Recibir o recoger un job pendiente.
- Cambiar su estado a `PROCESSING`.
- Descargar desde S3 los archivos necesarios.
- Realizar downsampling.
- Eliminar outliers básicos.
- Aplicar la transformación inicial conocida.
- Ejecutar ICP mediante Open3D.
- Calcular desviaciones.
- Clasificar los puntos según tolerancias.
- Generar métricas.
- Generar una nube de resultados coloreada.
- Subir los resultados a S3.
- Comunicar la finalización o el error.
- Dejar el job como `COMPLETED` o `FAILED`.

## Procesamiento geométrico

El procesamiento utilizará:

- Una nube LAS/LAZ de demostración.
- Una nube de referencia derivada previamente del IFC.
- Una transformación inicial conocida.
- ICP para refinar la alineación.
- Tolerancias predefinidas para clasificar desviaciones.

No se generará automáticamente una nube de referencia desde cualquier IFC.

## Infraestructura local

Docker Compose debe iniciar:

- Angular.
- React Viewer, cuando se ejecute como aplicación independiente.
- Node API.
- PostgreSQL.
- Worker Python.
- Servicios auxiliares locales necesarios.

El flujo principal debe poder demostrarse sin depender inicialmente de AWS.

## Infraestructura AWS

La versión online utilizará:

- EC2 para Angular y Node.
- ECS para ejecutar el worker Python.
- S3 para archivos.
- RDS PostgreSQL para datos.
- CloudWatch para logs.
- IAM con permisos mínimos necesarios.

No se incluirán Terraform, CI/CD avanzado ni procesamiento distribuido.

# Requisitos no funcionales

- El caso de demostración debe funcionar de principio a fin.
- Los errores deben quedar registrados y mostrarse de forma comprensible.
- Los servicios deben mantener responsabilidades separadas.
- El código debe utilizar TypeScript en Angular, React y Node.
- Los contratos de API deben estar documentados y validados.
- El sistema debe poder levantarse con instrucciones reproducibles.
- Las decisiones técnicas importantes deben documentarse.
- El código generado por IA debe ser revisado, probado y comprendido.

# Fuera del alcance

- Compatibilidad universal con IFC y LAS/LAZ.
- Conversión geométrica automática para cualquier modelo.
- Autenticación y autorización complejas.
- Sistema completo de incidencias.
- Colaboración en tiempo real.
- Procesamiento distribuido.
- Microservicios adicionales.
- Terraform.
- CI/CD avanzado.
- Diseño visual sofisticado.
- Escalabilidad de producción.

# Definición de terminado

El MVP estará terminado cuando un usuario pueda:

```text
crear un proyecto
→ subir IFC y LAS/LAZ
→ iniciar el procesamiento
→ consultar su estado
→ recibir métricas
→ visualizar el BIM y la nube resultante
```

El flujo deberá funcionar primero localmente mediante Docker Compose y posteriormente en AWS.

# Restricción temporal

El proyecto dispone de seis semanas, trabajando aproximadamente cuatro horas al día.

Se priorizará:

1. Flujo completo funcionando.
2. Separación correcta de responsabilidades.
3. Comprensión técnica.
4. Gestión de errores.
5. Documentación.
6. Diseño visual.

## Herramientas internas

- `tools/training-roadmap`: guía interactiva de formación y seguimiento del desarrollo. No forma parte del runtime del MVP.
