# ScanBIM Validator · Roadmap web

Aplicación estática en HTML, CSS y JavaScript. No requiere instalación ni dependencias.

## Uso

1. Abre `index.html` directamente en el navegador, o sirve la carpeta con:

```bash
python -m http.server 8080
```

2. Visita `http://localhost:8080`.

## Funciones

- Calendario de lunes a viernes, del 14 de julio al 31 de agosto de 2026.
- Formación (2 h) y proyecto (3 h) por jornada.
- Checklists persistentes mediante `localStorage`.
- Notas diarias con guardado automático.
- Filtros por semana, estado y búsqueda.
- Prompts diarios listos para copiar a un agente IA.
- URLs de cursos y documentación oficial.
- Vistas de arquitectura, pruebas y recursos.
- Exportación e importación del progreso en JSON.
- Diseño responsive e impresión.

## Archivos

- `index.html`: estructura.
- `styles.css`: presentación responsive.
- `data.js`: contenido del roadmap.
- `app.js`: interacción, filtros y persistencia.
