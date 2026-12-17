# CONTEXTO DEL PROYECTO — SWIMTRACK v1.0

## 1. ¿Qué es SwimTrack?

Aplicación web (PWA) para gestionar entrenamientos de natación:

- Calendario de sesiones (entrenamientos, tests, competiciones).
- Registro de resultados con parciales y tiempos.
- Rankings personales (tops) de parciales y sectores.
- Campeonatos con agrupación y comparación visual.
- Biblioteca de plantillas de entrenamiento.
- Integración con app externa de dominadas (importar JSON, ver sesiones, abrir app).
- Home con estadísticas reales.
- Sincronización entre dispositivos vía Supabase.
- Funciona offline (PWA + service worker).

## 2. Tecnologías

- **HTML, CSS y JavaScript vanilla** (sin frameworks, sin build).
- **Supabase** (Auth + Database + Realtime).
- **Vercel** (deploy).
- **PWA** (manifest + service worker + iconos).

## 3. URL en producción

https://natacion-tracker.vercel.app/

## 4. Estado actual (v1.0)

### Funcionalidades ✅

- Autenticación: registro, login, logout, sesión persistente.
- Sync con Supabase (`swim_plans.plan` en JSONB) + `localStorage` por usuario.
- Realtime entre dispositivos (con flag `isPersisting` para no revertir cambios propios).
- Calendario mes/semana con navegación ‹ › / Hoy.
- Crear/editar/duplicar/mover/eliminar sesiones (training/test).
- Crear/editar/duplicar/eliminar competiciones (nombre + piscina + pruebas).
- Flujo guiado de competición: prueba a prueba, barra de progreso, guardado por prueba.
- Registro de resultados con parciales libres (distancia + tiempo en min:seg).
- Editar/eliminar resultados desde el historial y desde la sesión del calendario.
- Rankings de parciales (todos los `AVAILABLE_SPLITS`) y sectores (bases 15/25/35/50/100/200, sin `0-total`).
- Filtros que no mezclan combinaciones (estilo + piscina + salida + parcial/sector).
- Historial con filtros, ordenación, edición, borrado, expandir (parciales/sectores).
- Campeonatos: agrupación por `competition + mes/año`, detalle, comparación visual (barras, resumen global, gráfico de diferencia por tramo).
- Biblioteca de plantillas: crear, editar, duplicar, eliminar, usar en calendario, guardar sesión como plantilla.
- Integración Dominadas: importar JSON, ver sesiones con detalle, stats en la tarjeta, abrir app externa.
- Medallas top 3 (oro/plata/bronce) en el calendario (vista mes).
- Home rediseñada: saludo, 4 stats reales, próximos días, últimos resultados, accesos directos.
- PWA offline (SW con todos los assets en caché, auto-activate).
- Diseño moderno: Geist + Inter + JetBrains Mono, turquesa, dark mode, glass drawer.

### No incluido en v1.0 ⏳

- Gráficos (evolución de tiempos, volumen semanal, distribución por estilo, dominadas).
- Exportar CSV / `.tcx`.
- Filtro "solo competición" en tops.
- Integración con Hevy (gym) — idea guardada.
- Fases de temporada.
- Strava API real (manual por ahora).

## 5. Modelo de datos (`plan` en Supabase)

