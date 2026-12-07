/* ================================================================
   SWIMTRACK — Results utilities (sin "base", parciales libres)
   ================================================================ */

const AVAILABLE_SPLITS = [15, 25, 35, 50, 75, 100, 125, 150, 175, 200];
const STYLES = ['crol', 'mariposa', 'espalda', 'braza', 'estilos'];
const STARTS = ['abajo', 'ponton'];
const TIPOS = ['training', 'test', 'competition'];

/* ----------------------------------------------------------------
   SPLITS
   ---------------------------------------------------------------- */

function calculateSectors(splits) {
  const distances = Object.keys(splits)
    .map(Number)
    .filter(d => splits[d] != null && !isNaN(splits[d]))
    .sort((a, b) => a - b);

  const sectors = {};
  for (let i = 0; i < distances.length; i++) {
    const currentDistance = distances[i];
    const currentTime = Number(splits[currentDistance]);
    if (i === 0) {
      sectors[`0-${currentDistance}`] = currentTime;
    } else {
      const previousDistance = distances[i - 1];
      const previousTime = Number(splits[previousDistance]);
      sectors[`${previousDistance}-${currentDistance}`] = Number(
        (currentTime - previousTime).toFixed(2)
      );
    }
  }
  return sectors;
}

/* ----------------------------------------------------------------
   NORMALIZACIÓN Y FORMATO
   ---------------------------------------------------------------- */

function normalizeStyle(style) {
  if (!style) return '';
  const v = String(style).trim().toLowerCase();
  if (v === 'crol' || v === 'libre' || v === 'freestyle') return 'crol';
  if (v === 'mariposa') return 'mariposa';
  if (v === 'espalda') return 'espalda';
  if (v === 'braza') return 'braza';
  if (v === 'estilos' || v === 'combinado') return 'estilos';
  return v;
}

function getDisplayStyle(style) {
  const n = normalizeStyle(style);
  if (n === 'crol') return 'Crol / Libre';
  if (n === 'mariposa') return 'Mariposa';
  if (n === 'espalda') return 'Espalda';
  if (n === 'braza') return 'Braza';
  if (n === 'estilos') return 'Estilos';
  return style;
}

function getDisplayStart(start) {
  if (start === 'abajo') return 'Desde abajo';
  if (start === 'ponton') return 'Desde el pontón';
  return start || '—';
}

function getDisplayTipo(tipo) {
  if (tipo === 'training') return 'Entrenamiento';
  if (tipo === 'test') return 'Test';
  if (tipo === 'competition') return 'Competición';
  return tipo || '—';
}

function formatTime(seconds) {
  if (seconds == null || isNaN(seconds)) return '—';
  const s = Number(seconds);
  if (s < 60) return s.toFixed(2) + 's';
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(2);
  return `${m}:${rest.padStart(5, '0')}`;
}

function formatSectorKey(key) {
  if (!key) return '';
  return String(key).replace('-', '–') + ' m';
}

function splitTime(seconds) {
  if (seconds == null || isNaN(seconds)) return { min: '', sec: '' };
  const s = Number(seconds);
  const min = Math.floor(s / 60);
  const sec = Number((s - min * 60).toFixed(2));
  return { min: min || '', sec: sec || '' };
}

function combineTime(min, sec) {
  const m = Number(min) || 0;
  const s = Number(sec) || 0;
  if (!m && !s) return null;
  return Number((m * 60 + s).toFixed(2));
}

/* ----------------------------------------------------------------
   RANKINGS
   ---------------------------------------------------------------- */

function calculateRankings(results) {
  const allReps = [];
  if (Array.isArray(results)) {
    results.forEach((r) => {
      if (!r || r.time == null) return;
      allReps.push(Object.assign({}, r, {
        normalizedStyle: normalizeStyle(r.style)
      }));
    });
  }

  const rankings = { splits: {}, sectors: {} };

  allReps.forEach((rep) => {
    if (rep.splits) {
      Object.entries(rep.splits).forEach(([splitDistance, time]) => {
        if (!time || time === 0) return;
        const style = rep.normalizedStyle;
        const key = `${style}-${rep.poolLength}-${rep.start}-split-${splitDistance}`;
        if (!rankings.splits[key]) {
          rankings.splits[key] = {
            style,
            displayStyle: getDisplayStyle(style),
            poolLength: rep.poolLength,
            start: rep.start,
            splitDistance: Number(splitDistance),
            type: 'split',
            reps: []
          };
        }
        rankings.splits[key].reps.push({
          time,
          fecha: rep.date,
          resultId: rep.id,
          sessionId: rep.sessionId || null,
          distance: rep.distance,
          totalTime: rep.time,
          splits: rep.splits,
          poolLength: rep.poolLength,
          start: rep.start,
          style: rep.style
        });
      });
    }
  });

  allReps.forEach((rep) => {
    if (!rep.splits) return;
    const sectors = calculateSectors(rep.splits);
    Object.entries(sectors).forEach(([sectorKey, time]) => {
      if (!time || time === 0) return;
      const style = rep.normalizedStyle;
      const key = `${style}-${rep.poolLength}-${rep.start}-sector-${sectorKey}`;
      if (!rankings.sectors[key]) {
        rankings.sectors[key] = {
          style,
          displayStyle: getDisplayStyle(style),
          poolLength: rep.poolLength,
          start: rep.start,
          sectorKey,
          type: 'sector',
          reps: []
        };
      }
      rankings.sectors[key].reps.push({
        time,
        fecha: rep.date,
        resultId: rep.id,
        sessionId: rep.sessionId || null,
        distance: rep.distance,
        totalTime: rep.time,
        splits: rep.splits,
        poolLength: rep.poolLength,
        start: rep.start,
        style: rep.style
      });
    });
  });

  Object.values(rankings.splits).forEach(cat => {
    cat.reps.sort((a, b) => a.time - b.time);
    cat.reps.forEach((r, i) => { r.position = i + 1; });
  });
  Object.values(rankings.sectors).forEach(cat => {
    cat.reps.sort((a, b) => a.time - b.time);
    cat.reps.forEach((r, i) => { r.position = i + 1; });
  });

  return rankings;
}

