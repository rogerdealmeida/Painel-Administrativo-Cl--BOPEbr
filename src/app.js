import { COC_ART_DATA, EMBEDDED_DATA_B64 } from './data.js';

const SCORE_KEYS = [
  'Guerra 1 - Seg', 'Guerra 1 - Qua',
  'Guerra 2 - Seg', 'Guerra 2 - Qua',
  'Guerra 3 - Seg', 'Guerra 3 - Qua',
  'Guerra 4 - Seg', 'Guerra 4 - Qua',
  'Punição',
  'Raid 1', 'Raid 2', 'Raid 3', 'Raid 4',
  'Jogos de clã', 'Evento especial'
];
const WAR_KEYS = SCORE_KEYS.slice(0, 8);
const RAID_KEYS = ['Raid 1', 'Raid 2', 'Raid 3', 'Raid 4'];

const DONUT_BANDS = [
  { id: 'excellent', label: '≥ 90%', name: 'Excelente', min: 90, max: 100, color: '#22c55e' },
  { id: 'strong', label: '70% – 89%', name: 'Bom', min: 70, max: 90, color: '#0ea5e9' },
  { id: 'mid', label: '50% – 69%', name: 'Regular', min: 50, max: 70, color: '#f97316' },
  { id: 'low', label: '< 50%', name: 'Abaixo', min: 0, max: 50, color: '#ef4444' }
];

const ADHERENCE_GROUPS = [
  { id: 'excellent', name: 'Excelente', range: '70% a 100%', min: 70, max: 100, color: '#22c55e' },
  { id: 'good', name: 'Bom', range: '50% a 69%', min: 50, max: 70, color: '#0ea5e9' },
  { id: 'regular', name: 'Regular', range: '30% a 49%', min: 30, max: 50, color: '#f59e0b' },
  { id: 'bad', name: 'Ruim', range: '0% a 29%', min: 0, max: 30, color: '#ef4444' }
];

const KPI_IMAGES = {
  barbarian: '/src/assets/images/kpi_barbarian_1798472497472.jpg',
  archerQueen: '/src/assets/images/kpi_archer_queen_1798472498207.jpg',
  blueDragon: '/src/assets/images/kpi_blue_dragon_1798472497826.jpg',
  barbarianKing: '/src/assets/images/kpi_barbarian_king_1798472499026.jpg',
  minionPrince: '/src/assets/images/kpi_minion_prince_1798474713289.jpg',
  royalChampion: '/src/assets/images/kpi_royal_champion_1798474823167.jpg'
};

const RAID_STAGE_STYLES = [
  { name: '1ª Etapa', bg: 'linear-gradient(90deg, #16a34a, #4ade80)', glow: 'rgba(34,197,94,0.4)' },
  { name: '2ª Etapa', bg: 'linear-gradient(90deg, #0284c7, #38bdf8)', glow: 'rgba(14,165,233,0.4)' },
  { name: '3ª Etapa', bg: 'linear-gradient(90deg, #7c3aed, #a78bfa)', glow: 'rgba(139,92,246,0.4)' },
  { name: '4ª Etapa', bg: 'linear-gradient(90deg, #ea580c, #fbbf24)', glow: 'rgba(249,115,22,0.4)' }
];

const TAB_META = {
  overview: ['Clã BOPEbr', 'Dashboard Administrativo · Dados da planilha'],
  activities: ['Atividades do Clã', 'Participação por categoria e por etapa prevista'],
  evolution: ['Evolução do Clã', 'Histórico mensal independente dos indicadores'],
  ranking: ['Ranking do Clã', 'Classificação por pontuação e critério de desempate por aderência'],
  'adherence-analysis': ['Aderência', 'Distribuição dos membros nas quatro faixas de desempenho'],
  wars: ['Guerras', 'Presença individual nas batalhas previstas do mês'],
  raids: ['Raides', 'Participação nas quatro etapas de raide do mês'],
  'clan-games': ['Jogos de Clã', 'Participação individual nos Jogos de Clã'],
  league: ['Liga de Clãs', 'Elegibilidade: aderência igual ou superior a 60%'],
  integrity: ['Consistência dos Dados', 'Validação de duplicidades, pesos e campos da planilha']
};

let DATA = null;
let activeTab = 'overview';
let showAllAlerts = false;
let tableSearch = '';

const $ = id => document.getElementById(id);
const fmt = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const fmtInt = n => Math.round(Number(n || 0)).toLocaleString('pt-BR');
const pct = n => (n === null || n === undefined || !Number.isFinite(Number(n)))
  ? '—'
  : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
const pctShort = n => (n === null || n === undefined || !Number.isFinite(Number(n)))
  ? '—'
  : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

function monthShort(month) {
  return String(month || '').slice(0, 3);
}

function cocArtImg(key, alt, cls = '') {
  const b64 = COC_ART_DATA[key];
  return b64
    ? `<img class="${cls}" src="data:image/png;base64,${b64}" alt="${esc(alt)}" loading="lazy" decoding="async">`
    : '';
}

function weightOf(month, key) {
  const idx = SCORE_KEYS.indexOf(key);
  return idx < 0 ? 0 : Number((DATA.weights?.[month]?.values || [])[idx] || 0);
}

function scoreOf(row) {
  const weights = DATA.weights?.[row.Mes]?.values || [];
  return SCORE_KEYS.reduce((sum, key, i) => sum + Number(row[key] || 0) * Number(weights[i] || 0), 0);
}

function monthMax(month) {
  return Number(DATA.weights?.[month]?.max || 0);
}

function adherenceOf(row) {
  const max = monthMax(row.Mes);
  if (max <= 0) return null;
  const score = scoreOf(row);
  return Math.max(0, Math.min(1, score / max)) * 100;
}

function leagueAdherenceOf(row) {
  const raw = row['Aderência'];
  if (raw !== null && raw !== undefined && String(raw).trim() !== '') {
    const src = typeof raw === 'string' ? raw.trim().replace(',', '.') : raw;
    const hasPct = typeof src === 'string' && src.includes('%');
    const val = Number(String(src).replace('%', ''));
    if (Number.isFinite(val)) {
      const normalized = hasPct ? val : (val <= 1 ? val * 100 : val);
      return Math.max(0, Math.min(100, normalized));
    }
  }
  return adherenceOf(row);
}

function participate(row, key) {
  return Number(row[key]) === 1;
}

function raidCount(row) {
  return RAID_KEYS.filter(k => participate(row, k)).length;
}

function monthRows(m) {
  return DATA.rows.filter(r => r.Mes === m);
}

function prevMonthOf(m) {
  const idx = DATA.months.indexOf(m);
  return idx > 0 ? DATA.months[idx - 1] : null;
}

function selectedRows() {
  const m = $('month').value;
  const p = $('player').value;
  return DATA.rows.filter(r => r.Mes === m && (p === 'Todos' || String(r.Nick || '') === p));
}

function sortedRows(rows) {
  return [...rows].sort((a, b) =>
    scoreOf(b) - scoreOf(a) ||
    (adherenceOf(b) || 0) - (adherenceOf(a) || 0) ||
    String(a.Nick || '').localeCompare(String(b.Nick || ''), 'pt-BR')
  );
}

function average(values) {
  const valid = values.filter(x => x !== null && Number.isFinite(x));
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
}

function activityStats(rows, keyList, month) {
  const activeKeys = keyList.filter(k => weightOf(month, k) > 0);
  const opportunities = rows.length * activeKeys.length;
  const count = rows.reduce((sum, r) => sum + activeKeys.filter(k => participate(r, k)).length, 0);
  return {
    active: activeKeys.length > 0,
    activeKeys,
    opportunities,
    count,
    rate: opportunities ? (count / opportunities) * 100 : null
  };
}

function statsFor(month, player = 'Todos') {
  const rows = monthRows(month).filter(r => player === 'Todos' || String(r.Nick || '') === player);
  const rank = sortedRows(rows);
  const validAdh = rows.map(adherenceOf).filter(v => v !== null);
  const raids = rows.reduce((n, r) => n + raidCount(r), 0);
  const slots = rows.length * 4;
  const war = activityStats(rows, WAR_KEYS, month);
  const raidActivity = activityStats(rows, RAID_KEYS, month);
  const games = activityStats(rows, ['Jogos de clã'], month);
  const event = activityStats(rows, ['Evento especial'], month);
  const penalties = rows.filter(r => Number(r['Punição'] || 0) > 0);
  const groups = ADHERENCE_GROUPS.map(g => {
    const members = rank.filter(r => {
      const v = adherenceOf(r);
      return v !== null && v >= g.min && (g.max === 100 ? v <= 100 : v < g.max);
    });
    return { ...g, players: members, count: members.length };
  });
  return {
    month, player, rows, rank,
    players: rows.length,
    points: rows.reduce((n, r) => n + scoreOf(r), 0),
    maxPts: monthMax(month),
    avg: average(validAdh),
    validAdh,
    perfect: validAdh.filter(v => v >= 99.9).length,
    raids, slots,
    raidRate: slots ? (raids / slots) * 100 : null,
    war, raidActivity, games, event, penalties, groups,
    top: rank[0] || null
  };
}

function monthlyTrend() {
  const selectedPlayer = $('player').value;
  return DATA.months.map(m => {
    const rows = monthRows(m).filter(r => selectedPlayer === 'Todos' || String(r.Nick || '') === selectedPlayer);
    const values = rows.map(adherenceOf).filter(v => v !== null);
    const raids = rows.reduce((n, r) => n + raidCount(r), 0);
    return {
      month: m,
      adherence: average(values),
      raids,
      players: rows.length,
      raidRate: rows.length ? (raids / (rows.length * 4)) * 100 : null,
      points: rows.reduce((n, r) => n + scoreOf(r), 0)
    };
  });
}

