# Alcance del MVP

## 1. Objetivo

Construir en seis semanas un MVP técnico, sencillo, estable y completamente funcional para subir un modelo BIM IFC y una nube de puntos LAS/LAZ, procesarlos mediante un flujo controlado, calcular métricas de desviación y visualizar el modelo y los resultados.

El objetivo principal del proyecto es comprender progresivamente la arquitectura utilizada en CheckToBuild y las responsabilidades de cada tecnología. El MVP se limitará a un caso de demostración conocido y no pretende admitir cualquier archivo IFC o LAS/LAZ.

## 2. Caso de uso principal

Un usuario crea un proyecto, sube un archivo IFC y una nube LAS/LAZ, configura tolerancias básicas e inicia el procesamiento. El sistema procesa los datos, calcula las desviaciones respecto a una nube de referencia controlada, muestra el estado del trabajo y permite consultar las métricas y visualizar el modelo BIM junto con las nubes resultantes.

## 3. Flujo funcional completo

1. Angular solicita a Node la creación de un proyecto.
2. Angular solicita URLs prefirmadas para el IFC y el LAS/LAZ.
3. Node genera las URLs y registra la información necesaria para las subidas.
4. Angular sube directamente los archivos a S3.
5. Angular confirma las subidas a Node.
6. Node valida las confirmaciones y almacena en PostgreSQL los metadatos y referencias S3.
7. Angular solicita la creación del job mediante Node con las tolerancias básicas.
8. Node crea el job con estado `PENDING`.
9. El worker Python recoge el job y lo cambia a `PROCESSING`.
10. El worker descarga de S3 los archivos necesarios, la nube de referencia y la transformación inicial conocida.
11. Python limpia y reduce la nube, aplica la transformación, ejecuta ICP y calcula las desviaciones.
12. El worker clasifica los puntos según las tolerancias, genera métricas y produce la nube de resultados.
13. El worker sube los resultados a S3 y comunica a Node la finalización o el error mediante el contrato interno definido en `docs/api-contracts.md`.
14. Node actualiza PostgreSQL con el estado, las métricas y las referencias a los resultados.
15. Angular consulta periódicamente el estado mediante HTTP.
16. Cuando el job termina, Angular deja de hacer polling y muestra las métricas, los errores si existen y el visor React.
17. React Viewer muestra el IFC convertido a Fragments, la nube compatible con Potree y la nube de resultados coloreada.

## 4. Requisitos funcionales por tecnología

### Angular Dashboard

- Listar proyectos.
- Crear un proyecto.
- Seleccionar y subir un IFC y un LAS/LAZ.
- Solicitar URLs prefirmadas y confirmar las subidas.
- Configurar tolerancias básicas.
- Crear el job de procesamiento.
- Consultar periódicamente el estado del job.
- Mostrar `PENDING`, `PROCESSING`, `COMPLETED` y `FAILED`.
- Mostrar errores comprensibles.
- Mostrar las métricas obtenidas.
- Integrar el visor React y acceder a los resultados procesados.

No incluye diseño visual avanzado, autenticación compleja ni administración de usuarios.

### React Viewer

- Inicializar y destruir correctamente la escena 3D.
- Mostrar el modelo IFC convertido a Fragments.
- Mostrar la nube LAS/LAZ convertida al formato utilizado por Potree.
- Mostrar la nube de resultados coloreada.
- Controlar la cámara.
- Seleccionar elementos BIM y consultar propiedades básicas.
- Utilizar clipping.
- Realizar mediciones básicas.
- Mostrar una leyenda de colores y tolerancias.
- Liberar recursos, eventos y memoria al desmontarse.

### Node REST API

- Exponer la API REST definida en `docs/api-contracts.md`.
- Validar peticiones mediante Zod.
- Crear y consultar proyectos.
- Registrar archivos, metadatos y jobs.
- Generar URLs prefirmadas para S3.
- Confirmar que las subidas se han completado.
- Crear y consultar jobs de procesamiento.
- Registrar estados, errores, métricas y referencias a resultados.
- Proporcionar el endpoint interno recomendado para la comunicación del worker.
- Mantener el contrato entre Angular, React y Python.

