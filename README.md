# DOCUMENTACIÓN DE SWIMTRACK — v1.0

Este archivo contiene toda la documentación del proyecto en un solo sitio:
- README (para GitHub)
- LICENSE (MIT)
- CHANGELOG (historial de versiones)
- INSTRUCCIONES (contexto técnico completo)

Cada sección está marcada con `=== ARCHIVO: ... ===` para que puedas copiarla
a su archivo correspondiente si quieres.

---

=== ARCHIVO: README.md ===

# 🏊‍♂️ SwimTrack

**Tu entrenamiento de natación, en un solo lugar.**

SwimTrack es una aplicación web (PWA) para nadadores que quieren **planificar sus sesiones, registrar sus tiempos y analizar su progreso**. Calendario, resultados, rankings personales, campeonatos, plantillas de entrenamiento y más.

## ✨ Características

- 📅 **Calendario** de sesiones y competiciones (vista mes/semana).
- 🏁 **Competiciones** con flujo guiado prueba a prueba.
- ⏱️ **Registro de resultados** con parciales libres (min:seg).
- 🏆 **Rankings personales** de parciales y sectores (top 3 con medallas).
- 📊 **Historial** con filtros, ordenación, edición y borrado.
- 🥇 **Campeonatos** agrupados por nombre y fecha, con comparación visual.
- 📚 **Biblioteca de plantillas** reutilizables.
- 🏋️ **Integración con dominadas**: importa tus sesiones desde el JSON de tu app.
- 🏠 **Home** con estadísticas reales (sesiones, resultados, oros, competiciones).
- 🌙 **Modo oscuro** y diseño responsive.
- 📱 **PWA**: instalable en móvil y funciona offline.
- ☁️ **Sincronización** entre dispositivos con Supabase.

## 🚀 Demo

https://natacion-tracker.vercel.app/

## 🛠️ Tecnologías

- **HTML, CSS y JavaScript vanilla** (sin frameworks, sin build).
- **Supabase** (Auth + Database + Realtime).
- **Vercel** (deploy).
- **PWA** (manifest + service worker).

## 📦 Instalación local

1. Clona el repo:
   ```bash
   git clone https://github.com/enai-dev/natacion-tracker.git
   cd natacion-tracker
Abre index.html en un navegador, o sirve la carpeta:

bash
npx serve
Configura Supabase:

Crea un proyecto en supabase.com.

Ejecuta supabase-setup.sql en el SQL Editor.

Copia tu SUPABASE_URL y SUPABASE_ANON_KEY en js/state.js.

Activa Realtime en la tabla swim_plans (Database → Replication).

📖 Documentación
INSTRUCCIONES.md — contexto técnico completo del proyecto.

supabase-setup.sql — esquema de Supabase.

🗺️ Roadmap
☑ v1.0 — Calendario, sesiones, competiciones, resultados, tops, campeonatos, plantillas, dominadas, medallas, home.
□ v1.1 — Gráficos (evolución, volumen, distribución).
□ v1.2 — Exportar CSV / .tcx.
□ v2.0 — Integración con Hevy (gym), fases de temporada, Strava API.
📄 Licencia
MIT — usa, modifica y comparte libremente.

👤 Autor
GitHub: @enai-dev

App de dominadas: analizador_dominadas