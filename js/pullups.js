/* ================================================================
   SWIMTRACK — Integración con app de dominadas
   Importa el JSON exportado, normaliza sesiones, las guarda en
   plan.pullups, y las muestra en un drawer.
   ================================================================ */

const PULLUPS = {
  // Parsear el JSON exportado
  parseFile(json) {
    if (!json || typeof json !== 'object') return null;
    const sesiones = Array.isArray(json.sesiones) ? json.sesiones : [];
    if (!sesiones.length) return null;

    const pesoPerfil = Number(json.peso_kg) || null;

    return sesiones.map(s => {
      // Fecha: "2026-12-14 19:45"
      const fechaRaw = String(s.fecha || '').trim();
      const [datePart, timePart] = fechaRaw.split(' ');
      const date = datePart || '';
      const time = timePart || '';

      const lastre = Number(s.lastre_kg) || 0;
      const bodyWeight = Number(s.masa_total_kg) || pesoPerfil || null;
      const totalMass = Number(s.masa_total_kg) || (bodyWeight ? bodyWeight + lastre : null);
      const reps = Number(s.reps) || 0;
      const avgPower = Number(s.potencia_media) || null;
      const fatigue = Number(s.fatiga) || null;

      const sets = Array.isArray(s.detalle) ? s.detalle.map(d => ({
        num: Number(d.num) || 0,
        time: Number(d.tiempo) || null,
        power: Number(d.potencia) || null,
        velAvg: Number(d.vel_media) || null,
        velPeak: Number(d.vel_pico) || null,
        distance: Number(d.distancia) || null,
        amplitude: Number(d.amplitude_norm) || null
      })) : [];

      return {
        id: newId(),
        date,
        time,
        lastre,
        bodyWeight,
        totalMass,
        reps,
        avgPower,
        fatigue,
        sets,
        source: 'import',
        importedAt: new Date().toISOString(),
        raw: s
      };
    });
  },

  // Importar (dedupe por date + time)
  importFromFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      let json;
      try {
        json = JSON.parse(e.target.result);
      } catch (err) {
        alert('El archivo no es un JSON válido.');
        return;
      }
      const parsed = PULLUPS.parseFile(json);
      if (!parsed || !parsed.length) {
        alert('El archivo no tiene el formato esperado (falta "sesiones").');
        return;
      }

      // Preview: cuántas nuevas y cuántas actualizan
      let nuevas = 0, actualizadas = 0;
      parsed.forEach(p => {
        const existing = (pullups || []).find(x => x.date === p.date && x.time === p.time);
        if (existing) actualizadas++;
        else nuevas++;
      });

      if (!confirm(`¿Importar ${parsed.length} sesiones?\n\nNuevas: ${nuevas}\nActualizadas: ${actualizadas}`)) return;

      parsed.forEach(p => {
        const idx = (pullups || []).findIndex(x => x.date === p.date && x.time === p.time);
        if (idx >= 0) {
          pullups[idx] = Object.assign({}, pullups[idx], p, { id: pullups[idx].id });
        } else {
          pullups.push(p);
        }
      });

      pullups.sort((a, b) => (b.date + ' ' + (b.time || '')).localeCompare(a.date + ' ' + (a.time || '')));
      persist();
      PULLUPS.renderCardStats();
      PULLUPS.openSessionsDrawer();
    };
    reader.readAsText(file);
  },

  // Stats para la tarjeta de Aplicaciones
  renderCardStats() {
    const el = document.getElementById('pullupsStats');
    if (!el) return;
    const list = pullups || [];
    if (!list.length) {
      el.textContent = 'Sin sesiones importadas todavía.';
      return;
    }
    const totalReps = list.reduce((a, s) => a + (Number(s.reps) || 0), 0);
    const sesiones = list.length;
    el.textContent = `Total: ${totalReps} dominadas · ${sesiones} ${sesiones === 1 ? 'sesión' : 'sesiones'}`;
  },

  // Drawer con todas las sesiones
  openSessionsDrawer() {
    closeDrawer();
    const { backdrop, drawer } = makeShell();
    const list = (pullups || []).slice().sort((a, b) => (b.date + ' ' + (b.time || '')).localeCompare(a.date + ' ' + (a.time || '')));

    const totalReps = list.reduce((a, s) => a + (Number(s.reps) || 0), 0);
    const totalSessions = list.length;

    let html = `
      <div class="cal-drawer-head">
        <div>
          <div class="cal-drawer-date">Dominadas</div>
          <h3 class="cal-drawer-title">Sesiones importadas</h3>
          <div class="cal-drawer-meta">
            <span>${totalSessions} ${totalSessions === 1 ? 'sesión' : 'sesiones'}</span>
            <span>·</span>
            <span>${totalReps} reps</span>
          </div>
        </div>
        <button class="cal-drawer-close" type="button" aria-label="Cerrar">✕</button>
      </div>
      <div class="cal-drawer-body">
    `;

    if (!list.length) {
      html += `<div class="an-empty">No hay sesiones importadas. Pulsa "Importar archivo" para añadir la primera.</div>`;
    } else {
      html += `<div class="pullup-list">${list.map((s, i) => PULLUPS.renderSession(s, i)).join('')}</div>`;
    }

    html += `</div>
      <div class="cal-drawer-actions">
        <button type="button" class="primary" id="pullupImportBtn">Importar archivo</button>
        <button type="button" id="pullupCloseBtn">Cerrar</button>
      </div>`;

    drawer.innerHTML = html;
    drawer.querySelector('.cal-drawer-close').addEventListener('click', closeDrawer);
    drawer.querySelector('#pullupCloseBtn').addEventListener('click', closeDrawer);
    drawer.querySelector('#pullupImportBtn').addEventListener('click', () => PULLUPS.triggerFileInput());

    // Listeners de cada sesión
    drawer.querySelectorAll('[data-pullup-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pullupToggle;
        const detail = drawer.querySelector(`[data-pullup-detail="${id}"]`);
        if (detail) detail.hidden = !detail.hidden;
      });
    });
    drawer.querySelectorAll('[data-pullup-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pullupDel;
        if (!confirm('¿Eliminar esta sesión de dominadas?')) return;
        pullups = (pullups || []).filter(x => x.id !== id);
        persist();
        closeDrawer();
        PULLUPS.renderCardStats();
        PULLUPS.openSessionsDrawer();
      });
    });

    mount(backdrop, drawer);
  },

  renderSession(s, i) {
    const dateStr = s.date ? fmtDayShort(new Date(s.date + 'T00:00:00')) : '—';
    const timeStr = s.time || '';
    const power = s.avgPower != null ? Math.round(s.avgPower) + ' W' : '';
    const fatigue = s.fatigue != null ? s.fatigue.toFixed(1) + '%' : '';
    const weight = s.totalMass != null ? s.totalMass + ' kg' : '';
    const lastre = s.lastre ? ` (+${s.lastre} kg)` : '';

    const setsHtml = (s.sets || []).map(d => `
      <div class="pullup-set">
        <span class="pullup-set-num">${d.num}</span>
        <span class="pullup-set-time">${d.time != null ? d.time.toFixed(2) + 's' : '—'}</span>
        <span class="pullup-set-power">${d.power != null ? Math.round(d.power) + ' W' : '—'}</span>
        <span class="pullup-set-vel">${d.velAvg != null ? d.velAvg.toFixed(2) + ' m/s' : '—'}</span>
      </div>
    `).join('');

    return `
      <div class="pullup-item">
        <div class="pullup-item-head">
          <div class="pullup-item-date">${dateStr}${timeStr ? ' · ' + timeStr : ''}</div>
          <div class="pullup-item-stats">
            <span class="pullup-item-reps">${s.reps || 0} reps</span>
            ${power ? `<span>${power}</span>` : ''}
            ${fatigue ? `<span>${fatigue}</span>` : ''}
          </div>
        </div>
        <div class="pullup-item-meta">
          ${weight ? `<span>${weight}${lastre}</span>` : ''}
          <span>${(s.sets || []).length} repeticiones detalladas</span>
        </div>
        <div class="pullup-item-actions">
          <button type="button" class="cal-row-btn" data-pullup-toggle="${s.id}">Ver detalle</button>
          <button type="button" class="cal-row-btn danger" data-pullup-del="${s.id}">✕ Eliminar</button>
        </div>
        <div class="pullup-detail" data-pullup-detail="${s.id}" hidden>
          ${setsHtml || '<div class="pullup-empty">Sin detalle por repetición.</div>'}
        </div>
      </div>
    `;
  },

  // Input file oculto
  triggerFileInput() {
    let input = document.getElementById('pullupFileInput');
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.id = 'pullupFileInput';
      input.style.display = 'none';
      input.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) PULLUPS.importFromFile(file);
        input.value = '';
      });
      document.body.appendChild(input);
    }
    input.click();
  },

  init() {
    PULLUPS.renderCardStats();
    const btnImport = document.getElementById('pullupsImport');
    if (btnImport) btnImport.addEventListener('click', () => PULLUPS.triggerFileInput());
    const btnView = document.getElementById('pullupsView');
    if (btnView) btnView.addEventListener('click', () => PULLUPS.openSessionsDrawer());
    const btnOpenApp = document.getElementById('pullupsOpenApp');
    if (btnOpenApp) {
        btnOpenApp.addEventListener('click', () => {
        window.open('https://enai-dev.github.io/analizador_dominadas/', '_blank', 'noopener');
        });
    }
    }
};

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('appsPage')) PULLUPS.init();
});