function checkTop3Positions(rep, rankings) {
  if (!rankings || !rep) return null;
  const normalizedStyle = normalizeStyle(rep.style);
  const positions = { splits: {}, sectors: {} };

  if (rep.splits) {
    Object.keys(rep.splits).forEach((splitDistance) => {
      const key = `${normalizedStyle}-${rep.poolLength}-${rep.start}-split-${splitDistance}`;
      const cat = rankings.splits[key];
      if (!cat) return;
      const found = cat.reps.find(r => r.resultId === rep.id);
      if (found && found.position <= 3) positions.splits[splitDistance] = found.position;
    });
  }

  if (rep.splits) {
    const sectors = calculateSectors(rep.splits);
    Object.keys(sectors).forEach((sectorKey) => {
      const key = `${normalizedStyle}-${rep.poolLength}-${rep.start}-sector-${sectorKey}`;
      const cat = rankings.sectors[key];
      if (!cat) return;
      const found = cat.reps.find(r => r.resultId === rep.id);
      if (found && found.position <= 3) positions.sectors[sectorKey] = found.position;
    });
  }

  if (Object.keys(positions.splits).length === 0 && Object.keys(positions.sectors).length === 0) {
    return null;
  }
  return positions;
}

/* ----------------------------------------------------------------
   FILTROS: solo lo que existe para la combinación activa
   ---------------------------------------------------------------- */

/* Filtros para la vista de TOPS:
   - styles, poolLengths, starts: de todos los datos.
   - splitDistances: solo los parciales que existen para
     style + poolLength + start seleccionados (si hay filtro; si no, todos).
   - sectorKeys: solo los sectores que existen para
     style + poolLength + start + (si hay) splitDistance.
   - Así los sectores de 200 libre no se mezclan con los de 50 mariposa.
*/
function getAvailableFilters(rankings, active = {}) {
  const styles = new Set();
  const poolLengths = new Set();
  const starts = new Set();
  const splitDistances = new Set();
  const sectorKeys = new Set();

  const matchesStyle = (style) => !active.style || normalizeStyle(style) === normalizeStyle(active.style);
  const matchesPool = (pool) => !active.poolLength || String(pool) === String(active.poolLength);
  const matchesStart = (start) => !active.start || start === active.start;

  if (rankings?.splits) {
    Object.values(rankings.splits).forEach(c => {
      styles.add(normalizeStyle(c.style));
      poolLengths.add(String(c.poolLength));
      starts.add(c.start);
      if (matchesStyle(c.style) && matchesPool(c.poolLength) && matchesStart(c.start)) {
        splitDistances.add(Number(c.splitDistance));
      }
    });
  }
  if (rankings?.sectors) {
    Object.values(rankings.sectors).forEach(c => {
      styles.add(normalizeStyle(c.style));
      poolLengths.add(String(c.poolLength));
      starts.add(c.start);
      if (matchesStyle(c.style) && matchesPool(c.poolLength) && matchesStart(c.start)) {
        sectorKeys.add(c.sectorKey);
      }
    });
  }

  const sortSectors = (a, b) => {
    const aStart = Number(a.split('-')[0]);
    const bStart = Number(b.split('-')[0]);
    if (aStart !== bStart) return aStart - bStart;
    return Number(a.split('-')[1]) - Number(b.split('-')[1]);
  };

  return {
    styles: Array.from(styles).sort(),
    poolLengths: Array.from(poolLengths).sort((a, b) => Number(a) - Number(b)),
    starts: Array.from(starts).sort(),
    splitDistances: Array.from(splitDistances).sort((a, b) => a - b),
    sectorKeys: Array.from(sectorKeys).sort(sortSectors)
  };
}