function formatDelta(cur, prev, unit = '', isPoints = false) {
  if (prev === null || prev === undefined || cur === null || cur === undefined || !Number.isFinite(cur) || !Number.isFinite(prev)) {
    return { cls: 'flat', text: 'Primeiro mês da base' };
  }
  const diff = cur - prev;
  if (Math.abs(diff) < 0.05) {
    return { cls: 'flat', text: `= Estável vs mês anterior` };
  }
  const arrow = diff > 0 ? '↑' : '↓';
  const sign = diff > 0 ? '+' : '';
  const cls = diff > 0 ? 'up' : 'down';
  if (isPoints) {
    return { cls, text: `${arrow} ${sign}${diff.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} p.p.` };
  }
  return { cls, text: `${arrow} ${sign}${fmtInt(diff)}${unit}` };
}

function adherenceBadgeClass(val) {
  if (val === null || !Number.isFinite(val)) return 'warn';
  if (val >= 90) return 'great';
  if (val >= 70) return 'ok';
  if (val >= 50) return 'warn';
  return 'danger';
}

/* ==================== SVG ICONS ==================== */
const ICONS = {
  users: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  swords: '<svg viewBox="0 0 24 24"><path d="m14.5 17.5 3 3 3-3-3-3m-13 0 3-3 3 3-3 3m-4-11 9.5 9.5m0-9.5L4 17M17 3l4 4-2 2-4-4 2-2ZM3 7l4-4 2 2-4 4-2-2Z"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-7-3h6"/></svg>',
  trend: '<svg viewBox="0 0 24 24"><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  megaphone: '<svg viewBox="0 0 24 24"><path d="m3 11 18-5v12L3 14v-3Z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4m0 4h.01"/></svg>',
  crown: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18Zm1 2a1 1 0 0 0 1 1h14a1 1 0 1 0 0-2H5a1 1 0 0 0-1 1Z"/></svg>',
  gamepad: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M7 12h4m-2-2v4m6-3h.01m3 2h.01"/></svg>'
};

/* ==================== TOOLTIP ==================== */
function ensureTooltip() {
  let tip = $('chart-tooltip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'chart-tooltip';
    tip.className = 'chart-tooltip';
    document.body.appendChild(tip);
  }
  return tip;
}

function bindChartTooltips(root) {
  const tip = ensureTooltip();
  root.querySelectorAll('[data-tip]').forEach(el => {
    el.addEventListener('pointerenter', e => {
      tip.innerHTML = el.getAttribute('data-tip');
      tip.classList.add('visible');
      positionTip(e, tip);
    });
    el.addEventListener('pointermove', e => positionTip(e, tip));
    el.addEventListener('pointerleave', () => tip.classList.remove('visible'));
  });
}

function positionTip(e, tip) {
  const pad = 14;
  let x = e.clientX + pad;
  let y = e.clientY - tip.offsetHeight - 10;
  if (x + tip.offsetWidth > window.innerWidth - 10) x = e.clientX - tip.offsetWidth - pad;
  if (y < 10) y = e.clientY + pad;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

/* ==================== CHARTS ==================== */
function comboChartSvg(data) {
  if (!data.length) return '<div class="empty">Sem dados para o gráfico.</div>';
  const W = 740, H = 264, L = 44, R = 16, T = 26, B = 34;
  const innerW = W - L - R, innerH = H - T - B;
  const maxRaids = Math.max(1, ...data.map(d => d.raids || 0));
  const step = innerW / data.length;
  const barW = Math.min(44, step * 0.56);

  const gridLines = [0, 25, 50, 75, 100].map(v => {
    const y = T + innerH - (v / 100) * innerH;
    return `<line class="gridline" x1="${L}" y1="${y.toFixed(1)}" x2="${W - R}" y2="${y.toFixed(1)}"/>
      <text class="axis-label" x="${L - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${v}%</text>`;
  }).join('');

  const bars = data.map((d, i) => {
    const cx = L + step * i + step / 2;
    const x = cx - barW / 2;
    const h = d.raids > 0 ? Math.max(22, (d.raids / maxRaids) * innerH * 0.48) : 4;
    const y = T + innerH - h;
    const tip = escHTML(`<strong>${esc(d.month)}</strong>Aderência: ${pct(d.adherence)}<br>Raides: ${fmtInt(d.raids)} / ${fmtInt(d.players * 4)}<br>Membros: ${d.players}`);
    return `<g>
      <rect class="chart-bar-rect" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="url(#raidBlueGrad)" data-tip="${tip}"/>
      ${d.raids > 0 ? `<text class="bar-val" x="${cx.toFixed(1)}" y="${(T + innerH - 8).toFixed(1)}" text-anchor="middle">${fmtInt(d.raids)}</text>` : ''}
      <text class="x-label" x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle">${esc(monthShort(d.month))}</text>
    </g>`;
  }).join('');

  const pts = data.map((d, i) => ({
    x: L + step * i + step / 2,
    y: d.adherence === null ? null : T + innerH - (d.adherence / 100) * innerH,
    d
  })).filter(p => p.y !== null);

  const linePath = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const dots = pts.map(p => {
    const tip = escHTML(`<strong>${esc(p.d.month)}</strong>Aderência média: ${pct(p.d.adherence)}<br>Pontos: ${fmt(p.d.points)}`);
    return `<circle class="trend-dot" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" data-tip="${tip}"/>
      <text class="line-val" x="${p.x.toFixed(1)}" y="${(p.y - 12).toFixed(1)}" text-anchor="middle">${pctShort(p.d.adherence)}</text>`;
  }).join('');

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução da aderência e das participações em raides por mês">
    <defs>
      <linearGradient id="raidBlueGrad" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stop-color="#38bdf8"/>
        <stop offset="45%" stop-color="#2563eb"/>
        <stop offset="100%" stop-color="#1d4ed8"/>
      </linearGradient>
    </defs>
    ${gridLines}
    ${bars}
    ${pts.length > 1 ? `<path class="trend-path" d="${linePath}"/>` : ''}
    ${dots}
  </svg>`;
}

function lineSvg(data, key, color, formatFn, min = 0, maxOverride = null) {
  const valid = data.filter(x => x[key] !== null && x[key] !== undefined && Number.isFinite(Number(x[key])));
  if (!valid.length) return '<div class="empty">Sem dados para este gráfico.</div>';
  const W = 700, H = 228, L = 48, R = 20, T = 26, B = 34;
  const innerW = W - L - R, innerH = H - T - B;
  const max = maxOverride ?? Math.max(1, ...valid.map(x => Number(x[key]) || 0));
  const span = Math.max(1, max - min);
  const gradId = 'grad_' + key.replace(/[^a-z0-9]/gi, '');

  const grid = [0, 0.5, 1].map(k => {
    const y = T + innerH - k * innerH;
    const v = min + span * k;
    return `<line class="gridline" x1="${L}" y1="${y.toFixed(1)}" x2="${W - R}" y2="${y.toFixed(1)}"/>
      <text class="axis-label" x="${L - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${esc(formatFn(v))}</text>`;
  }).join('');

  const pts = valid.map((d, i) => ({
    x: L + (valid.length === 1 ? innerW / 2 : (i * innerW) / (valid.length - 1)),
    y: T + innerH - ((Number(d[key]) - min) / span) * innerH,
    d
  }));
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${path} L${pts[pts.length - 1].x.toFixed(1)},${(T + innerH).toFixed(1)} L${pts[0].x.toFixed(1)},${(T + innerH).toFixed(1)} Z`;

  const dots = pts.map(p => {
    const tip = escHTML(`<strong>${esc(p.d.month)}</strong>${esc(formatFn(p.d[key]))}`);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${color}" stroke="#0b101b" stroke-width="2" data-tip="${tip}" style="cursor:pointer"/>
      <text class="line-val" x="${p.x.toFixed(1)}" y="${(p.y - 11).toFixed(1)}" text-anchor="middle">${esc(formatFn(p.d[key]))}</text>
      <text class="x-label" x="${p.x.toFixed(1)}" y="${H - 10}" text-anchor="middle">${esc(monthShort(p.d.month))}</text>`;
  }).join('');

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">
    <defs>
      <linearGradient id="${gradId}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    ${grid}
    ${pts.length > 1 ? `<path d="${areaPath}" fill="url(#${gradId})"/><path class="line-path-generic" stroke="${color}" d="${path}"/>` : ''}
    ${dots}
  </svg>`;
}

function donutSvg(segments) {
  const r = 52;
  const C = 2 * Math.PI * r;
  const total = segments.reduce((n, s) => n + s.count, 0);
  if (!total) {
    return `<svg viewBox="0 0 144 144"><circle cx="72" cy="72" r="${r}" fill="none" stroke="#1e293b" stroke-width="20"/></svg>`;
  }
  let offset = 0;
  const arcs = segments.map(s => {
    if (!s.count) return '';
    const frac = s.count / total;
    const len = frac * C;
    const arc = `<circle cx="72" cy="72" r="${r}" fill="none" stroke="${s.color}" stroke-width="22" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" />`;
    offset += len;
    return arc;
  }).join('');
  return `<svg viewBox="0 0 144 144" role="img" aria-label="Distribuição de aderência dos jogadores">${arcs}</svg>`;
}

