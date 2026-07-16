## Componentes

- Un componente combina clase TypeScript, template y estilos.
- Los componentes standalone importan directamente sus dependencias.
- Los inputs transmiten datos del padre al hijo.
- Los outputs transmiten eventos del hijo al padre.
- Los selectors del proyecto utilizan el prefijo `bim-`.
- Los estilos permanecen encapsulados por defecto.
- `ngOnDestroy` se utilizará para detener polling y liberar el visor.
