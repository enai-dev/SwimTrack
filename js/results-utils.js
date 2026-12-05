/* ================================================================
   SWIMTRACK — Results utilities
   Portado de la app de Expo (utils/calculations, splits, rankings).
   ================================================================ */

const AVAILABLE_SPLITS = [15, 25, 35, 50, 75, 100, 125, 150, 175, 200];
const STYLES = ['crol', 'mariposa', 'espalda', 'braza', 'estilos'];
const STARTS = ['abajo', 'ponton'];
const TIPOS = ['training', 'test', 'competition'];

/* ----------------------------------------------------------------
   SPLITS
   ---------------------------------------------------------------- */

function getSplitsForDistance(distance) {
  const d = Number(distance);
  return AVAILABLE_SPLITS.filter(s => s <= d);
}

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

/* Formatea segundos (número) a "M:SS.cc" o "SS.cc" para mostrar. */
function formatTime(seconds) {
  if (seconds == null || isNaN(seconds)) return '—';
  const s = Number(seconds);
  if (s < 60) return s.toFixed(2) + 's';
  const m = Math.floor(s / 60);
  const rest = (s - m * 60).toFixed(2);
  return `${m}:${rest.padStart(5, '0')}`;
}

/* Formatea una clave de sector "15-25" a "15–25 m". */
function formatSectorKey(key) {
  if (!key) return '';
  return String(key).replace('-', '–') + ' m';
}

/* Parsea "M:SS.cc", "SS.cc" o "SS" a segundos (número).
   Devuelve null si no es válido. */
function parseTimeInput(value) {
  if (value == null) return null;
  const str = String(value).trim().replace(',', '.');
  if (!str) return null;
  if (str.includes(':')) {
    const parts = str.split(':');
    if (parts.length !== 2) return null;
    const min = Number(parts[0]);
    const sec = Number(parts[1]);
    if (isNaN(min) || isNaN(sec)) return null;
    return Number((min * 60 + sec).toFixed(2));
  }
  const n = Number(str);
  return isNaN(n) ? null : Number(n.toFixed(2));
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

function getTop10Splits(rankings, style, poolLength, start, splitDistance) {
  const key = `${normalizeStyle(style)}-${poolLength}-${start}-split-${splitDistance}`;
  return rankings?.splits?.[key]?.reps?.slice(0, 10) || [];
}

function getTop10Sectors(rankings, style, poolLength, start, sectorKey) {
  const key = `${normalizeStyle(style)}-${poolLength}-${start}-sector-${sectorKey}`;
  return rankings?.sectors?.[key]?.reps?.slice(0, 10) || [];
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

function getAvailableFilters(rankings) {
  const styles = new Set();
  const poolLengths = new Set();
  const starts = new Set();
  const splitDistances = new Set();
  const sectorKeys = new Set();

  if (rankings?.splits) {
    Object.values(rankings.splits).forEach(c => {
      styles.add(normalizeStyle(c.style));
      poolLengths.add(String(c.poolLength));
      starts.add(c.start);
      splitDistances.add(Number(c.splitDistance));
    });
  }
  if (rankings?.sectors) {
    Object.values(rankings.sectors).forEach(c => {
      styles.add(normalizeStyle(c.style));
      poolLengths.add(String(c.poolLength));
      starts.add(c.start);
      sectorKeys.add(c.sectorKey);
    });
  }

  return {
    styles: Array.from(styles),
    poolLengths: Array.from(poolLengths).sort((a, b) => Number(a) - Number(b)),
    starts: Array.from(starts),
    splitDistances: Array.from(splitDistances).sort((a, b) => a - b),
    sectorKeys: Array.from(sectorKeys).sort()
  };
}