Node no realizará cálculos geométricos pesados.

### PostgreSQL

Debe almacenar proyectos, archivos asociados, ubicaciones S3, jobs, estados, historial básico de errores, tolerancias, métricas y referencias a resultados. No almacenará directamente archivos IFC, LAS/LAZ ni nubes procesadas.

### S3

Debe almacenar el IFC original, el LAS/LAZ original, Fragments, el dataset Potree, la nube de referencia, la nube alineada o coloreada y otros resultados derivados del flujo controlado. Las claves deberán seguir una estructura predecible por proyecto y tipo de recurso.

### Python Worker

- Recoger jobs pendientes.
- Cambiar el job a `PROCESSING`.
- Descargar de S3 los archivos necesarios.
- Realizar downsampling y eliminar outliers básicos.
- Aplicar la transformación inicial conocida.
- Ejecutar ICP mediante Open3D.
- Calcular y clasificar desviaciones según las tolerancias.
- Generar métricas y una nube de resultados coloreada.
- Subir los resultados a S3.
- Comunicar a Node el inicio, la finalización, el error, las métricas y las referencias S3.
- Dejar el job en `COMPLETED` o `FAILED`.

### Docker

Docker Compose debe permitir iniciar Angular, React Viewer cuando se ejecute como aplicación independiente, Node API, PostgreSQL, el worker Python y los servicios auxiliares locales necesarios. El flujo principal debe poder demostrarse localmente sin depender inicialmente de AWS.

### AWS

La versión online utilizará EC2 para Angular y Node, ECS para el worker Python, S3 para archivos, RDS PostgreSQL para datos, CloudWatch para logs e IAM con permisos mínimos necesarios.

No se incluyen Terraform, CI/CD avanzado ni procesamiento distribuido.

## 5. Requisitos no funcionales

- El caso de demostración debe funcionar de principio a fin.
- Los errores deben registrarse y mostrarse de forma comprensible.
- Los servicios deben mantener responsabilidades separadas.
- Angular, React y Node utilizarán TypeScript.
- Los contratos estarán documentados y validados.
- El sistema debe poder levantarse con instrucciones reproducibles.
- Las decisiones técnicas importantes deben documentarse.
- El código generado por IA debe revisarse, probarse y comprenderse.

## 6. Funcionalidades incluidas

- Gestión básica de proyectos.
- Subida directa a S3 mediante URLs prefirmadas.
- Confirmación y registro de archivos.
- Creación y seguimiento de jobs.
- Procesamiento del dataset controlado con Open3D e ICP.
- Métricas de desviación y clasificación por tolerancias.
- Resultados almacenados en S3.
- Visualización BIM y de nubes mediante el visor React.
- Ejecución local con Docker Compose.
- Despliegue de una versión funcional en AWS.

## 7. Funcionalidades fuera del alcance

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
- WebSockets o SSE.

## 8. Limitaciones del dataset controlado

- Se utilizará un dataset de demostración conocido.
- La nube de referencia se derivará previamente del IFC.
- Se utilizará una transformación inicial conocida.
- Las tolerancias estarán predefinidas o limitadas a una configuración básica.
- El flujo no garantizará el procesamiento correcto de archivos externos arbitrarios.
- No se generará automáticamente una nube de referencia desde cualquier IFC.

## 9. Definición de terminado

El MVP estará terminado cuando un usuario pueda:

```text
crear un proyecto
→ subir IFC y LAS/LAZ
→ confirmar las subidas
→ iniciar el procesamiento
→ consultar su estado
→ recibir métricas
→ visualizar el BIM y la nube resultante
```

El flujo deberá funcionar primero localmente mediante Docker Compose y posteriormente en AWS.

## 10. Restricción temporal

El proyecto dispone de seis semanas, trabajando aproximadamente cuatro horas al día.

## 11. Prioridades de implementación

1. Flujo completo funcionando.
2. Separación correcta de responsabilidades.
3. Comprensión técnica.
4. Gestión de errores.
5. Documentación.
6. Diseño visual.