function escHTML(str) {
  return String(str).replace(/"/g, '&quot;');
}

/* ==================== UI BUILDERS ==================== */
function heroKpi({ title, value, deltaObj, img, glyph, border, glow, artBg, accent, titleAttr = '' }) {
  return `<article class="hero-kpi" style="--kpi-border:${border};--kpi-glow:${glow};--kpi-art-bg:${artBg};--kpi-accent:${accent}">
    <div class="hero-kpi-art">
      <img src="${img}" alt="${esc(title)}" loading="eager" decoding="async" onerror="this.style.display='none'">
    </div>
    <div class="hero-kpi-body">
      <div class="hero-kpi-title">${esc(title)}</div>
      <div class="hero-kpi-main">
        <div class="hero-kpi-value" title="${esc(titleAttr || value)}">${esc(value)}</div>
        <span class="hero-kpi-glyph" aria-hidden="true">${glyph}</span>
      </div>
      <div class="hero-kpi-delta ${deltaObj.cls}" title="${esc(deltaObj.text)}">${esc(deltaObj.text)}</div>
    </div>
  </article>`;
}

function secondaryKpi(label, value, sub, artKey, color) {
  return `<article class="kpi-card" style="--kpi-border:${color}">
    <div class="kpi-card-top">
      <span class="kpi-card-label">${esc(label)}</span>
      ${artKey ? cocArtImg(artKey, label, 'kpi-card-art') : ''}
    </div>
    <div class="kpi-card-value">${esc(value)}</div>
    <div class="kpi-card-sub">${esc(sub)}</div>
  </article>`;
}

function panelBox(title, sub, body, { gold = false, icon = '', action = '', extraClass = '' } = {}) {
  return `<article class="panel ${gold ? 'panel-gold' : ''} ${extraClass}">
    <div class="panel-head">
      <div class="panel-title-wrap">
        ${icon ? `<span class="panel-icon" aria-hidden="true">${icon}</span>` : ''}
        <div>
          <h2>${title}</h2>
          ${sub ? `<div class="panel-sub">${sub}</div>` : ''}
        </div>
      </div>
      ${action}
    </div>
    ${body}
  </article>`;
}

function podiumHtml(s) {
  const top = s.rank.slice(0, 3);
  if (!top.length) return '<div class="empty">Sem jogadores para o filtro selecionado.</div>';

  const slots = [
    { row: top[1], cls: 'second', place: '2', img: KPI_IMAGES.archerQueen, isCoc: false },
    { row: top[0], cls: 'first', place: '1', img: KPI_IMAGES.barbarianKing, isCoc: false },
    { row: top[2], cls: 'third', place: '3', img: KPI_IMAGES.royalChampion, isCoc: false }
  ];

  return `<div class="podium-stage">${slots.map(item => {
    const r = item.row;
    if (!r) return '<div></div>';
    const adh = adherenceOf(r);
    const pts = scoreOf(r);
    const avatar = item.isCoc
      ? cocArtImg(item.cocKey, r.Nick || '3º lugar', 'coc-contain')
      : `<img src="${item.img}" alt="${esc(r.Nick || '')}" onerror="this.style.display='none'">`;
    return `<div class="podium-col ${item.cls}" title="${esc(r.Nick)} · ${fmt(pts)} pts · ${pct(adh)}">
      <div class="podium-hero">
        ${item.place === '1' ? `<span class="podium-crown" aria-hidden="true">${ICONS.crown}</span>` : ''}
        <div class="podium-hero-frame">${avatar}</div>
      </div>
      <div class="podium-plate">
        <div class="podium-nick">${esc(r.Nick || 'Sem Nick')}</div>
        <div class="podium-rate">${pctShort(adh)}</div>
        <div class="podium-pts">${fmt(pts)} pts</div>
      </div>
      <div class="podium-block">${item.place}</div>
    </div>`;
  }).join('')}</div>`;
}

function buildRecentActivities(s, prevStats) {
  const items = [];
  const mShort = monthShort(s.month);

  // 1. Best Raid stage in the month
  const stageData = RAID_KEYS.map((key, i) => {
    const cnt = s.rows.filter(r => participate(r, key)).length;
    const rate = s.players ? (cnt / s.players) * 100 : 0;
    return { idx: i + 1, key, cnt, rate, weight: weightOf(s.month, key) };
  });
  const bestStage = [...stageData].sort((a, b) => b.rate - a.rate)[0];
  if (bestStage) {
    items.push({
      icon: ICONS.swords,
      color: '#38bdf8',
      title: `Raide destaque`,
      bonus: bestStage.weight > 0 ? `+${fmt(bestStage.weight)} pts` : '',
      bonusColor: '#4ade80',
      detail: `${bestStage.idx}ª Etapa · ${bestStage.cnt}/${s.players} (${pctShort(bestStage.rate)})`,
      month: mShort
    });
  }

  // 2. Wars participation summary
  items.push({
    icon: ICONS.shield,
    color: '#fbbf24',
    title: 'Guerras disputadas',
    bonus: s.war.active ? pctShort(s.war.rate) : '—',
    bonusColor: '#fbbf24',
    detail: s.war.active
      ? `${fmtInt(s.war.count)} de ${fmtInt(s.war.opportunities)} participações`
      : 'Sem guerras previstas',
    month: mShort
  });

  // 3. Member movement vs previous month (real spreadsheet diff)
  if (s.player === 'Todos' && prevStats) {
    const prevSet = new Set(prevStats.rows.map(r => String(r.Nick || '').trim()).filter(Boolean));
    const curSet = new Set(s.rows.map(r => String(r.Nick || '').trim()).filter(Boolean));
    const joined = [...curSet].filter(n => !prevSet.has(n));
    const left = [...prevSet].filter(n => !curSet.has(n));
    items.push({
      icon: ICONS.users,
      color: '#38bdf8',
      title: joined.length ? `Novos registros (${joined.length})` : 'Elenco do mês',
      bonus: left.length ? `-${left.length} saídas` : `${s.players} ativos`,
      bonusColor: joined.length ? '#38bdf8' : '#94a3b8',
      detail: joined.length
        ? joined.slice(0, 3).join(', ') + (joined.length > 3 ? ` +${joined.length - 3}` : '')
        : `Comparado a ${prevStats.month}`,
      month: mShort
    });
  } else {
    items.push({
      icon: ICONS.gamepad,
      color: '#a78bfa',
      title: 'Jogos de Clã',
      bonus: s.games.active ? pctShort(s.games.rate) : '—',
      bonusColor: '#a78bfa',
      detail: s.games.active
        ? `${s.games.count}/${s.games.opportunities} participações`
        : 'Não previsto neste mês',
      month: mShort
    });
  }

  // 4. Penalties or Clan Games status
  if (s.penalties.length > 0) {
    const penWeight = Math.abs(weightOf(s.month, 'Punição'));
    items.push({
      icon: ICONS.alert,
      color: '#f87171',
      title: 'Penalizações registradas',
      bonus: penWeight ? `-${fmt(penWeight)} pts` : `${s.penalties.length}`,
      bonusColor: '#f87171',
      detail: `${s.penalties.length} jogador(es): ${s.penalties.slice(0, 2).map(r => r.Nick).join(', ')}`,
      month: mShort
    });
  } else {
    items.push({
      icon: ICONS.gamepad,
      color: '#a78bfa',
      title: 'Jogos de Clã',
      bonus: s.games.active ? `${s.games.count}/${s.players}` : '—',
      bonusColor: '#c4b5fd',
      detail: s.games.active
        ? `Taxa de ${pctShort(s.games.rate)} · sem punições`
        : 'Sem punições registradas no mês',
      month: mShort
    });
  }

  // 5. Top player highlight
  if (s.top) {
    items.push({
      icon: ICONS.trophy,
      color: '#fbbf24',
      title: 'Destaque do mês',
      bonus: `${fmt(scoreOf(s.top))} pts`,
      bonusColor: '#fde68a',
      detail: `${s.top.Nick} · ${pctShort(adherenceOf(s.top))} de aderência`,
      month: mShort
    });
  }

  return `<div class="feed-list">${items.map(item => `
    <div class="feed-row">
      <div class="feed-badge" style="--feed-c:${item.color}">${item.icon}</div>
      <div class="feed-text">
        <div class="feed-title-line">
          <strong>${esc(item.title)}</strong>
          ${item.bonus ? `<span class="feed-bonus" style="--bonus-c:${item.bonusColor}">${esc(item.bonus)}</span>` : ''}
        </div>
        <div class="feed-detail" title="${esc(item.detail)}">${esc(item.detail)}</div>
      </div>
      <div class="feed-month">${esc(item.month)}</div>
    </div>
  `).join('')}</div>`;
}

function tableHtml(headers, rowsHtml) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map(h =>
    typeof h === 'string'
      ? `<th>${h}</th>`
      : `<th class="${h.cls || ''}">${h.label}</th>`
  ).join('')}</tr></thead><tbody>${rowsHtml}</tbody></table></div>`;
}

function playerJump(nick) {
  return `<button type="button" class="player-jump-btn" data-select-player="${esc(nick || '')}">${esc(nick || 'Sem Nick')}</button>`;
}

function searchBarHtml(placeholder = 'Buscar jogador por Nick ou Nome...') {
  return `<div class="table-toolbar">
    <input type="search" class="search-input" data-table-search value="${esc(tableSearch)}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}">
  </div>`;
}

/* ==================== RENDER VIEWS ==================== */
function renderOverview(s) {
  const prevMonth = prevMonthOf(s.month);
  const prevStats = prevMonth && s.player === 'Todos' ? statsFor(prevMonth, 'Todos') : null;
  const trend = monthlyTrend();

  const kpi1Delta = prevStats
    ? formatDelta(s.players, prevStats.players, ` vs ${monthShort(prevMonth)}`)
    : { cls: 'flat', text: s.player === 'Todos' ? 'Primeiro mês da base' : `Mês: ${s.month}` };

  const kpi2Delta = prevStats
    ? formatDelta(s.avg, prevStats.avg, '', true)
    : { cls: 'flat', text: `Base: ${fmt(s.maxPts)} pts máx.` };

  const kpi3Delta = prevStats
    ? formatDelta(s.raids, prevStats.raids, ` vs ${monthShort(prevMonth)}`)
    : { cls: 'flat', text: `${fmtInt(s.raids)} de ${fmtInt(s.slots)} possíveis` };

  const kpi4Delta = prevStats && prevStats.war.rate !== null
    ? formatDelta(s.war.rate, prevStats.war.rate, '', true)
    : { cls: 'flat', text: s.war.active ? `${fmtInt(s.war.count)}/${fmtInt(s.war.opportunities)} batalhas` : 'Sem guerras previstas' };

  const kpisHtml = `<div class="kpis">
    ${heroKpi({
      title: 'Total de Jogadores Ativos',
      value: fmtInt(s.players),
      deltaObj: kpi1Delta,
      img: KPI_IMAGES.barbarian,
      glyph: ICONS.users,
      border: 'rgba(100,116,139,0.58)',
      glow: 'rgba(59,130,246,0.14)',
      artBg: 'rgba(148,163,184,0.22)',
      accent: '#38bdf8'
    })}
    ${heroKpi({
      title: 'Média de Aderência',
      value: pct(s.avg),
      deltaObj: kpi2Delta,
      img: KPI_IMAGES.archerQueen,
      glyph: ICONS.target,
      border: 'rgba(192,38,211,0.62)',
      glow: 'rgba(192,38,211,0.16)',
      artBg: 'rgba(168,85,247,0.26)',
      accent: '#f43f5e'
    })}
    ${heroKpi({
      title: 'Participações em Raides',
      value: fmtInt(s.raids),
      deltaObj: kpi3Delta,
      img: KPI_IMAGES.blueDragon,
      glyph: ICONS.swords,
      border: 'rgba(14,165,233,0.68)',
      glow: 'rgba(14,165,233,0.18)',
      artBg: 'rgba(14,165,233,0.28)',
      accent: '#e2e8f0',
      titleAttr: `${s.raids} de ${s.slots} oportunidades (${pct(s.raidRate)})`
    })}
    ${heroKpi({
      title: 'Presença em Guerras',
      value: s.war.active ? pct(s.war.rate) : '—',
      deltaObj: kpi4Delta,
      img: KPI_IMAGES.royalChampion,
      glyph: ICONS.shield,
      border: 'rgba(245,158,11,0.68)',
      glow: 'rgba(245,158,11,0.18)',
      artBg: 'rgba(245,158,11,0.24)',
      accent: '#fbbf24',
      titleAttr: s.war.active ? `${s.war.count} de ${s.war.opportunities} participações` : 'Não prevista'
    })}
  </div>`;

  // Donut breakdown matching screenshot thresholds (>=90, 70-89, 50-69, <50)
  const validTotal = s.validAdh.length;
  const bandData = DONUT_BANDS.map(b => {
    const count = s.validAdh.filter(v => v >= b.min && (b.max === 100 ? v <= 100 : v < b.max)).length;
    const share = validTotal ? (count / validTotal) * 100 : 0;
    return { ...b, count, share };
  });
  const donutHtml = `<div class="donut-layout">
    <div class="donut-svg-wrap">
      ${donutSvg(bandData)}
      <div class="donut-center">
        <strong>${pctShort(s.avg)}</strong>
        <small>Média do Clã</small>
      </div>
    </div>
    <div class="donut-legend">
      ${bandData.map(b => `
        <div class="donut-row" title="${b.count} jogador(es)">
          <span class="donut-swatch" style="--sw-c:${b.color}"></span>
          <span class="donut-label">${esc(b.label)}</span>
          <span class="donut-val">${pct(b.share)}<small>(${b.count})</small></span>
        </div>
      `).join('')}
    </div>
  </div>`;

  // 4 Raid Stages matching screenshot colors
  const raidsHtml = `<div class="raid-bars">${RAID_KEYS.map((key, i) => {
    const st = RAID_STAGE_STYLES[i];
    const cnt = s.rows.filter(r => participate(r, key)).length;
    const rate = s.players ? (cnt / s.players) * 100 : 0;
    return `<div>
      <div class="raid-stage-row" title="${esc(st.name)}: ${cnt} de ${s.players} jogadores">
        <span class="raid-stage-name">${esc(st.name)}</span>
        <div class="raid-stage-track">
          <div class="raid-stage-fill" style="--bar-w:${Math.max(0, Math.min(100, rate)).toFixed(1)}%;--bar-bg:${st.bg};--bar-glow:${st.glow}"></div>
        </div>
        <span class="raid-stage-pct">${pct(rate)}</span>
      </div>
      <div class="raid-stage-meta">
        <span></span>
        <span>${cnt}/${s.players} jogadores</span>
      </div>
    </div>`;
  }).join('')}</div>`;

  // Players below 70% target
  const activeWarKeys = WAR_KEYS.filter(k => weightOf(s.month, k) > 0);
  const alerts = s.rank
    .filter(r => adherenceOf(r) !== null && adherenceOf(r) < 70)
    .sort((a, b) => adherenceOf(a) - adherenceOf(b));
  const visibleAlerts = showAllAlerts ? alerts : alerts.slice(0, 4);
  const alertRows = visibleAlerts.map(r => {
    const rate = adherenceOf(r);
    const raids = raidCount(r);
    const wars = activeWarKeys.filter(k => participate(r, k)).length;
    const cls = adherenceBadgeClass(rate);
    return `<tr>
      <td>${playerJump(r.Nick)}</td>
      <td class="center"><span class="adh-bar-val ${cls}">${pct(rate)}</span></td>
      <td class="center tabular">${raids}/4</td>
      <td class="center tabular">${activeWarKeys.length ? `${wars}/${activeWarKeys.length}` : '—'}</td>
      <td class="num">${fmt(scoreOf(r))}</td>
      <td class="num">${esc(monthShort(s.month))}</td>
    </tr>`;
  }).join('');

  const view = $('view-overview');
  view.innerHTML = `
    ${kpisHtml}
    <div class="overview-mid">
      ${panelBox(
        'Evolução do Clã',
        'Aderência média e total de participações em raides por mês',
        `<div class="chart-wrap">${comboChartSvg(trend)}</div>`,
        {
          icon: `<span style="color:#ef4444">${ICONS.trend}</span>`,
          action: `<div class="chart-legend-inline">
            <span><i style="--dot-c:#fbbf24"></i>Aderência (%)</span>
            <span><i style="--dot-c:#2563eb"></i>Raides</span>
          </div>`
        }
      )}
      ${panelBox(
        'Ranking do Clã',
        `Top 3 por pontuação em ${esc(s.month)}`,
        podiumHtml(s),
        {
          gold: true,
          extraClass: 'podium-panel',
          icon: `<span style="color:#fbbf24">${ICONS.trophy}</span>`,
          action: `<button type="button" class="btn-outline-gold" data-go="ranking">Ver Ranking →</button>`
        }
      )}
    </div>
    <div class="overview-lower">
      ${panelBox(
        'Atividades Recentes',
        `Resumo operacional de ${esc(s.month)}`,
        buildRecentActivities(s, prevStats),
        {
          icon: `<span style="color:#ef4444">${ICONS.megaphone}</span>`,
          action: `<button type="button" class="btn-text-link" data-go="activities">Ver todas →</button>`
        }
      )}
      ${panelBox(
        'Distribuição de Aderência',
        `Faixas calculadas sobre ${validTotal} registros`,
        donutHtml,
        {
          gold: true,
          icon: `<span style="color:#fbbf24">${ICONS.users}</span>`
        }
      )}
      ${panelBox(
        'Participação nas Raides',
        'Conclusão por etapa no mês selecionado',
        raidsHtml,
        {
          gold: true,
          icon: `<span style="color:#fbbf24">${ICONS.swords}</span>`
        }
      )}
    </div>
    <article class="panel panel-alert overview-bottom-strip">
      <div class="alert-content">
        <div class="panel-head">
          <div class="panel-title-wrap">
            <span class="panel-icon" style="color:#ef4444">${ICONS.alert}</span>
            <div>
              <h2>Jogadores Abaixo da Meta ( &lt; 70% )</h2>
              <div class="panel-sub">Ordenados pela menor aderência em ${esc(s.month)}</div>
            </div>
          </div>
          <div class="alert-meta-right">
            <span class="alert-count">Total: ${alerts.length}</span>
            ${alerts.length > 4 ? `<button type="button" class="btn-outline-gold" id="toggle-alerts-btn">${showAllAlerts ? 'Mostrar menos' : `Ver todos (${alerts.length})`}</button>` : ''}
          </div>
        </div>
        ${alertRows
          ? tableHtml(
              ['Jogador', { label: 'Aderência', cls: 'center' }, { label: 'Raides', cls: 'center' }, { label: 'Guerras', cls: 'center' }, { label: 'Pontos', cls: 'num' }, { label: 'Mês', cls: 'num' }],
              alertRows
            )
          : '<div class="empty">Nenhum jogador abaixo da meta de 70% neste mês.</div>'}
      </div>
      <div class="clan-banner-card">
        <img class="clan-banner-bg" src="/src/assets/images/clan_banner_coc_1798474031535.jpg" alt="Guerra de Clãs BOPEbr" loading="lazy" decoding="async" onerror="this.style.display='none'">
        <div class="clan-banner-scrim" aria-hidden="true"></div>
        <div class="clan-banner-copy">
          <div class="clan-banner-wordmark">BOPE<span>br</span></div>
          <div class="clan-banner-motto">FORÇA · UNIÃO · EVOLUÇÃO</div>
        </div>
      </div>
    </article>
    <p class="note">Todos os números refletem diretamente os registros da planilha Clash Tunado.xlsx (${esc(s.month)}: ${s.players} membros, pontuação máxima ${fmt(s.maxPts)} pts). Meses sem dados na origem (Janeiro, Fevereiro e Maio) não são preenchidos artificialmente.</p>
  `;

  const toggleBtn = $('toggle-alerts-btn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      showAllAlerts = !showAllAlerts;
      renderOverview(s);
    });
  }
  bindChartTooltips(view);
}

function renderActivities(s) {
  const groups = [
    { title: 'Guerras', keys: WAR_KEYS, grad: 'linear-gradient(90deg,#dc2626,#f87171)', art: 'dragon' },
    { title: 'Raides', keys: RAID_KEYS, grad: 'linear-gradient(90deg,#0284c7,#38bdf8)', art: 'hogRider' },
    { title: 'Jogos de clã', keys: ['Jogos de clã'], grad: 'linear-gradient(90deg,#7c3aed,#a78bfa)', art: 'wizard' },
    { title: 'Evento especial', keys: ['Evento especial'], grad: 'linear-gradient(90deg,#d97706,#fbbf24)', art: 'pekka' }
  ];
  const cards = groups.map(g => {
    const stats = activityStats(s.rows, g.keys, s.month);
    const items = g.keys.filter(k => weightOf(s.month, k) > 0).map(k => {
      const cnt = s.rows.filter(r => participate(r, k)).length;
      const rate = s.players ? (cnt / s.players) * 100 : 0;
      return `<div class="bar-row">
        <span class="bar-label">${esc(k)}</span>
        <div class="track"><div class="fill" style="--w:${rate.toFixed(1)}%;--fill-c:${g.grad}"></div></div>
        <span class="bar-value">${cnt}/${s.players} · ${pctShort(rate)}</span>
      </div>`;
    }).join('');
    return `<article class="group-card">
      <div class="group-head">
        <div class="group-label">${cocArtImg(g.art, g.title)}<strong>${esc(g.title)}</strong></div>
        <span>${stats.active ? `${stats.count}/${stats.opportunities} · ${pctShort(stats.rate)}` : 'Não prevista'}</span>
      </div>
      ${stats.active ? `<div class="bar-list">${items}</div>` : '<div class="empty">Atividade sem peso previsto neste mês.</div>'}
    </article>`;
  }).join('');

  $('view-activities').innerHTML = `
    <div class="kpis">
      ${secondaryKpi('Guerras', `${s.war.count}/${s.war.opportunities}`, s.war.active ? `${pct(s.war.rate)} de presença` : 'Não prevista', 'dragon', 'rgba(239,68,68,0.55)')}
      ${secondaryKpi('Raides', `${s.raidActivity.count}/${s.raidActivity.opportunities}`, s.raidActivity.active ? `${pct(s.raidActivity.rate)} de presença` : 'Não prevista', 'hogRider', 'rgba(14,165,233,0.58)')}
      ${secondaryKpi('Jogos de Clã', s.games.active ? `${s.games.count}/${s.games.opportunities}` : '—', s.games.active ? `${pct(s.games.rate)} de presença` : 'Não prevista', 'wizard', 'rgba(139,92,246,0.58)')}
      ${secondaryKpi('Evento Especial', s.event.active ? `${s.event.count}/${s.event.opportunities}` : '—', s.event.active ? `${pct(s.event.rate)} de presença` : 'Não prevista', 'pekka', 'rgba(245,158,11,0.58)')}
    </div>
    <div class="section-grid">${cards}</div>
    <p class="note">Somente atividades com peso maior que zero na planilha entram no cálculo de oportunidades do mês.</p>
  `;
}

function renderEvolution() {
  const trend = monthlyTrend();
  const rows = trend.map(t => `<tr>
    <td><strong>${esc(t.month)}</strong></td>
    <td class="num">${t.players}</td>
    <td class="num">${fmt(t.points)}</td>
    <td class="center"><span class="adh-bar-val ${adherenceBadgeClass(t.adherence)}">${pct(t.adherence)}</span></td>
    <td class="num">${t.raids}/${t.players * 4}</td>
    <td class="num">${pct(t.raidRate)}</td>
  </tr>`).join('');

  const view = $('view-evolution');
  view.innerHTML = `
    <div class="section-grid">
      ${panelBox('Aderência média', 'Evolução percentual por mês', `<div class="chart-wrap">${lineSvg(trend, 'adherence', '#fbbf24', v => fmt(v) + '%', 0, 100)}</div>`, { gold: true })}
      ${panelBox('Pontuação total', 'Soma dos pontos registrados em cada mês', `<div class="chart-wrap">${lineSvg(trend, 'points', '#38bdf8', v => fmtInt(v), 0)}</div>`)}
      ${panelBox('Participações em raides', 'Total nas quatro etapas mensais', `<div class="chart-wrap">${lineSvg(trend, 'raids', '#a78bfa', v => fmtInt(v), 0)}</div>`)}
      ${panelBox('Membros registrados', 'Quantidade mensal de jogadores na planilha', `<div class="chart-wrap">${lineSvg(trend, 'players', '#4ade80', v => fmtInt(v), 0)}</div>`)}
    </div>
    <div style="margin-top:13px">
      ${panelBox('Histórico mensal', 'Cada mês é calculado separadamente, sem acumular períodos anteriores', tableHtml(['Mês', { label: 'Jogadores', cls: 'num' }, { label: 'Pontos', cls: 'num' }, { label: 'Aderência média', cls: 'center' }, { label: 'Raides', cls: 'num' }, { label: 'Taxa raides', cls: 'num' }], rows), { gold: true })}
    </div>
  `;
  bindChartTooltips(view);
}

function renderRanking(s) {
  const q = tableSearch.trim().toLowerCase();
  const filtered = s.rank.filter(r =>
    !q || String(r.Nick || '').toLowerCase().includes(q) || String(r.Nome || '').toLowerCase().includes(q)
  );
  const rows = filtered.map(r => {
    const pos = s.rank.indexOf(r) + 1;
    const adh = adherenceOf(r);
    return `<tr>
      <td class="num"><strong>${pos}º</strong></td>
      <td>${playerJump(r.Nick)}</td>
      <td>${esc(r.Nome || '—')}</td>
      <td class="num"><strong>${fmt(scoreOf(r))}</strong></td>
      <td class="center"><span class="adh-bar-val ${adherenceBadgeClass(adh)}">${pct(adh)}</span></td>
      <td class="center tabular">${raidCount(r)}/4</td>
      <td class="num">${fmt(Number(r['Punição'] || 0))}</td>
    </tr>`;
  }).join('');

  const penalized = s.penalties
    .filter(r => !q || String(r.Nick || '').toLowerCase().includes(q) || String(r.Nome || '').toLowerCase().includes(q))
    .sort((a, b) => Number(b['Punição'] || 0) - Number(a['Punição'] || 0) || String(a.Nick || '').localeCompare(String(b.Nick || ''), 'pt-BR'));
  const penaltyRows = penalized.map(r => `<tr>
    <td>${playerJump(r.Nick)}</td>
    <td>${esc(r.Nome || '—')}</td>
    <td class="num"><strong>${fmt(Number(r['Punição'] || 0))}</strong></td>
    <td class="num">${fmt(scoreOf(r))}</td>
    <td class="center"><span class="adh-bar-val ${adherenceBadgeClass(adherenceOf(r))}">${pct(adherenceOf(r))}</span></td>
  </tr>`).join('');

  $('view-ranking').innerHTML = `
    ${panelBox(
      `Classificação Geral · ${esc(s.month)}`,
      `Ordenação por pontuação (máx. ${fmt(s.maxPts)} pts), desempate pela aderência`,
      searchBarHtml() + (rows
        ? tableHtml([{ label: 'Pos.', cls: 'num' }, 'Jogador', 'Nome', { label: 'Pontos', cls: 'num' }, { label: 'Aderência', cls: 'center' }, { label: 'Raides', cls: 'center' }, { label: 'Punição', cls: 'num' }], rows)
        : '<div class="empty">Nenhum jogador encontrado para esta busca.</div>'),
      { gold: true, icon: `<span style="color:#fbbf24">${ICONS.trophy}</span>` }
    )}
    <div style="margin-top:13px">
      ${panelBox(
        `Jogadores Penalizados · ${esc(s.month)}`,
        'Relação dos jogadores com punição registrada no mês selecionado',
        penaltyRows
          ? tableHtml(['Jogador', 'Nome', { label: 'Punição', cls: 'num' }, { label: 'Pontos', cls: 'num' }, { label: 'Aderência', cls: 'center' }], penaltyRows)
          : '<div class="empty">Nenhum jogador penalizado neste mês.</div>',
        { icon: `<span style="color:#f87171">${ICONS.alert}</span>` }
      )}
    </div>
  `;
}

function renderAdherence(s) {
  const total = Math.max(1, s.players);
  const cards = s.groups.map(g => {
    const share = (g.count / total) * 100;
    const people = g.players.map(r => {
      const rate = adherenceOf(r) || 0;
      return `<div class="player-line">
        <span class="name">${playerJump(r.Nick)}</span>
        <div class="track"><div class="fill" style="--w:${Math.min(100, rate).toFixed(1)}%;--fill-c:${g.color}"></div></div>
        <b>${pctShort(rate)}</b>
      </div>`;
    }).join('');
    return `<article class="group-card" style="border-color:${g.color}55">
      <div class="group-head">
        <strong>${esc(g.name)} · ${esc(g.range)}</strong>
        <span>${g.count} jog. · ${pctShort(share)}</span>
      </div>
      <div class="player-bars">${people || '<div class="empty">Nenhum jogador nesta faixa.</div>'}</div>
    </article>`;
  }).join('');

  $('view-adherence-analysis').innerHTML = `
    <div class="kpis">
      ${secondaryKpi('Aderência Média', pct(s.avg), 'Média dos registros válidos', 'grandWarden', 'rgba(14,165,233,0.58)')}
      ${secondaryKpi('Excelente (70%–100%)', fmtInt(s.groups[0].count), `${pctShort((s.groups[0].count / total) * 100)} do mês`, 'royalChampion', 'rgba(34,197,94,0.58)')}
      ${secondaryKpi('Bom (50%–69%)', fmtInt(s.groups[1].count), `${pctShort((s.groups[1].count / total) * 100)} do mês`, 'archerQueen', 'rgba(14,165,233,0.58)')}
      ${secondaryKpi('Regular ou Ruim (<50%)', fmtInt(s.groups[2].count + s.groups[3].count), `${pctShort(((s.groups[2].count + s.groups[3].count) / total) * 100)} do mês`, 'pekka', 'rgba(239,68,68,0.58)')}
    </div>
    <div class="section-grid">${cards}</div>
    <p class="note">Na Visão Geral, o gráfico de rosca exibe o recorte rápido com destaque para ≥90%. Aqui estão as quatro faixas completas com todos os jogadores do mês.</p>
  `;
}

function renderWars(s) {
  const battles = WAR_KEYS.map(key => {
    const active = weightOf(s.month, key) > 0;
    const players = s.rows.filter(r => participate(r, key)).length;
    return {
      key,
      war: key.slice(7).split(' - ')[0] || '',
      day: key.split(' - ')[1] || '',
      active,
      players,
      total: s.players,
      rate: active && s.players ? (players / s.players) * 100 : 0
    };
  }).filter(x => x.active);

  const warCount = new Set(battles.map(x => x.war)).size;
  const opportunities = battles.length * s.players;
  const participations = battles.reduce((n, x) => n + x.players, 0);
  const rate = opportunities ? (participations / opportunities) * 100 : null;

  const bars = battles.length ? `<div class="bar-list">${battles.map(x => {
    const grad = x.day === 'Seg' ? 'linear-gradient(90deg,#0284c7,#38bdf8)' : 'linear-gradient(90deg,#dc2626,#fb7185)';
    return `<div class="bar-row">
      <span class="bar-label">G${x.war} · ${x.day}</span>
      <div class="track"><div class="fill" style="--w:${x.rate.toFixed(1)}%;--fill-c:${grad}"></div></div>
      <span class="bar-value">${x.players}/${x.total} · ${pctShort(x.rate)}</span>
    </div>`;
  }).join('')}</div>` : '<div class="empty">Nenhuma batalha de guerra prevista neste mês.</div>';

  const q = tableSearch.trim().toLowerCase();
  const filtered = s.rank.filter(r => !q || String(r.Nick || '').toLowerCase().includes(q));
  const rows = filtered.map(r => {
    const pos = s.rank.indexOf(r) + 1;
    const vals = [1, 2, 3, 4].map(n => {
      const keys = battles.filter(x => x.war === String(n));
      const done = keys.filter(x => participate(r, x.key)).length;
      return keys.length ? `${done}/${keys.length}` : '—';
    });
    const done = battles.filter(x => participate(r, x.key)).length;
    const pRate = battles.length ? (done / battles.length) * 100 : null;
    return `<tr>
      <td class="num"><strong>${pos}º</strong></td>
      <td>${playerJump(r.Nick)}</td>
      ${vals.map(v => `<td class="center tabular">${v}</td>`).join('')}
      <td class="center tabular"><strong>${done}/${battles.length}</strong></td>
      <td class="center"><span class="adh-bar-val ${adherenceBadgeClass(pRate)}">${pctShort(pRate)}</span></td>
    </tr>`;
  }).join('');

  $('view-wars').innerHTML = `
    <div class="kpis">
      ${secondaryKpi('Participações', fmtInt(participations), `Em ${s.month}`, 'dragon', 'rgba(239,68,68,0.58)')}
      ${secondaryKpi('Presença Geral', pct(rate), `${participations} ÷ ${opportunities} oportunidades`, 'grandWarden', 'rgba(14,165,233,0.58)')}
      ${secondaryKpi('Batalhas Previstas', fmtInt(battles.length), `${warCount} guerra(s) no mês`, 'barbarianKing', 'rgba(245,158,11,0.58)')}
      ${secondaryKpi('Jogadores', fmtInt(s.players), 'Conforme filtro ativo', 'barbarian', 'rgba(34,197,94,0.58)')}
    </div>
    <div class="section-grid">
      ${panelBox('Presença por batalha', 'Azul: Segunda · Vermelho: Quarta', bars)}
      ${panelBox('Leitura do painel', 'Cálculo mensal independente', `<div class="war-explainer">
        <div><b>1</b><span>O valor à direita mostra presentes / jogadores filtrados.</span></div>
        <div><b>2</b><span>Batalhas com peso zero não entram no denominador.</span></div>
        <div><b>3</b><span>O filtro de jogador recalcula todos os indicadores.</span></div>
        <div><b>4</b><span>Sem soma ou mistura com meses anteriores.</span></div>
      </div>`, { gold: true })}
    </div>
    <div style="margin-top:13px">
      ${panelBox('Participação por jogador', `Guerras de ${esc(s.month)}`, searchBarHtml() + (rows
        ? tableHtml([{ label: 'Pos.', cls: 'num' }, 'Jogador', { label: 'G1', cls: 'center' }, { label: 'G2', cls: 'center' }, { label: 'G3', cls: 'center' }, { label: 'G4', cls: 'center' }, { label: 'Total', cls: 'center' }, { label: 'Presença', cls: 'center' }], rows)
        : '<div class="empty">Nenhum jogador encontrado.</div>'), { gold: true })}
    </div>
  `;
}

function renderRaids(s) {
  const stageBars = RAID_KEYS.map((key, i) => {
    const st = RAID_STAGE_STYLES[i];
    const cnt = s.rows.filter(r => participate(r, key)).length;
    const rate = s.players ? (cnt / s.players) * 100 : 0;
    return `<div class="raid-stage-row">
      <span class="raid-stage-name">${esc(st.name)}</span>
      <div class="raid-stage-track"><div class="raid-stage-fill" style="--bar-w:${rate.toFixed(1)}%;--bar-bg:${st.bg};--bar-glow:${st.glow}"></div></div>
      <span class="raid-stage-pct">${pct(rate)}</span>
    </div>`;
  }).join('');

  const complete = s.rows.filter(r => raidCount(r) === 4).length;
  const q = tableSearch.trim().toLowerCase();
  const filtered = s.rank.filter(r => !q || String(r.Nick || '').toLowerCase().includes(q));
  const rows = filtered.map(r => {
    const pos = s.rank.indexOf(r) + 1;
    const cells = RAID_KEYS.map(key => {
      const raw = r[key];
      const reg = raw !== null && raw !== undefined && raw !== '';
      if (!reg) return '<td class="center"><span class="cell-status na">—</span></td>';
      return participate(r, key)
        ? '<td class="center"><span class="cell-status yes">Sim</span></td>'
        : '<td class="center"><span class="cell-status no">Não</span></td>';
    }).join('');
    const done = raidCount(r);
    return `<tr>
      <td class="num"><strong>${pos}º</strong></td>
      <td>${playerJump(r.Nick)}</td>
      ${cells}
      <td class="center tabular"><strong>${done}/4</strong></td>
      <td class="center"><span class="adh-bar-val ${adherenceBadgeClass((done / 4) * 100)}">${pctShort((done / 4) * 100)}</span></td>
    </tr>`;
  }).join('');

  $('view-raids').innerHTML = `
    <div class="kpis">
      ${secondaryKpi('Participações', fmtInt(s.raids), `${s.slots} oportunidades possíveis`, 'hogRider', 'rgba(14,165,233,0.58)')}
      ${secondaryKpi('Aderência de Raides', pct(s.raidRate), 'Participações ÷ 4 etapas', 'archerQueen', 'rgba(34,197,94,0.58)')}
      ${secondaryKpi('4 de 4 Completas', fmtInt(complete), 'Jogadores com 100% nas raides', 'barbarianKing', 'rgba(245,158,11,0.58)')}
      ${secondaryKpi('Jogadores Analisados', fmtInt(s.players), `Em ${s.month}`, 'barbarian', 'rgba(139,92,246,0.58)')}
    </div>
    <div class="section-grid">
      ${panelBox('Participação por etapa', 'Percentual de presença nas quatro etapas', `<div class="raid-bars">${stageBars}</div>`, { gold: true })}
      ${panelBox('Resumo numérico', 'Cada jogador tem quatro oportunidades mensais', `<div class="metric-grid">
        <div class="metric-mini"><small>Etapas por jogador</small><strong>4</strong></div>
        <div class="metric-mini"><small>Oportunidades totais</small><strong>${fmtInt(s.slots)}</strong></div>
        <div class="metric-mini"><small>Presenças registradas</small><strong>${fmtInt(s.raids)}</strong></div>
        <div class="metric-mini"><small>Taxa geral</small><strong>${pct(s.raidRate)}</strong></div>
      </div>`)}
    </div>
    <div style="margin-top:13px">
      ${panelBox('Detalhamento por jogador', '“—” indica campo vazio; “Não” indica ausência registrada', searchBarHtml() + (rows
        ? tableHtml([{ label: 'Pos.', cls: 'num' }, 'Jogador', { label: 'R1', cls: 'center' }, { label: 'R2', cls: 'center' }, { label: 'R3', cls: 'center' }, { label: 'R4', cls: 'center' }, { label: 'Total', cls: 'center' }, { label: 'Taxa', cls: 'center' }], rows)
        : '<div class="empty">Nenhum jogador encontrado.</div>'), { gold: true })}
    </div>
  `;
}

function renderClanGames(s) {
  const active = s.games.active;
  const key = 'Jogos de clã';
  const missing = s.rows.filter(r => r[key] === null || r[key] === undefined || r[key] === '').length;
  const participants = s.rows.filter(r => participate(r, key)).length;
  const recorded = Math.max(0, s.players - missing);
  const absent = Math.max(0, recorded - participants);
  const q = tableSearch.trim().toLowerCase();
  const filtered = s.rank.filter(r => !q || String(r.Nick || '').toLowerCase().includes(q));

  const rows = filtered.map(r => {
    const pos = s.rank.indexOf(r) + 1;
    const raw = r[key];
    const reg = raw !== null && raw !== undefined && raw !== '';
    const joined = participate(r, key);
    const status = !active ? 'Não prevista' : !reg ? 'Sem registro' : joined ? 'Participou' : 'Não participou';
    const cls = !active || !reg ? 'na' : joined ? 'yes' : 'no';
    return `<tr>
      <td class="num"><strong>${pos}º</strong></td>
      <td>${playerJump(r.Nick)}</td>
      <td><span class="cell-status ${cls}">${status}</span></td>
      <td class="center tabular">${!active || !reg ? '—' : pctShort(joined ? 100 : 0)}</td>
      <td class="num">${fmt(scoreOf(r))}</td>
    </tr>`;
  }).join('');

  $('view-clan-games').innerHTML = `
    <div class="kpis">
      ${secondaryKpi('Participantes', active ? fmtInt(participants) : '—', active ? 'Presenças registradas' : 'Não prevista', 'wizard', 'rgba(139,92,246,0.58)')}
      ${secondaryKpi('Taxa de Participação', active ? pct(s.games.rate) : '—', active ? `${participants} de ${s.players}` : 'Sem cálculo', 'archerQueen', 'rgba(34,197,94,0.58)')}
      ${secondaryKpi('Não Participantes', active ? fmtInt(absent) : '—', active ? 'Ausências com zero' : 'Não prevista', 'pekka', 'rgba(249,115,22,0.58)')}
      ${secondaryKpi('Sem Registro', active ? fmtInt(missing) : '—', active ? 'Campos vazios' : 'Não prevista', 'archer', 'rgba(14,165,233,0.58)')}
    </div>
    ${active ? panelBox(
      `Jogos de Clã · ${esc(s.month)}`,
      'Presença individual conforme planilha',
      searchBarHtml() + (rows
        ? tableHtml([{ label: 'Pos.', cls: 'num' }, 'Jogador', 'Situação', { label: 'Participação', cls: 'center' }, { label: 'Pontos', cls: 'num' }], rows)
        : '<div class="empty">Nenhum jogador encontrado.</div>'),
      { gold: true }
    ) : panelBox('Atividade não prevista', 'Peso zero na planilha para este mês', '<div class="empty">Não há participação prevista em Jogos de Clã neste período.</div>')}
  `;
}

function renderLeague(s) {
  const cutoff = 60;
  const rated = s.rows.map(row => ({
    row,
    rate: leagueAdherenceOf(row),
    penalty: Number(row['Punição'] || 0)
  }));
  const q = tableSearch.trim().toLowerCase();
  const match = x => !q || String(x.row.Nick || '').toLowerCase().includes(q) || String(x.row.Nome || '').toLowerCase().includes(q);

  // Penalidade registrada impede a participação na Liga, independentemente da aderência.
  const penalized = rated.filter(x => x.penalty > 0)
    .sort((a, b) => b.penalty - a.penalty || String(a.row.Nick || '').localeCompare(String(b.row.Nick || ''), 'pt-BR'));
  const unpenalized = rated.filter(x => x.penalty <= 0);
  const eligible = unpenalized.filter(x => x.rate !== null && x.rate >= cutoff).sort((a, b) => b.rate - a.rate || String(a.row.Nick || '').localeCompare(String(b.row.Nick || ''), 'pt-BR'));
  const outside = unpenalized.filter(x => x.rate !== null && x.rate < cutoff).sort((a, b) => a.rate - b.rate || String(a.row.Nick || '').localeCompare(String(b.row.Nick || ''), 'pt-BR'));
  const noCalc = unpenalized.filter(x => x.rate === null);

  const makeRows = list => list.filter(match).map((x, i) => `<tr>
    <td class="num"><strong>${i + 1}º</strong></td>
    <td>${playerJump(x.row.Nick)}</td>
    <td>${esc(x.row.Nome || '—')}</td>
    <td class="center"><span class="adh-bar-val ${adherenceBadgeClass(x.rate)}">${pct(x.rate)}</span></td>
    <td class="num">${fmt(scoreOf(x.row))}</td>
  </tr>`).join('');

  const penaltyRows = penalized.filter(match).map(x => `<tr>
    <td>${playerJump(x.row.Nick)}</td>
    <td>${esc(x.row.Nome || '—')}</td>
    <td class="num"><strong>${fmt(x.penalty)}</strong></td>
    <td class="center"><span class="adh-bar-val ${adherenceBadgeClass(x.rate)}">${pct(x.rate)}</span></td>
  </tr>`).join('');

  $('view-league').innerHTML = `
    <div class="kpis">
      ${secondaryKpi('Elegíveis (≥60%)', fmtInt(eligible.length), `${pctShort(rated.length ? (eligible.length / rated.length) * 100 : 0)} dos registros`, 'royalChampion', 'rgba(34,197,94,0.6)')}
      ${secondaryKpi('Fora (<60%)', fmtInt(outside.length), `${outside.filter(x => x.rate === 0).length} com 0%`, 'pekka', 'rgba(239,68,68,0.6)')}
      ${secondaryKpi('Penalizados', fmtInt(penalized.length), 'Inelegíveis para a Liga', 'archer', 'rgba(239,68,68,0.7)')}
      ${secondaryKpi('Sem Cálculo', fmtInt(noCalc.length), 'Sem aderência válida', 'grandWarden', 'rgba(245,158,11,0.58)')}
    </div>
    ${searchBarHtml()}
    <div class="section-grid">
      ${panelBox(`Elegíveis (${eligible.length})`, `Aderência igual ou superior a ${cutoff}% e sem penalidade`, makeRows(eligible) ? tableHtml([{ label: 'Pos.', cls: 'num' }, 'Jogador', 'Nome', { label: 'Aderência', cls: 'center' }, { label: 'Pontos', cls: 'num' }], makeRows(eligible)) : '<div class="empty">Nenhum jogador elegível.</div>', { gold: true })}
      ${panelBox(`Fora da elegibilidade (${outside.length})`, `Aderência inferior a ${cutoff}% e sem penalidade`, makeRows(outside) ? tableHtml([{ label: 'Pos.', cls: 'num' }, 'Jogador', 'Nome', { label: 'Aderência', cls: 'center' }, { label: 'Pontos', cls: 'num' }], makeRows(outside)) : '<div class="empty">Nenhum jogador abaixo de 60%.</div>')}
    </div>
    <div style="margin-top:13px">
      ${panelBox(
        `Inelegíveis por penalidade (${penalized.length})`,
        'Jogadores com penalidade registrada não podem participar da Liga de Clãs, mesmo que tenham 60% ou mais de aderência.',
        penaltyRows
          ? tableHtml(['Jogador', 'Nome', { label: 'Penalidade', cls: 'num' }, { label: 'Aderência', cls: 'center' }], penaltyRows)
          : '<div class="empty">Nenhum jogador penalizado neste mês.</div>',
        { icon: `<span style="color:#f87171">${ICONS.alert}</span>` }
      )}
    </div>
  `;
}

function integrityIssues() {
  const issues = [];
  for (const m of DATA.months) {
    const rows = monthRows(m);
    const nickCounts = new Map();
    const idCounts = new Map();
    rows.forEach(r => {
      const nick = String(r.Nick || '').trim();
      if (nick) nickCounts.set(nick, (nickCounts.get(nick) || 0) + 1);
      if (r.ID !== null && r.ID !== undefined && r.ID !== '') {
        idCounts.set(String(r.ID), (idCounts.get(String(r.ID)) || 0) + 1);
      }
    });
    nickCounts.forEach((n, nick) => {
      if (n > 1) issues.push({ month: m, type: 'Nick duplicado', nick, field: 'Nick', value: n, detail: 'Mesmo Nick repetido no mês.' });
    });
    idCounts.forEach((n, id) => {
      if (n > 1) issues.push({ month: m, type: 'ID duplicado', nick: '—', field: 'ID', value: id, detail: 'Mesmo ID repetido no mês.' });
    });
    const activeRaids = RAID_KEYS.filter(k => weightOf(m, k) > 0).length;
    if (activeRaids !== 4) {
      issues.push({ month: m, type: 'Configuração de raides', nick: '—', field: 'Pesos', value: activeRaids, detail: 'Esperadas 4 etapas ativas.' });
    }
    rows.forEach(r => {
      SCORE_KEYS.forEach(k => {
        const v = r[k];
        if (v !== null && v !== undefined && v !== '' && ![0, 1].includes(Number(v))) {
          issues.push({ month: m, type: 'Valor fora do padrão', nick: r.Nick || '—', field: k, value: v, detail: 'Campo aceita apenas 0 ou 1.' });
        }
      });
      const expected = SCORE_KEYS.reduce((sum, k, i) => sum + Number(r[k] || 0) * Number((DATA.weights?.[m]?.values || [])[i] || 0), 0);
      if (Math.abs(expected - scoreOf(r)) > 0.01) {
        issues.push({ month: m, type: 'Pontuação divergente', nick: r.Nick || '—', field: 'Pontos', value: r.Pontos, detail: 'Soma diverge dos pesos.' });
      }
    });
  }
  return issues;
}

function renderIntegrity() {
  const m = $('month').value;
  const p = $('player').value;
  const filtered = integrityIssues().filter(x => x.month === m && (p === 'Todos' || x.nick === '—' || x.nick === p));
  const invalid = filtered.filter(x => x.type === 'Valor fora do padrão').length;
  const duplicates = filtered.filter(x => x.type.includes('duplicado')).length;
  const raidProblems = filtered.filter(x => x.type === 'Configuração de raides').length;

  const rows = filtered.map(x => `<tr>
    <td>${esc(x.month)}</td>
    <td>${esc(x.type)}</td>
    <td>${esc(x.nick)}</td>
    <td>${esc(x.field)}</td>
    <td class="num">${esc(x.value)}</td>
    <td>${esc(x.detail)}</td>
  </tr>`).join('');

  $('view-integrity').innerHTML = `
    <div class="kpis">
      ${secondaryKpi('Inconsistências', fmtInt(filtered.length), `Filtro: ${m}`, 'pekka', filtered.length ? 'rgba(239,68,68,0.6)' : 'rgba(34,197,94,0.58)')}
      ${secondaryKpi('Valores Inválidos', fmtInt(invalid), 'Diferentes de 0 ou 1', 'archer', 'rgba(245,158,11,0.58)')}
      ${secondaryKpi('Duplicidades', fmtInt(duplicates), 'Nick ou ID repetido', 'wizard', 'rgba(14,165,233,0.58)')}
      ${secondaryKpi('Configuração Raides', raidProblems ? 'Revisar' : '4/4', raidProblems ? 'Fora do padrão' : 'Etapas ativas OK', 'hogRider', 'rgba(34,197,94,0.58)')}
    </div>
    ${panelBox(
      `Consistência da Planilha · ${esc(m)}`,
      'Auditoria automática de leitura (não altera o arquivo original)',
      rows ? tableHtml(['Mês', 'Tipo', 'Jogador', 'Campo', { label: 'Valor', cls: 'num' }, 'Detalhe'], rows)
        : '<div class="empty">Nenhuma inconsistência encontrada para este mês e filtro.</div>',
      { gold: true }
    )}
  `;
}

/* ==================== NAVIGATION & STATE ==================== */
function goTab(tab, push = true) {
  if (!TAB_META[tab]) tab = 'overview';
  activeTab = tab;
  document.querySelectorAll('.nav [data-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('[data-view]').forEach(v => {
    v.classList.toggle('active', v.dataset.view === tab);
  });
  if (tab === 'wars' || tab === 'raids') {
    $('battles-group')?.classList.remove('collapsed');
  }
  const titleEl = $('page-title');
  const subEl = $('page-subtitle');
  if (tab === 'overview') {
    titleEl.innerHTML = 'Clã BOPE<span class="accent-red">br</span>';
  } else {
    titleEl.textContent = TAB_META[tab][0];
  }
  subEl.textContent = TAB_META[tab][1];
  if (push && location.hash !== '#' + tab) history.pushState(null, '', '#' + tab);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  closeMobileMenu();
}

function renderAll() {
  if (!DATA) return;
  const s = statsFor($('month').value, $('player').value || 'Todos');
  renderOverview(s);
  renderActivities(s);
  renderEvolution();
  renderRanking(s);
  renderAdherence(s);
  renderWars(s);
  renderRaids(s);
  renderClanGames(s);
  renderLeague(s);
  renderIntegrity();
}

function renderActiveViewOnly() {
  if (!DATA) return;
  const s = statsFor($('month').value, $('player').value || 'Todos');
  if (activeTab === 'ranking') renderRanking(s);
  else if (activeTab === 'wars') renderWars(s);
  else if (activeTab === 'raids') renderRaids(s);
  else if (activeTab === 'clan-games') renderClanGames(s);
  else if (activeTab === 'league') renderLeague(s);
}

function populatePlayerOptions() {
  const select = $('player');
  const prev = select.value || 'Todos';
  select.innerHTML = '<option value="Todos">Todos</option>';
  [...new Set(DATA.rows.map(r => String(r.Nick || '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .forEach(nick => {
      const opt = document.createElement('option');
      opt.value = nick;
      opt.textContent = nick;
      select.appendChild(opt);
    });
  if ([...select.options].some(o => o.value === prev)) select.value = prev;
}

function openMobileMenu() {
  $('sidebar').classList.add('is-open');
  $('nav-backdrop').classList.add('is-visible');
  $('menu-toggle').setAttribute('aria-expanded', 'true');
  document.body.classList.add('menu-open');
}

function closeMobileMenu() {
  $('sidebar').classList.remove('is-open');
  $('nav-backdrop').classList.remove('is-visible');
  $('menu-toggle').setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-open');
}

function setupScrollReveal() {
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const selector = '.panel, .group-card, .hero-kpi, .kpi-card';

  const reveal = element => {
    if (!(element instanceof Element) || !element.matches(selector) || element.dataset.revealReady) return;
    element.dataset.revealReady = 'true';
    if (reduceMotion || !('IntersectionObserver' in window)) {
      element.classList.add('reveal-on-scroll', 'is-visible');
      return;
    }
    element.classList.add('reveal-on-scroll');
    revealObserver.observe(element);
  };

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      element.classList.add('is-visible');

      element.querySelectorAll('.chart .chart-bar-rect').forEach(bar => {
        bar.classList.add('chart-bar-revealed');
      });
      element.querySelectorAll('.chart .trend-path, .chart .line-path-generic').forEach(path => {
        try {
          const length = path.getTotalLength();
          path.style.strokeDasharray = String(length);
          path.style.strokeDashoffset = String(length);
          requestAnimationFrame(() => {
            path.classList.add('chart-line-revealed');
            path.style.strokeDashoffset = '0';
          });
        } catch (_) {
          path.classList.add('chart-line-revealed');
        }
      });
      element.querySelectorAll('.donut-svg-wrap svg').forEach(svg => {
        svg.classList.add('chart-svg-revealed');
      });

      revealObserver.unobserve(element);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });

  const scan = node => {
    if (!(node instanceof Element)) return;
    reveal(node);
    node.querySelectorAll(selector).forEach(reveal);
  };

  document.querySelectorAll(selector).forEach(reveal);
  const contentObserver = new MutationObserver(records => {
    records.forEach(record => record.addedNodes.forEach(scan));
  });
  const main = document.querySelector('.main');
  if (main) contentObserver.observe(main, { childList: true, subtree: true });
}

async function init() {
  if (!EMBEDDED_DATA_B64) throw new Error('Os dados incorporados não foram encontrados.');
  if (!('DecompressionStream' in window)) throw new Error('Este navegador não oferece suporte à descompactação dos dados.');

  const bytes = Uint8Array.from(atob(EMBEDDED_DATA_B64), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const raw = await new Response(stream).arrayBuffer();
  DATA = JSON.parse(new TextDecoder().decode(raw));

  if (!DATA?.rows?.length || !DATA?.months?.length) {
    throw new Error('A planilha não retornou registros válidos.');
  }

  const monthSelect = $('month');
  monthSelect.innerHTML = '';
  DATA.months.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    monthSelect.appendChild(opt);
  });
  monthSelect.value = DATA.months.includes('Dezembro') ? 'Dezembro' : DATA.months[DATA.months.length - 1];

  populatePlayerOptions();
  $('status-text').textContent = `${DATA.rows.length} registros · ${DATA.months.length} meses`;

  renderAll();
  $('view-overview').setAttribute('aria-busy', 'false');
  goTab(location.hash.slice(1) || 'overview', false);
}

/* ==================== EVENT WIRING ==================== */
document.querySelectorAll('.nav [data-tab]').forEach(btn => {
  btn.addEventListener('click', () => goTab(btn.dataset.tab));
});

$('battles-toggle')?.addEventListener('click', () => {
  const group = $('battles-group');
  const collapsed = group.classList.toggle('collapsed');
  $('battles-toggle').setAttribute('aria-expanded', String(!collapsed));
});

document.addEventListener('click', e => {
  const goBtn = e.target.closest('[data-go]');
  if (goBtn) {
    goTab(goBtn.dataset.go);
    return;
  }
  const jumpBtn = e.target.closest('[data-select-player]');
  if (jumpBtn) {
    const nick = jumpBtn.dataset.selectPlayer;
    if (nick && [...$('player').options].some(o => o.value === nick)) {
      $('player').value = nick;
      showAllAlerts = false;
      renderAll();
      goTab('overview');
    }
  }
});

document.addEventListener('input', e => {
  const input = e.target.closest('[data-table-search]');
  if (!input) return;
  const cursor = input.selectionStart;
  tableSearch = input.value;
  renderActiveViewOnly();
  const next = document.querySelector(`[data-view="${activeTab}"] [data-table-search]`);
  if (next) {
    next.focus();
    try { next.setSelectionRange(cursor, cursor); } catch {}
  }
});

$('month').addEventListener('change', () => { showAllAlerts = false; renderAll(); });
$('player').addEventListener('change', () => { showAllAlerts = false; renderAll(); });
$('menu-toggle').addEventListener('click', () => {
  $('sidebar').classList.contains('is-open') ? closeMobileMenu() : openMobileMenu();
});
$('nav-backdrop').addEventListener('click', closeMobileMenu);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMobileMenu(); });
window.addEventListener('popstate', () => goTab(location.hash.slice(1) || 'overview', false));
window.addEventListener('hashchange', () => goTab(location.hash.slice(1) || 'overview', false));

setupScrollReveal();

init().catch(err => {
  console.error('Falha ao carregar o dashboard:', err);
  $('status-text').textContent = 'Erro ao carregar';
  $('view-overview').setAttribute('aria-busy', 'false');
  $('error-area').innerHTML = `<div class="error-box" role="alert">
    <strong>Não foi possível carregar os indicadores.</strong>
    <span>${esc(err.message)}</span>
    <button type="button" onclick="location.reload()">Tentar novamente</button>
  </div>`;
});