```js
plan = {
  overrides: { "0-0": { t, p, type, notes, hidden? }, ... },  // legacy (12 semanas)
  sessions: [
    { id, date, type: "training"|"test"|"competition", title, blocks, notes,
      competition?, poolLength?, pruebas?: [{ distance, style, start }] }
  ],
  results: [
    { id, sessionId, date, tipo: "training"|"test"|"competition", competition?,
      poolLength, distance, style, start, time, splits, notes, createdAt }
  ],
  templates: [
    { id, title, type, tags: [], blocks, notes, createdAt }
  ],
  pullups: [
    { id, date, time, lastre, bodyWeight, totalMass, reps, avgPower, fatigue,
      sets: [{ num, time, power, velAvg, velPeak, distance, amplitude }],
      source: "import", importedAt, raw }
  ]
}
Notas:

splits es tiempo acumulado en cada distancia ({25: 13.10, 50: 27.10, ...}).

sectors no se guarda: se calcula on-the-fly con calculateSectors().

Los overrides son legacy de las 12 semanas; ya no se renderizan por defecto (solo si existen).

LOCAL_KEY incluye el user_id para aislar cuentas en el mismo navegador.

6. Estructura de archivos
text
index.html
css/
  variables.css     ← design system (colores, tipografía, radios, sombras, dark mode)
  shell.css         ← sidebar, topbar, mobile nav, page transitions
  calendar.css      ← calendario, pills, drawers, formularios de sesión/competición, medallas
  views.css         ← home (hero, stats, próximos días, recientes, quick actions)
  auth.css          ← login (ambient gradient, focus halo)
  results.css       ← formulario de resultados, análisis, tops, historial, campeonatos, flujo guiado
  templates.css     ← biblioteca de plantillas
  pullups.css       ← integración dominadas
js/
  state.js          ← globales, Supabase, sync, realtime, LOCAL_KEY por usuario
  workouts.js       ← plan base de 12 semanas (W, WHY, REG) — legacy, no se renderiza
  results-utils.js  ← calculateSectors (bases), calculateRankings, checkTop3Positions, filtros, formatos
  resultsForm.js    ← formulario de resultados (parciales libres, min/seg)
  calendarEngine.js ← calendario mes/semana, sesiones, competiciones, medallas, drawers
  resultsTable.js   ← tops, historial, edición/borrado, campeonatos, comparación visual
  templates.js      ← biblioteca: crear, editar, duplicar, eliminar, usar en calendario
  competitionFlow.js← flujo guiado de competición (prueba a prueba)
  pullups.js        ← integración dominadas (importar JSON, ver sesiones, stats, abrir app)
  app.js            ← navegación, auth, init, renderHome
sw.js               ← service worker (cache v50+, assets, auto-activate)
manifest.webmanifest
icon-192.png, icon-512.png
supabase-setup.sql
INSTRUCCIONES.md    ← este archivo
Orden de scripts en index.html:

text
state → workouts → results-utils → resultsForm → calendarEngine →
resultsTable → templates → competitionFlow → pullups → app
7. Cómo funciona la sincronización
Al cargar, localLoad() lee el localStorage del usuario (clave natacion_12_semanas_plan_v1_<user_id>).

initSupabaseAuth comprueba la sesión de Supabase.

pullCloud() lee swim_plans.plan de Supabase y actualiza ov, sessions, results, templates, pullups.

persist() guarda en localStorage (inmediato) y hace upsert a Supabase (con debounce de 500ms).

subscribeRealtime() escucha cambios en swim_plans (ignora el eco de persist() con isPersisting).

Al guardar, se llama a persist() y a las funciones de render correspondientes.

8. Cómo funciona el calendario
renderCalendar() pinta la rejilla del mes o la semana.

Cada día obtiene sus items de overrides + sessions.

Al clicar un día:

Vacío → openEmptyDay() con dos botones: "+ Nueva sesión" / "+ Nueva competición".

Una sesión → openDetail().

Varias → openList() con lista + dos botones al final.

Sesiones: openForm() (training/test, bloques).

Competiciones: openCompetitionForm() (nombre, piscina, pruebas).

Medallas: getBestMedalForDay(dayKey) calcula el mejor top 3 de los results de ese día (con caché de rankings). Se muestra un badge dorado/plateado/bronce en la celda (solo vista mes).

9. Cómo funcionan los rankings
calculateRankings(results) agrupa por style + poolLength + start + splitDistance (parciales) y style + poolLength + start + sectorKey (sectores).

calculateSectors(splits) genera sectores por bases [15, 25, 35, 50, 100, 200], sin duplicados, y elimina 0-totalDistance.

checkTop3Positions(result, rankings) devuelve las posiciones top 3 de un result en sus parciales/sectores.

getAvailableFilters(rankings, active) devuelve:

styles, poolLengths, starts: de todos los datos.

splitDistances: todos los AVAILABLE_SPLITS.

sectorKeys: solo los que existen para la combinación activa (style + poolLength + start).

Los filtros de la UI usan active para no mezclar combinaciones.

10. Cómo funciona el flujo de competición
CompetitionFlow.open(session) abre un drawer con:

Barra de progreso (prueba X de Y).

Lista de pruebas con check en las guardadas.

Prueba actual: parciales + tiempo total + notas.

Botones "‹ Anterior" / "Guardar y siguiente" / "Guardar y finalizar".

Al guardar una prueba, se añade un result con tipo: "competition" y competition: session.competition.

Al finalizar, se guardan todas las pruebas pendientes y se cierra el drawer.

Se puede cerrar a medias; los resultados guardados se quedan.

11. Cómo funciona la integración de dominadas
PULLUPS.parseFile(json) normaliza las sesiones del JSON exportado por la app de dominadas.

PULLUPS.importFromFile(file) lee el archivo, parsea, muestra preview (nuevas/actualizadas) y guarda en plan.pullups (dedupe por date + time).

PULLUPS.renderCardStats() actualiza las stats de la tarjeta de Aplicaciones.

PULLUPS.openSessionsDrawer() abre un drawer con las sesiones importadas (con detalle por repetición).

Botón "Abrir app ↗" abre https://enai-dev.github.io/analizador_dominadas/ en nueva pestaña.

12. Cómo se estiliza (para futuros rediseños)
Todo el "cómo se ve" está en css/. Cambiar colores, tipografía, radios, sombras, animaciones → variables.css.

Layout de cada página → su CSS correspondiente.

No cambiar los nombres de las clases que el JS genera (cal-pill, cal-cell, an-top-item, champ-card, cmp-flow-*, pullup-*, etc.) sin cambiar el JS.

No mezclar estilos inline en el HTML (ya se limpió en la Fase 0).

No duplicar reglas entre CSS (cada clase en un solo archivo).

Si se quiere un rediseño visual, un agente puede leer css/ + index.html y trabajar sin tocar la lógica.

13. Reglas para futuras modificaciones
No romper auth, sync, realtime ni la estructura de plan.

No tocar Supabase sin explicar el motivo (la tabla swim_plans con plan jsonb y RLS por user_id ya soporta todo).

Verificar JS después de cada cambio (F12 → Console sin errores).

Mantener responsive (móvil 375px, desktop 1380px).

Subir el SW (v51, v52...) cada vez que se toque JS/CSS/HTML.

Hacer commit después de cada cambio verificado.

No refactorizar sin necesidad. Si funciona, no lo toques.

No añadir features antes de guardar una versión estable.

14. Pendiente (futuro)
Idea	Prioridad
Gráficos (evolución, volumen, distribución, dominadas)	Media
Exportar CSV / .tcx	Media
Filtro "solo competición" en tops	Baja
Integración Hevy (gym)	Baja (idea guardada)
Fases de temporada	Baja
Strava API real	Baja (manual por ahora)
15. Historial de versiones
v1.0 (2026-12): primera versión estable.

Calendario, sesiones, competiciones, flujo guiado.

Resultados con parciales libres.

Rankings de parciales y sectores.

Campeonatos con comparación visual.

Biblioteca de plantillas.

Integración Dominadas.

Medallas top 3 en el calendario.

Home rediseñada con stats reales.

PWA offline.

Rediseño visual (5 capas CSS).

LOCAL_KEY por usuario.

Realtime con isPersisting.

Limpieza de textos de producto.

16. Cómo arrancar en local
Clonar el repo.

Abrir index.html en un navegador (o servir con npx serve / python -m http.server).

Para que funcione la auth y sync, necesitas:

SUPABASE_URL y SUPABASE_ANON_KEY en js/state.js (ya están configurados).

La tabla swim_plans en Supabase (ejecutar supabase-setup.sql si es una instalación nueva).

Realtime activado en swim_plans (Database → Replication → swim_plans).

17. Cómo desplegar
Push a main en GitHub.

Vercel detecta el cambio y despliega automáticamente.

Verificar en https://natacion-tracker.vercel.app/.

Para la PWA: instalar desde el navegador (Chrome → "Instalar app" / Safari → "Añadir a pantalla de inicio").

18. Contacto / autor
GitHub: enai-dev

App dominadas: https://enai-dev.github.io/analizador_dominadas/

App SwimTrack: https://natacion-tracker.vercel.app/