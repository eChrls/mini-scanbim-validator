# Dependencia nueva no disponible dentro de `api-node`

- Síntoma: Node muestra `Cannot find module 'pg'` aunque `pg` aparece en `package.json`.
- Causa: el volumen persistente `api-node-node-modules` conserva las dependencias instaladas antes del cambio del manifiesto.
- Diagnóstico: ejecutar `docker exec miniscanbim-api-node npm ls pg` y comprobar si la dependencia está ausente.
- Solución: ejecutar `docker compose run --rm --no-deps api-node npm install` y reiniciar `api-node`.
- Prevención: reinstalar las dependencias del volumen o reconstruir la imagen después de cambiar `package.json` o `package-lock.json`.
- Frecuencia: frecuente durante el desarrollo cuando Compose monta `node_modules` en un volumen separado.
- ¿Puede ocurrir en este proyecto?: sí, porque `api-node` usa el volumen `api-node-node-modules`.

# El proceso Node termina al perder PostgreSQL

- Síntoma: una petición al healthcheck provoca una desconexión o el proceso Node termina cuando PostgreSQL se detiene.
- Causa: un `Pool` de `pg` puede emitir un error sobre una conexión idle; sin listener, el error puede quedar sin gestionar.
- Diagnóstico: revisar `docker compose logs api-node` y comprobar el estado del contenedor durante la caída de PostgreSQL.
- Solución: registrar un listener controlado para el evento `error` del pool y configurar `connectionTimeoutMillis`.
- Prevención: probar explícitamente la pérdida temporal de PostgreSQL y no exponer el error interno al cliente.
- Frecuencia: ocasional, especialmente al reiniciar o detener PostgreSQL durante el desarrollo.
- ¿Puede ocurrir en este proyecto?: sí, porque el healthcheck consulta PostgreSQL mediante un pool reutilizable.
