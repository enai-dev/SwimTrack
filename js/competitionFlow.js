/* ================================================================
   SWIMTRACK — Flujo guiado de competición
   Navega prueba a prueba, registra parciales + tiempo, guarda todos.
   ================================================================ */

const CompetitionFlow = {
  open(session) {
    if (!session || !session.pruebas || !session.pruebas.length) {
      alert('Esta competición no tiene pruebas configuradas. Edita la sesión para añadirlas.');
      return;
    }

    closeDrawer();
    const { backdrop, drawer } = makeShell();

    // Estado del flujo
    const state = {
      session,
      currentIdx: 0,
      reps: session.pruebas.map(p => ({
        distance: p.distance,
        style: p.style,
        start: p.start,
        poolLength: session.poolLength || 25,
        time: null,
        splits: {},
        notes: '',
        saved: false
      }))
    };

    function render() {
      const total = state.reps.length;
      const idx = state.currentIdx;
      const r = state.reps[idx];
      const savedCount = state.reps.filter(x => x.saved).length;

      const progress = Math.round(((idx + 1) / total) * 100);

      // Cabecera de la prueba actual
      const pruebaTitle = `${r.distance} m ${getDisplayStyle(r.style)}`;
      const pruebaMeta = `${getDisplayStart(r.start)} · Piscina ${r.poolLength} m`;

      // Parciales
      const splitEntries = Object.entries(r.splits || {})
        .map(([d, t]) => [Number(d), Number(t)])
        .sort((a, b) => a[0] - b[0]);

      const splitRows = splitEntries.map(([d, t]) => {
        const tm = splitTime(t);
        return `
          <div class="rf-split-row" data-split-row="${d}">
            <select class="rf-split-dist">
              ${AVAILABLE_SPLITS.map(s => `<option value="${s}" ${s === d ? 'selected' : ''}>${s} m</option>`).join('')}
            </select>
            <span class="rf-split-time">
              <input type="number" inputmode="numeric" min="0" placeholder="min" class="rf-split-min" value="${tm.min}">
              <span>:</span>
              <input type="number" inputmode="decimal" min="0" step="0.01" placeholder="seg" class="rf-split-sec" value="${tm.sec}">
            </span>
            <button type="button" class="rf-split-rm" title="Quitar">✕</button>
          </div>
        `;
      }).join('');

      const total_ = splitTime(r.time);

      // Lista de pruebas (con check si guardada)
      const pruebasList = state.reps.map((x, i) => {
        const isCurrent = i === idx;
        const cls = isCurrent ? 'cmp-flow-prueba current' : x.saved ? 'cmp-flow-prueba saved' : 'cmp-flow-prueba';
        return `
          <button type="button" class="${cls}" data-goto="${i}">
            <span class="cmp-flow-prueba-idx">${x.saved ? '✓' : (i + 1)}</span>
            <span class="cmp-flow-prueba-name">${x.distance} m ${getDisplayStyle(x.style)}</span>
            <span class="cmp-flow-prueba-time">${x.time != null ? formatTime(x.time) : '—'}</span>
          </button>
        `;
      }).join('');

      drawer.innerHTML = `
        <div class="cal-drawer-head">
          <div>
            <div class="cal-drawer-date">${esc(session.competition || session.title)}</div>
            <h3 class="cal-drawer-title">Registrar competición</h3>
            <div class="cal-drawer-meta">
              <span>${total} ${total === 1 ? 'prueba' : 'pruebas'}</span>
              <span>·</span>
              <span>${savedCount} ${savedCount === 1 ? 'guardada' : 'guardadas'}</span>
            </div>
          </div>
          <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
        </div>
        <div class="cal-drawer-body">
          <div class="cmp-flow-progress">
            <div class="cmp-flow-progress-bar"><div class="cmp-flow-progress-fill" style="width:${progress}%"></div></div>
            <div class="cmp-flow-progress-text">Prueba ${idx + 1} de ${total} · ${progress}%</div>
          </div>

          <div class="cmp-flow-list">${pruebasList}</div>

          <div class="cmp-flow-current">
            <div class="cmp-flow-current-head">
              <div>
                <div class="cmp-flow-current-title">${pruebaTitle}</div>
                <div class="cmp-flow-current-meta">${pruebaMeta}</div>
              </div>
            </div>

            <div class="cal-field"><span>Parciales (tiempo acumulado)</span>
              <div class="rf-splits" id="cfSplits">${splitRows || '<div class="rf-split-empty">Sin parciales. Añade uno si quieres comparar sectores.</div>'}</div>
              <button type="button" class="cal-add-block" id="cfAddSplit">+ Añadir parcial</button>
            </div>

            <label class="cal-field"><span>Tiempo total</span>
              <div class="rf-time">
                <input type="number" inputmode="numeric" min="0" placeholder="min" id="cfTimeMin" value="${total_.min}">
                <span>:</span>
                <input type="number" inputmode="decimal" min="0" step="0.01" placeholder="seg" id="cfTimeSec" value="${total_.sec}">
              </div>
            </label>

            <label class="cal-field"><span>Notas</span><input type="text" id="cfNotes" value="${esc(r.notes || '')}" placeholder="Opcional"></label>
          </div>
        </div>
        <div class="cal-drawer-actions">
          <button type="button" id="cfPrev" ${idx === 0 ? 'disabled' : ''}>‹ Anterior</button>
          <button type="button" class="primary" id="cfSave">${idx === total - 1 ? 'Guardar y finalizar' : 'Guardar y siguiente'}</button>
        </div>
      `;

      attachListeners();
    }

    function attachListeners() {
      drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);

      // Ir a una prueba
      drawer.querySelectorAll('[data-goto]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.currentIdx = Number(btn.dataset.goto);
          render();
        });
      });

      // Añadir parcial
      const addSplit = drawer.querySelector('#cfAddSplit');
      if (addSplit) {
        addSplit.addEventListener('click', () => {
          const r = state.reps[state.currentIdx];
          const used = Object.keys(r.splits || {}).map(Number);
          const candidates = AVAILABLE_SPLITS.filter(s => !used.includes(s));
          const next = candidates[0] || r.distance;
          r.splits[next] = r.splits[next] != null ? r.splits[next] : 0;
          render();
        });
      }

      // Filas de parciales
      drawer.querySelectorAll('.rf-split-row').forEach(row => {
        const oldDist = Number(row.dataset.splitRow);
        const distSel = row.querySelector('.rf-split-dist');
        const minInp = row.querySelector('.rf-split-min');
        const secInp = row.querySelector('.rf-split-sec');
        const rmBtn = row.querySelector('.rf-split-rm');
        const r = state.reps[state.currentIdx];

        distSel.addEventListener('change', () => {
          const newDist = Number(distSel.value);
          if (newDist === oldDist) return;
          const v = r.splits[oldDist];
          delete r.splits[oldDist];
          r.splits[newDist] = v != null ? v : 0;
          render();
        });
        const upd = () => {
          const v = combineTime(minInp.value, secInp.value);
          if (v == null) delete r.splits[oldDist];
          else r.splits[oldDist] = v;
        };
        minInp.addEventListener('input', upd);
        secInp.addEventListener('input', upd);
        rmBtn.addEventListener('click', () => {
          delete r.splits[oldDist];
          render();
        });
      });

      // Tiempo total
      const tMin = drawer.querySelector('#cfTimeMin');
      const tSec = drawer.querySelector('#cfTimeSec');
      const updTime = () => {
        const r = state.reps[state.currentIdx];
        r.time = combineTime(tMin.value, tSec.value);
      };
      tMin.addEventListener('input', updTime);
      tSec.addEventListener('input', updTime);

      // Notas
      const notes = drawer.querySelector('#cfNotes');
      notes.addEventListener('input', () => {
        state.reps[state.currentIdx].notes = notes.value;
      });

      // Anterior
      const prev = drawer.querySelector('#cfPrev');
      if (prev) {
        prev.addEventListener('click', () => {
          if (state.currentIdx > 0) {
            state.currentIdx--;
            render();
          }
        });
      }

      // Guardar
      const save = drawer.querySelector('#cfSave');
      if (save) {
        save.addEventListener('click', () => {
          const r = state.reps[state.currentIdx];
          // Validar que hay tiempo
          if (r.time == null) {
            alert('Introduce el tiempo total antes de guardar.');
            return;
          }
          // Añadir el parcial de la distancia total si no está
          if (r.splits[r.distance] == null) {
            r.splits[r.distance] = r.time;
          }
          r.saved = true;

          // Guardar este result en `results` (o actualizarlo si ya existe)
          saveResultToGlobal(r);

          if (state.currentIdx < state.reps.length - 1) {
            state.currentIdx++;
            render();
          } else {
            // Finalizar: guardar todos los pendientes y cerrar
            state.reps.forEach(x => {
              if (!x.saved && x.time != null) {
                if (x.splits[x.distance] == null) x.splits[x.distance] = x.time;
                x.saved = true;
                saveResultToGlobal(x);
              }
            });
            persist();
            closeDrawer();
            if (typeof renderCalendar === 'function') renderCalendar();
            if (typeof renderChampionships === 'function') renderChampionships();
            if (typeof renderResultsTable === 'function') renderResultsTable();
          }
        });
      }
    }

    function saveResultToGlobal(r) {
      const session = state.session;
      const now = new Date().toISOString();
      // Buscar si ya existe un result de esta sesión con la misma distancia+estilo+salida
      const existing = (results || []).find(x =>
        x.sessionId === session.id &&
        x.distance === r.distance &&
        normalizeStyle(x.style) === normalizeStyle(r.style) &&
        x.start === r.start
      );
      if (existing) {
        existing.time = r.time;
        existing.splits = Object.assign({}, r.splits);
        existing.notes = r.notes || '';
        existing.tipo = 'competition';
        existing.competition = session.competition || session.title;
        existing.poolLength = r.poolLength;
      } else {
        results.push({
          id: newId(),
          sessionId: session.id,
          date: session.date,
          tipo: 'competition',
          competition: session.competition || session.title,
          poolLength: r.poolLength,
          distance: r.distance,
          style: r.style,
          start: r.start,
          series: null,
          repetition: null,
          time: r.time,
          splits: Object.assign({}, r.splits),
          notes: r.notes || '',
          createdAt: now
        });
      }
      persist();
    }

    render();
    mount(backdrop, drawer);
  }
};