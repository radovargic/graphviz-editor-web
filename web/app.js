// Graphviz Editor (web version) – canvas logic, DOT code generation and import.
// Runs entirely in the browser; nothing is sent to a server.
// Graphviz itself runs in the browser too (vendor/viz-global.js = Viz.js, Graphviz compiled to WebAssembly).
// UI strings live in i18n.js (t(), LANG, applyI18n, setLang).
// Several diagrams can be open at once in tabs; components can be selected with a
// selection rectangle and copied between tabs with ⌘C / ⌘X / ⌘V.
'use strict';

// ---------------------------------------------------------------- definitions
// canvas shape -> DOT attributes
const SHAPES = {
  box:           { dot: { shape: 'box' } },
  rounded:       { dot: { shape: 'box' }, style: 'rounded' },
  ellipse:       { dot: { shape: 'ellipse' } },
  circle:        { dot: { shape: 'circle' } },
  doublecircle:  { dot: { shape: 'doublecircle' } },
  diamond:       { dot: { shape: 'diamond' } },
  hexagon:       { dot: { shape: 'hexagon' } },
  parallelogram: { dot: { shape: 'parallelogram' } },
  cylinder:      { dot: { shape: 'cylinder' } },
  note:          { dot: { shape: 'note' } },
  plaintext:     { dot: { shape: 'plaintext' } },
};
// link type -> canvas look and DOT attributes (heads are drawn only in directed graphs)
const EDGES = {
  arrow:  { dash: '',    width: 1.4, end: true,  start: false, dot: {} },
  line:   { dash: '',    width: 1.4, end: false, start: false, dot: { arrowhead: 'none' } },
  dashed: { dash: '6 4', width: 1.4, end: true,  start: false, dot: { style: 'dashed' } },
  dotted: { dash: '2 3', width: 1.6, end: true,  start: false, dot: { style: 'dotted' } },
  bold:   { dash: '',    width: 3,   end: true,  start: false, dot: { style: 'bold' } },
  both:   { dash: '',    width: 1.4, end: true,  start: true,  dot: { dir: 'both' } },
};
const ENGINES = ['dot', 'neato', 'fdp', 'circo', 'twopi', 'canvas'];   // canvas = neato with positions from the canvas
const DEFAULT_FILL = '#ffffff', DEFAULT_STROKE = '#333333';   // Graphviz default look
const COLORS = [
  { key: 'default', fill: null,      stroke: null },
  { key: 'blue',    fill: '#dbeafe', stroke: '#2563eb' },
  { key: 'green',   fill: '#dcfce7', stroke: '#16a34a' },
  { key: 'yellow',  fill: '#fef9c3', stroke: '#ca8a04' },
  { key: 'orange',  fill: '#ffedd5', stroke: '#ea580c' },
  { key: 'red',     fill: '#fee2e2', stroke: '#dc2626' },
  { key: 'purple',  fill: '#f3e8ff', stroke: '#9333ea' },
  { key: 'gray',    fill: '#f3f4f6', stroke: '#4b5563' },
];
const tr = t;   // alias for places where a local variable is named t
const STORE_KEY = 'graphvizWebEditor.state.v1';   // reserved (single-diagram format), read once if present
const TABS_KEY = 'graphvizWebEditor.tabs.v1';     // all open tabs
const CLIP_TAG = '// graphviz-editor-clip:';      // marks copied components on the clipboard
const GRID = 10;

// ---------------------------------------------------------------- state
// Each tab: { id, name, state, undo, redo, fileHandle, dirty, sel, scroll }
const tabs = [];
let cur = null;                 // active tab
let state = null;               // diagram of the active tab (=== cur.state)
let sel = emptySel();           // selection in the active tab
let drag = null;                // mouse action in progress
let tabSeq = 1;
const defaults = { shape: 'box', color: 0, edge: 'arrow' };

function exampleState() {
  return {
    dir: 'TB', directed: true, engine: 'dot', nextId: 4,
    nodes: [
      { id: 'n1', x: 300, y: 80,  text: t('example.start'),   shape: 'rounded', color: 1 },
      { id: 'n2', x: 300, y: 190, text: t('example.process'), shape: 'box',     color: 0 },
      { id: 'n3', x: 300, y: 310, text: t('example.done'),    shape: 'diamond', color: 0 },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'n2', type: 'arrow', label: '' },
      { id: 'e2', from: 'n2', to: 'n3', type: 'arrow', label: '' },
      { id: 'e3', from: 'n3', to: 'n2', type: 'dashed', label: t('example.no') },
    ],
    edgeNext: 4,
  };
}
const blankState = (dir = 'TB') => ({ dir, directed: true, engine: 'dot', nextId: 1, edgeNext: 1, nodes: [], edges: [] });
// fills in attributes missing in older or imported states
function normalizeState(s) {
  s.dir ||= 'TB';
  if (typeof s.directed !== 'boolean') s.directed = true;
  if (!ENGINES.includes(s.engine)) s.engine = 'dot';
  s.nextId ||= s.nodes.length + 1;
  s.edgeNext ||= s.edges.length + 1;
  for (const n of s.nodes) { if (!SHAPES[n.shape]) n.shape = 'box'; if (!COLORS[n.color]) n.color = 0; }
  for (const e of s.edges) { if (!EDGES[e.type]) e.type = 'arrow'; e.label ||= ''; }
  return s;
}

// ---------------------------------------------------------------- selection
function emptySel() { return { nodes: new Set(), edges: new Set() }; }
const selCount = () => sel.nodes.size + sel.edges.size;
const isSel = (kind, id) => (kind === 'node' ? sel.nodes : sel.edges).has(id);
function selectOnly(kind, id) { sel = emptySel(); (kind === 'node' ? sel.nodes : sel.edges).add(id); }
function toggleSel(kind, id) {
  const set = kind === 'node' ? sel.nodes : sel.edges;
  set.has(id) ? set.delete(id) : set.add(id);
}
// the single selected item, or null when nothing / more than one item is selected
function single() {
  if (selCount() !== 1) return null;
  return sel.nodes.size ? { kind: 'node', id: [...sel.nodes][0] } : { kind: 'edge', id: [...sel.edges][0] };
}
function validateSel() {
  sel.nodes.forEach((id) => { if (!node(id)) sel.nodes.delete(id); });
  sel.edges.forEach((id) => { if (!edge(id)) sel.edges.delete(id); });
}
function selectAll() {
  sel = { nodes: new Set(state.nodes.map((n) => n.id)), edges: new Set(state.edges.map((e) => e.id)) };
}

// ---------------------------------------------------------------- helpers
const $ = (id) => document.getElementById(id);
const svg = $('canvas'), layer = $('layer');
const measureCtx = document.createElement('canvas').getContext('2d');

function textWidth(s, size = 14) {
  measureCtx.font = `${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  return measureCtx.measureText(s).width;
}
const splitLines = (t) => String(t).split(/<br\s*\/?>/i);
const escXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const node = (id) => state.nodes.find((n) => n.id === id);
const edge = (id) => state.edges.find((e) => e.id === id);
const snap = (v) => Math.round(v / GRID) * GRID;

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 1600);
}

function svgPoint(ev) {
  const p = svg.createSVGPoint();
  p.x = ev.clientX; p.y = ev.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}

// ---------------------------------------------------------------- geometry
function nodeSize(n) {
  const lines = splitLines(n.text || ' ');
  const tw = Math.max(20, ...lines.map((l) => textWidth(l)));
  const th = lines.length * 18;
  let w = tw + 30, h = th + 20;
  switch (n.shape) {
    case 'ellipse': w = tw * 1.25 + 34; h = Math.max(th * 1.3 + 18, 40); break;
    case 'circle': w = h = Math.max(tw + 26, th + 26, 46); break;
    case 'doublecircle': w = h = Math.max(tw + 36, th + 36, 56); break;
    case 'diamond': w = Math.max(tw * 1.5 + 34, 90); h = Math.max(th * 1.6 + 34, 64); break;
    case 'hexagon': w += 26; break;
    case 'parallelogram': w += 30; break;
    case 'cylinder': h += 16; break;
    case 'note': w += 10; break;
    case 'plaintext': w = tw + 12; h = th + 8; break;
  }
  return { w, h };
}

// point on the node border in the direction of (tx, ty)
function borderPoint(n, tx, ty) {
  const { w, h } = nodeSize(n);
  const dx = tx - n.x, dy = ty - n.y;
  if (!dx && !dy) return { x: n.x, y: n.y };
  let t;
  if (['circle', 'doublecircle', 'ellipse'].includes(n.shape)) t = 1 / Math.hypot(dx / (w / 2), dy / (h / 2));
  else if (n.shape === 'diamond') t = 1 / (Math.abs(dx) / (w / 2) + Math.abs(dy) / (h / 2));
  else t = Math.min((w / 2) / Math.abs(dx || 1e-9), (h / 2) / Math.abs(dy || 1e-9));
  return { x: n.x + dx * t, y: n.y + dy * t };
}

function nodeAt(p) {
  for (let i = state.nodes.length - 1; i >= 0; i--) {
    const n = state.nodes[i], { w, h } = nodeSize(n);
    if (Math.abs(p.x - n.x) <= w / 2 + 6 && Math.abs(p.y - n.y) <= h / 2 + 6) return n;
  }
  return null;
}

function shapeSvg(n, w, h, fill, stroke, sw) {
  const x = -w / 2, y = -h / 2;
  const a = `fill="${fill}" stroke="${stroke}" stroke-width="${sw}"`;
  switch (n.shape) {
    case 'rounded': return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" ${a}/>`;
    case 'ellipse': return `<ellipse rx="${w / 2}" ry="${h / 2}" ${a}/>`;
    case 'circle':  return `<circle r="${w / 2}" ${a}/>`;
    case 'doublecircle':
      return `<circle r="${w / 2}" ${a}/><circle r="${w / 2 - 4}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`;
    case 'diamond': return `<polygon points="0,${y} ${-x},0 0,${-y} ${x},0" ${a}/>`;
    case 'hexagon': {
      const c = 14;
      return `<polygon points="${x + c},${y} ${-x - c},${y} ${-x},0 ${-x - c},${-y} ${x + c},${-y} ${x},0" ${a}/>`;
    }
    case 'parallelogram': {
      const c = 14;
      return `<polygon points="${x + c},${y} ${-x},${y} ${-x - c},${-y} ${x},${-y}" ${a}/>`;
    }
    case 'cylinder': {
      const ry = 8, rx = w / 2, body = h - 2 * ry;
      return `<path d="M${x},${y + ry} a${rx},${ry} 0 0 0 ${w},0 a${rx},${ry} 0 0 0 ${-w},0 v${body} a${rx},${ry} 0 0 0 ${w},0 v${-body}" ${a}/>`;
    }
    case 'note': {
      const c = 10;
      return `<path d="M${x},${y} H${-x - c} L${-x},${y + c} V${-y} H${x} Z" ${a}/>` +
        `<path d="M${-x - c},${y} V${y + c} H${-x}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`;
    }
    case 'plaintext':
      // invisible box (still clickable); outlined only when selected
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" fill-opacity="0.01" ` +
        (stroke === 'var(--sel)' ? `stroke="${stroke}" stroke-dasharray="3 3" stroke-width="1.5"` : 'stroke="none"') + '/>';
    default: return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" ${a}/>`;
  }
}

// ---------------------------------------------------------------- canvas rendering
function render() {
  let out = '';

  // links – parallel links between the same pair of nodes are spread into arcs
  const groups = new Map();
  for (const e of state.edges) {
    const key = [e.from, e.to].sort().join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  for (const e of state.edges) {
    const a = node(e.from), b = node(e.to);
    if (!a || !b) continue;
    const grp = groups.get([e.from, e.to].sort().join('|'));
    const i = grp.indexOf(e), m = grp.length;
    let off = (i - (m - 1) / 2) * 40;
    if (e.from > e.to) off = -off; // same normal orientation for both directions
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const px = -(b.y - a.y) / len, py = (b.x - a.x) / len;
    const cx = mx + px * off * 2, cy = my + py * off * 2;
    const p1 = borderPoint(a, off ? cx : b.x, off ? cy : b.y);
    const p2 = borderPoint(b, off ? cx : a.x, off ? cy : a.y);
    const d = off ? `M${p1.x},${p1.y} Q${cx},${cy} ${p2.x},${p2.y}` : `M${p1.x},${p1.y} L${p2.x},${p2.y}`;
    const st = EDGES[e.type] || EDGES.arrow;
    const selected = isSel('edge', e.id);
    const color = selected ? 'var(--sel)' : '#333';
    const mk = selected ? 'url(#arrowSel)' : 'url(#arrow)';
    const heads = state.directed;
    out += `<g class="edge" data-kind="edge" data-id="${e.id}">` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${selected ? st.width + 0.8 : st.width}"` +
      (st.dash ? ` stroke-dasharray="${st.dash}"` : '') +
      (heads && st.end ? ` marker-end="${mk}"` : '') + (heads && st.start ? ` marker-start="${mk}"` : '') + `/>` +
      `<path class="hit" d="${d}"/>`;
    if (e.label) {
      const lx = off ? 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x : (p1.x + p2.x) / 2;
      const ly = off ? 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y : (p1.y + p2.y) / 2;
      const lines = splitLines(e.label);
      const lw = Math.max(...lines.map((l) => textWidth(l, 13))) + 10, lh = lines.length * 16 + 4;
      out += `<rect x="${lx - lw / 2}" y="${ly - lh / 2}" width="${lw}" height="${lh}" rx="3" fill="#fff" stroke="${selected ? 'var(--sel)' : '#ddd'}"/>`;
      lines.forEach((l, k) => {
        out += `<text x="${lx}" y="${ly - lh / 2 + 15 + k * 16}" text-anchor="middle">${escXml(l)}</text>`;
      });
    }
    out += `</g>`;
  }

  // temporary line while dragging a link
  if (drag && drag.mode === 'connect') {
    const a = node(drag.from);
    out += `<line x1="${a.x}" y1="${a.y}" x2="${drag.x}" y2="${drag.y}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"` +
      (state.directed ? ' marker-end="url(#arrow)"' : '') + '/>';
  }

  // nodes
  for (const n of state.nodes) {
    const { w, h } = nodeSize(n);
    const c = COLORS[n.color] || COLORS[0];
    const selected = isSel('node', n.id);
    const isTarget = drag && drag.mode === 'connect' && drag.target === n.id;
    const stroke = selected || isTarget ? 'var(--sel)' : (c.stroke || DEFAULT_STROKE);
    out += `<g class="node${selected ? ' selected' : ''}" data-kind="node" data-id="${n.id}" transform="translate(${n.x},${n.y})">` +
      shapeSvg(n, w, h, c.fill || DEFAULT_FILL, stroke, selected || isTarget ? 2.5 : 1.2);
    const lines = splitLines(n.text);
    lines.forEach((l, k) => {
      const y = (k - (lines.length - 1) / 2) * 18 + 5;
      out += `<text x="0" y="${y}" text-anchor="middle">${escXml(l)}</text>`;
    });
    out += `<circle class="handle" data-handle="1" cx="${w / 2 + 2}" cy="0" r="6"/></g>`;
  }

  // selection rectangle
  if (drag && drag.mode === 'marquee') {
    const r = marqueeRect(drag);
    out += `<rect class="marquee" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`;
  }
  layer.innerHTML = out;
}

// ---------------------------------------------------------------- DOT code
const PLAIN_ID = /^[A-Za-z_][A-Za-z0-9_]*$/;
const dotId = (id) => (PLAIN_ID.test(id) ? id : dotStr(id));
// quoted DOT string; <br> in the editor text becomes a line break
const dotStr = (s) => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/<br\s*\/?>/gi, '\\n') + '"';
function dotAttrs(obj) {
  const parts = Object.entries(obj).filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${/^[A-Za-z0-9_.]+$/.test(v) ? v : dotStr(v)}`);
  return parts.length ? ` [${parts.join(', ')}]` : '';
}
const FONT = 'Helvetica,Arial,sans-serif';

function generateCode(nodes = state.nodes, edges = state.edges, g = state) {
  const vertical = g.dir === 'TB' || g.dir === 'BT';
  const order = [...nodes].sort((a, b) => vertical
    ? (snapRow(a.y) - snapRow(b.y)) || (a.x - b.x)
    : (snapRow(a.x) - snapRow(b.x)) || (a.y - b.y));
  const ids = new Set(order.map((n) => n.id));
  const canvasPos = g.engine === 'canvas';
  const graphAttrs = { rankdir: g.dir };
  if (canvasPos) Object.assign(graphAttrs, { layout: 'neato', splines: 'true', overlap: 'true' });
  else if (g.engine !== 'dot') graphAttrs.layout = g.engine;

  const lines = [`${g.directed ? 'digraph' : 'graph'} G {`];
  lines.push(`    graph${dotAttrs(graphAttrs)};`);
  lines.push(`    node [fontname="${FONT}", fontsize=12];`);
  lines.push(`    edge [fontname="${FONT}", fontsize=10];`);
  lines.push('');
  for (const n of order) {
    const s = SHAPES[n.shape] || SHAPES.box;
    const c = COLORS[n.color];
    const styles = [];
    if (s.style) styles.push(s.style);
    const a = { label: n.text, ...s.dot };
    if (c && c.fill && n.shape !== 'plaintext') { styles.push('filled'); a.fillcolor = c.fill; a.color = c.stroke; }
    if (styles.length) a.style = styles.join(',');
    if (canvasPos) a.pos = `${(n.x / 72).toFixed(2)},${(-n.y / 72).toFixed(2)}!`;
    lines.push(`    ${dotId(n.id)} [${Object.entries(a).map(([k, v]) => `${k}=${k === 'label' || /[^A-Za-z0-9_]/.test(v) ? dotStr(v) : v}`).join(', ')}];`);
  }
  const sorted = edges.filter((e) => ids.has(e.from) && ids.has(e.to));
  if (sorted.length) lines.push('');
  const op = g.directed ? '->' : '--';
  for (const e of sorted) {
    const st = EDGES[e.type] || EDGES.arrow;
    const a = {};
    if (e.label) a.label = e.label;
    for (const [k, v] of Object.entries(st.dot)) {
      if (!g.directed && (k === 'arrowhead' || k === 'dir')) continue;   // no heads in undirected graphs
      a[k] = v;
    }
    const attrs = Object.entries(a).map(([k, v]) => `${k}=${k === 'label' ? dotStr(v) : v}`).join(', ');
    lines.push(`    ${dotId(e.from)} ${op} ${dotId(e.to)}${attrs ? ` [${attrs}]` : ''};`);
  }
  lines.push('}');
  return lines.join('\n');
}
// nodes in roughly the same row/column (±30 px) count as one rank
const snapRow = (v) => Math.round(v / 60);

// ---------------------------------------------------------------- Graphviz (Viz.js)
let viz = null;
const vizReady = (window.Viz ? Viz.instance() : Promise.reject(new Error('Viz.js missing')))
  .then((v) => { viz = v; })
  .catch(() => { /* preview shows a message */ });
const engineOf = (g) => (g.engine === 'canvas' ? 'neato' : g.engine || 'dot');

// ---------------------------------------------------------------- preview
let previewTimer = null, previewSeq = 0;
function schedulePreview(code) {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => renderPreview(code), 250);
}
async function renderPreview(code) {
  const box = $('preview');
  await vizReady;
  if (!viz) {
    box.innerHTML = `<div class="err">${escXml(t('preview.unavailable'))}</div>`;
    return;
  }
  const seq = ++previewSeq;
  try {
    const el = viz.renderSVGElement(code, { engine: engineOf(state) });
    if (seq === previewSeq) { box.innerHTML = ''; box.appendChild(el); }
  } catch (err) {
    if (seq === previewSeq) box.innerHTML = `<div class="err">${escXml(t('preview.error'))}\n${escXml(err.message || err)}</div>`;
  }
}

// ---------------------------------------------------------------- update everything
function update({ save = true } = {}) {
  render();
  const code = generateCode();
  const ta = $('code');
  if (ta.value !== code) {
    ta.value = code;
    schedulePreview(code);
  }
  syncProps();
  syncGraphProps();
  $('btnUndo').disabled = !cur.undo.length;
  $('btnRedo').disabled = !cur.redo.length;
  renderTabs();
  if (save) persist();
}

function setState(next) { state = next; cur.state = next; }

function pushUndo() {
  cur.undo.push(JSON.stringify(state));
  if (cur.undo.length > 200) cur.undo.shift();
  cur.redo.length = 0;
  cur.dirty = true;
}
function undo() {
  if (!cur.undo.length) return;
  cur.redo.push(JSON.stringify(state));
  setState(JSON.parse(cur.undo.pop()));
  cur.dirty = true;
  validateSel(); update();
}
function redo() {
  if (!cur.redo.length) return;
  cur.undo.push(JSON.stringify(state));
  setState(JSON.parse(cur.redo.pop()));
  cur.dirty = true;
  validateSel(); update();
}

// ---------------------------------------------------------------- operations
function freshNodeId() {
  let id;
  do { id = 'n' + state.nextId++; } while (node(id));
  return id;
}
function freshEdgeId() {
  let id;
  do { id = 'e' + state.edgeNext++; } while (edge(id));
  return id;
}
function addNode(x, y, text = t('node.default')) {
  pushUndo();
  const n = { id: freshNodeId(), x: snap(x), y: snap(y), text, shape: defaults.shape, color: defaults.color };
  state.nodes.push(n);
  selectOnly('node', n.id);
  return n;
}
function addEdge(from, to) {
  const e = { id: freshEdgeId(), from, to, type: defaults.edge, label: '' };
  state.edges.push(e);
  return e;
}
function deleteSelection() {
  if (!selCount()) return;
  pushUndo();
  state.nodes = state.nodes.filter((n) => !sel.nodes.has(n.id));
  state.edges = state.edges.filter((e) => !sel.edges.has(e.id) && !sel.nodes.has(e.from) && !sel.nodes.has(e.to));
  sel = emptySel();
  update();
}
function focusText() {
  const el = $('propText');
  if (el.disabled) return;
  setTimeout(() => { el.focus(); el.select(); }, 0);
}

// ---------------------------------------------------------------- properties panel
function fillSelect(el, entries) {
  el.innerHTML = entries.map(([v, l]) => `<option value="${v}">${escXml(l)}</option>`).join('');
}
function fillSelects() {
  fillSelect($('propShape'), Object.keys(SHAPES).map((k) => [k, t('shape.' + k)]));
  fillSelect($('propEdge'), Object.keys(EDGES).map((k) => [k, t('edge.' + k)]));
  fillSelect($('propColor'), COLORS.map((c, i) => [i, t('color.' + c.key)]));
}
fillSelects();

const selNodes = () => state.nodes.filter((n) => sel.nodes.has(n.id));
const selEdges = () => state.edges.filter((e) => sel.edges.has(e.id));

function syncProps() {
  const input = $('propText');
  const one = single();
  const n = one && one.kind === 'node' ? node(one.id) : null;
  const e = one && one.kind === 'edge' ? edge(one.id) : null;
  input.disabled = !one;
  const val = n ? n.text : e ? e.label : '';
  if (document.activeElement !== input) input.value = val;
  input.placeholder = e ? tr('prop.edgePlaceholder')
    : selCount() > 1 ? tr('prop.multi', selCount()) : tr('prop.placeholder');
  const firstNode = selNodes()[0], firstEdge = selEdges()[0];
  $('propShape').value = firstNode ? firstNode.shape : defaults.shape;
  $('propColor').value = String(firstNode ? firstNode.color : defaults.color);
  $('propEdge').value = firstEdge ? firstEdge.type : defaults.edge;
  $('btnDelete').disabled = !selCount();
  $('dir').value = state.dir;
}

let textUndoDone = false;
$('propText').addEventListener('focus', () => { textUndoDone = false; });
$('propText').addEventListener('input', (ev) => {
  const one = single();
  if (!one) return;
  if (!textUndoDone) { pushUndo(); textUndoDone = true; }
  if (one.kind === 'node') node(one.id).text = ev.target.value;
  else edge(one.id).label = ev.target.value;
  update();
});
$('propText').addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === 'Escape') ev.target.blur();
});
// shape, color and link type apply to all selected nodes / links
$('propShape').addEventListener('change', (ev) => {
  defaults.shape = ev.target.value;
  const ns = selNodes();
  if (ns.length) { pushUndo(); ns.forEach((n) => { n.shape = ev.target.value; }); }
  update();
});
$('propColor').addEventListener('change', (ev) => {
  defaults.color = Number(ev.target.value);
  const ns = selNodes();
  if (ns.length) { pushUndo(); ns.forEach((n) => { n.color = defaults.color; }); }
  update();
});
$('propEdge').addEventListener('change', (ev) => {
  defaults.edge = ev.target.value;
  const es = selEdges();
  if (es.length) { pushUndo(); es.forEach((e) => { e.type = ev.target.value; }); }
  update();
});
$('dir').addEventListener('change', (ev) => { pushUndo(); state.dir = ev.target.value; update(); });
$('btnDelete').addEventListener('click', deleteSelection);
$('btnUndo').addEventListener('click', undo);
$('btnRedo').addEventListener('click', redo);
$('btnAddNode').addEventListener('click', () => {
  const wrap = $('canvasWrap');
  const x = wrap.scrollLeft + wrap.clientWidth / 2 + (Math.random() - 0.5) * 80;
  const y = wrap.scrollTop + wrap.clientHeight / 2 + (Math.random() - 0.5) * 80;
  addNode(x, y);
  update();
  focusText();
});

// ---------------------------------------------------------------- mouse on the canvas
function marqueeRect(d) {
  return { x: Math.min(d.x0, d.x), y: Math.min(d.y0, d.y), w: Math.abs(d.x - d.x0), h: Math.abs(d.y - d.y0) };
}
// nodes touched by the selection rectangle, plus links whose both ends are selected
function applyMarquee(d) {
  const r = marqueeRect(d);
  sel = { nodes: new Set(d.base.nodes), edges: new Set(d.base.edges) };
  for (const n of state.nodes) {
    const { w, h } = nodeSize(n);
    if (n.x + w / 2 >= r.x && n.x - w / 2 <= r.x + r.w && n.y + h / 2 >= r.y && n.y - h / 2 <= r.y + r.h) sel.nodes.add(n.id);
  }
  for (const e of state.edges) {
    if (sel.nodes.has(e.from) && sel.nodes.has(e.to)) sel.edges.add(e.id);
  }
}

svg.addEventListener('mousedown', (ev) => {
  if (ev.button !== 0) return;
  document.activeElement?.blur?.();
  const p = svgPoint(ev);
  const g = ev.target.closest('[data-kind]');
  const additive = ev.metaKey || ev.ctrlKey;
  if (!g) {
    // empty canvas: selection rectangle (⌘/Ctrl adds to the current selection)
    const base = additive ? sel : emptySel();
    drag = { mode: 'marquee', x0: p.x, y0: p.y, x: p.x, y: p.y, base: { nodes: [...base.nodes], edges: [...base.edges] } };
    if (!additive) sel = emptySel();
    update({ save: false });
    ev.preventDefault();
    return;
  }
  const kind = g.dataset.kind, id = g.dataset.id;
  if (additive) {
    toggleSel(kind, id);
    update({ save: false });
    ev.preventDefault();
    return;
  }
  if (kind === 'node' && (ev.target.dataset.handle || ev.shiftKey)) {
    selectOnly('node', id);
    drag = { mode: 'connect', from: id, x: p.x, y: p.y, target: null };
  } else if (kind === 'node') {
    if (!isSel('node', id)) selectOnly('node', id);
    // move all selected nodes together
    const orig = new Map(selNodes().map((n) => [n.id, { x: n.x, y: n.y }]));
    drag = { mode: 'move', x0: p.x, y0: p.y, orig, moved: false };
  } else {
    selectOnly(kind, id);
  }
  update({ save: false });
  ev.preventDefault();
});

window.addEventListener('mousemove', (ev) => {
  if (!drag) return;
  const p = svgPoint(ev);
  if (drag.mode === 'move') {
    const dx = p.x - drag.x0, dy = p.y - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    if (!drag.moved) { pushUndo(); drag.moved = true; }
    for (const [id, o] of drag.orig) {
      const n = node(id);
      if (!n) continue;
      n.x = snap(Math.max(20, o.x + dx));
      n.y = snap(Math.max(20, o.y + dy));
    }
    update({ save: false });
  } else if (drag.mode === 'connect') {
    drag.x = p.x; drag.y = p.y;
    const target = nodeAt(p);
    drag.target = target && target.id !== drag.from ? target.id : null;
    render();
  } else if (drag.mode === 'marquee') {
    drag.x = p.x; drag.y = p.y;
    applyMarquee(drag);
    render();
    syncProps();
  }
});

window.addEventListener('mouseup', (ev) => {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.mode === 'marquee') {
    const p = svgPoint(ev);
    d.x = p.x; d.y = p.y;
    if (Math.hypot(d.x - d.x0, d.y - d.y0) > 3) applyMarquee(d);
    update({ save: false });
    return;
  }
  if (d.mode === 'connect') {
    const p = svgPoint(ev);
    const target = nodeAt(p);
    const a = node(d.from);
    if (target && target.id !== d.from) {
      pushUndo();
      const e = addEdge(d.from, target.id);
      selectOnly('edge', e.id);
    } else if (!target && Math.hypot(p.x - a.x, p.y - a.y) > 40) {
      // dropped on empty space -> new node linked to the source
      const n = addNode(p.x, p.y);
      addEdge(d.from, n.id);
      update();
      focusText();
      return;
    }
  }
  if (d.mode === 'move' && !d.moved) { update({ save: false }); return; }
  update();
});

svg.addEventListener('dblclick', (ev) => {
  const g = ev.target.closest('[data-kind]');
  if (!g) {
    const p = svgPoint(ev);
    addNode(p.x, p.y);
    update();
  } else {
    selectOnly(g.dataset.kind, g.dataset.id);
    update({ save: false });
  }
  focusText();
});

// ---------------------------------------------------------------- keyboard
const isTyping = () => {
  const el = document.activeElement;
  return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
};

window.addEventListener('keydown', (ev) => {
  if ($('pasteDialog').open) return;
  const typing = isTyping();
  const mod = ev.metaKey || ev.ctrlKey;
  const k = ev.key.toLowerCase();
  if (mod && k === 'z' && !typing) {
    ev.preventDefault();
    ev.shiftKey ? redo() : undo();
  } else if (mod && k === 'y' && !typing) {
    ev.preventDefault(); redo();
  } else if (mod && k === 'a' && !typing) {
    ev.preventDefault(); selectAll(); update({ save: false });
  } else if (mod && (k === 'c' || k === 'x') && !typing && sel.nodes.size) {
    ev.preventDefault();
    copySelection(k === 'x');
  } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && !typing && selCount()) {
    ev.preventDefault(); deleteSelection();
  } else if (ev.key === 'Escape' && !typing) {
    sel = emptySel(); update({ save: false });
  } else if (ev.key === 'Enter' && !typing && single()) {
    ev.preventDefault(); focusText();
  }
});

// ---------------------------------------------------------------- copying
async function copyText(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove();
  }
  if (msg) toast(msg);
}
$('btnCopy').addEventListener('click', () => copyText($('code').value, t('toast.copied')));
$('btnCopyQuarto').addEventListener('click', () =>
  copyText('```{dot}\n' + $('code').value + '\n```', t('toast.quartoCopied')));

// Copied components go to the system clipboard as plain DOT code (usable anywhere)
// followed by a comment line with the exact data, so they can be pasted into another tab
// (or another editor window) with the same shapes, colors and positions.
function copySelection(cut = false) {
  const nodes = selNodes().map((n) => ({ ...n }));
  const ids = new Set(nodes.map((n) => n.id));
  const edges = state.edges.filter((e) => ids.has(e.from) && ids.has(e.to)).map((e) => ({ ...e }));
  const text = generateCode(nodes, edges) + '\n' + CLIP_TAG + ' ' + JSON.stringify({ nodes, edges }) + '\n';
  copyText(text, t(cut ? 'toast.cutN' : 'toast.copiedN', nodes.length, edges.length));
  if (cut) deleteSelection();
}

function pasteComponents(data) {
  if (!data || !Array.isArray(data.nodes) || !data.nodes.length) return;
  // shift the pasted copy while it would land exactly on existing nodes
  let off = 0;
  const taken = (dx) => data.nodes.some((n) => state.nodes.some((m) => Math.abs(m.x - (n.x + dx)) < 5 && Math.abs(m.y - (n.y + dx)) < 5));
  while (off < 600 && taken(off)) off += 30;
  pushUndo();
  const idMap = new Map();
  sel = emptySel();
  for (const n of data.nodes) {
    const copy = { ...n, id: freshNodeId(), x: snap(Math.max(20, n.x + off)), y: snap(Math.max(20, n.y + off)) };
    if (!SHAPES[copy.shape]) copy.shape = 'rect';
    if (!COLORS[copy.color]) copy.color = 0;
    idMap.set(n.id, copy.id);
    state.nodes.push(copy);
    sel.nodes.add(copy.id);
  }
  let edgeCount = 0;
  for (const e of data.edges || []) {
    if (!idMap.has(e.from) || !idMap.has(e.to)) continue;
    const copy = { ...e, id: freshEdgeId(), from: idMap.get(e.from), to: idMap.get(e.to) };
    if (!EDGES[copy.type]) copy.type = 'arrow';
    state.edges.push(copy);
    sel.edges.add(copy.id);
    edgeCount++;
  }
  update();
  toast(t('toast.pastedN', data.nodes.length, edgeCount));
}

// ---------------------------------------------------------------- graph type and layout engine
function fillEngineSelect() {
  fillSelect($('engine'), ENGINES.map((k) => [k, t('engine.' + k)]));
  fillSelect($('graphType'), [['digraph', t('graph.directed')], ['graph', t('graph.undirected')]]);
}
fillEngineSelect();
$('graphType').addEventListener('change', (ev) => { pushUndo(); state.directed = ev.target.value === 'digraph'; update(); });
$('engine').addEventListener('change', (ev) => { pushUndo(); state.engine = ev.target.value; update(); });
function syncGraphProps() {
  $('graphType').value = state.directed ? 'digraph' : 'graph';
  $('engine').value = state.engine;
  $('dir').disabled = !['dot'].includes(state.engine);
}

// ---------------------------------------------------------------- DOT import
// A file saved by this editor carries the canvas layout in a comment (Graphviz ignores it).
const LAYOUT_TAG = '// graphviz-editor-layout:';

// extracts the DOT graph itself from a longer text (e.g. a Quarto/Markdown ```{dot} block)
function extractDot(text) {
  const blocks = [...text.matchAll(/```+\s*\{?\s*(?:dot|graphviz)[^\n]*\n([\s\S]*?)```/gi)].map((m) => m[1]);
  if (blocks.length) return blocks[0];
  const h = text.match(/^[ \t]*(strict\s+)?(di)?graph\b/im);
  return h ? text.slice(h.index) : text;
}

// Any DOT is parsed and laid out by Graphviz itself (JSON output); the result becomes the canvas.
// Clusters/subgraphs are flattened, unknown shapes become boxes.
function parseDot(src) {
  const tagLine = src.split('\n').find((l) => l.trim().startsWith(LAYOUT_TAG));
  if (tagLine) return JSON.parse(tagLine.trim().slice(LAYOUT_TAG.length));
  if (!viz) throw new Error(t('err.vizNotReady'));
  src = extractDot(src);
  if (!/^\s*(strict\s+)?(di)?graph\b/i.test(src.replace(/^\s*(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)\s*/g, ''))) {
    throw new Error(t('err.noGraph'));
  }
  const declaredEngine = (src.match(/\blayout\s*=\s*"?(\w+)/) || [])[1];
  const g = viz.renderJSON(src, { engine: 'dot' });
  const directed = g.directed !== false;
  const dir = ['TB', 'LR', 'BT', 'RL'].includes(String(g.rankdir || '').toUpperCase()) ? g.rankdir.toUpperCase() : 'TB';
  const [llx, lly, urx, ury] = String(g.bb || '0,0,0,0').split(',').map(Number);
  const S = 1.4;   // Graphviz points -> canvas pixels (canvas nodes are a bit larger)

  const objects = g.objects || [];
  const isNode = (o) => !('nodes' in o) && !('subgraphs' in o) && !('edges' in o) && o.pos;
  const byGvid = new Map();
  const nodes = [];
  for (const o of objects) {
    if (!isNode(o)) continue;
    const [px, py] = o.pos.split(',').map(Number);
    let label = o.label === undefined || o.label === '\\N' ? o.name : String(o.label);
    label = label.replace(/<br\s*\/?>/gi, '\\n').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')   // HTML labels -> plain text
      .replace(/\\N/g, o.name).replace(/\\[nlr]/g, '<br>').replace(/(<br>)+$/, '').trim();
    const style = String(o.style || '');
    let shape = String(o.shape || 'ellipse').toLowerCase();
    if (shape === 'rect' || shape === 'rectangle' || shape === 'square') shape = 'box';
    if (shape === 'box' && style.includes('rounded')) shape = 'rounded';
    if (shape === 'oval') shape = 'ellipse';
    if (shape === 'none' || shape === 'plain') shape = 'plaintext';
    if (!SHAPES[shape]) shape = 'box';
    const fill = String(o.fillcolor || (style.includes('filled') ? o.color : '') || '').toLowerCase();
    const ci = COLORS.findIndex((c) => c.fill && c.fill === fill);
    const n = { id: o.name, text: label || o.name, shape, color: ci > 0 ? ci : 0, x: snap((px - llx) * S + 80), y: snap((ury - py) * S + 60) };
    byGvid.set(o._gvid, n.id);
    nodes.push(n);
  }
  const edges = [];
  for (const e of g.edges || []) {
    const from = byGvid.get(e.tail), to = byGvid.get(e.head);
    if (!from || !to) continue;
    const style = String(e.style || '');
    let type = 'arrow';
    if (style.includes('dashed')) type = 'dashed';
    else if (style.includes('dotted')) type = 'dotted';
    else if (style.includes('bold') || Number(e.penwidth) >= 2) type = 'bold';
    else if (e.dir === 'both') type = 'both';
    else if (e.arrowhead === 'none' || e.dir === 'none') type = 'line';
    let label = e.label ? String(e.label).replace(/<br\s*\/?>/gi, '\\n').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/\\[nlr]/g, '<br>').replace(/(<br>)+$/, '').trim() : '';
    edges.push({ id: 'e' + (edges.length + 1), from, to, type, label });
  }
  if (!nodes.length) throw new Error(t('err.noGraph'));
  const res = {
    dir, directed, engine: ENGINES.includes(declaredEngine) ? declaredEngine : 'dot',
    nodes, edges, edgeNext: edges.length + 1,
  };
  // new nodes get ids that do not clash with existing ones
  res.nextId = 1 + Math.max(0, ...nodes.map((n) => +(n.id.match(/^n(\d+)$/) || [0, 0])[1]));
  return res;
}

// ---------------------------------------------------------------- tabs
const UNTITLED = 'diagram';

function untitledName() {
  const names = new Set(tabs.map((tb) => tb.name));
  if (!names.has(UNTITLED)) return UNTITLED;
  let i = 2;
  while (names.has(`${UNTITLED} ${i}`)) i++;
  return `${UNTITLED} ${i}`;
}
function makeTab(st, name, handle = null, dirty = false) {
  return { id: 't' + tabSeq++, name: name || untitledName(), state: st, undo: [], redo: [], fileHandle: handle, dirty, sel: emptySel(), scroll: null };
}
// a tab that can be reused when opening a file (empty, untouched, not tied to a file)
const isBlank = (tb) => !tb.state.nodes.length && !tb.dirty && !tb.fileHandle && !tb.undo.length;

function activateTab(tb) {
  const wrap = $('canvasWrap');
  if (cur) { cur.sel = sel; cur.scroll = { x: wrap.scrollLeft, y: wrap.scrollTop }; }
  cur = tb;
  state = tb.state;
  sel = tb.sel || emptySel();
  validateSel();
  drag = null;
  $('saveName').value = tb.name;
  update();
  if (tb.scroll) { wrap.scrollLeft = tb.scroll.x; wrap.scrollTop = tb.scroll.y; }
}
function newTab(st = blankState(state ? state.dir : 'TB'), name = null, handle = null) {
  const tb = makeTab(st, name, handle);
  const i = cur ? tabs.indexOf(cur) + 1 : tabs.length;
  tabs.splice(i, 0, tb);
  activateTab(tb);
  return tb;
}
function closeTab(tb) {
  if (tb.dirty && tb.state.nodes.length && !confirm(t('confirm.closeTab', tb.name))) return;
  const i = tabs.indexOf(tb);
  tabs.splice(i, 1);
  if (!tabs.length) { cur = null; newTab(blankState()); return; }
  if (tb === cur) { cur = null; activateTab(tabs[Math.min(i, tabs.length - 1)]); }
  else update();
}

function renderTabs() {
  $('tabList').innerHTML = tabs.map((tb) =>
    `<div class="tab${tb === cur ? ' active' : ''}" data-tab="${tb.id}" title="${escXml(tb.name)}">` +
    `<span class="tabName">${escXml(tb.name)}</span>` +
    (tb.dirty ? '<span class="tabDirty">●</span>' : '') +
    `<button class="tabClose" data-close="${tb.id}" title="${escXml(t('tab.close.title'))}">×</button></div>`).join('');
}
$('tabList').addEventListener('mousedown', (ev) => {
  const el = ev.target.closest('[data-tab]');
  if (!el) return;
  const tb = tabs.find((x) => x.id === el.dataset.tab);
  if (ev.button === 1) { ev.preventDefault(); closeTab(tb); return; }   // middle click closes
  if (ev.button !== 0 || ev.target.closest('[data-close]')) return;
  if (tb !== cur) activateTab(tb);
});
$('tabList').addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-close]');
  if (btn) closeTab(tabs.find((x) => x.id === btn.dataset.close));
});
$('btnNewTab').addEventListener('click', () => newTab());

// all tabs are remembered by the browser (undo history is not)
function persist() {
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify({
      active: tabs.indexOf(cur),
      tabs: tabs.map((tb) => ({ name: tb.name, dirty: tb.dirty, state: tb.state })),
    }));
  } catch (_) { /* ignore (storage full or unavailable) */ }
}
const validState = (s) => s && Array.isArray(s.nodes) && Array.isArray(s.edges);

function restoreTabs() {
  try {
    const saved = JSON.parse(localStorage.getItem(TABS_KEY) || 'null');
    if (saved && Array.isArray(saved.tabs)) {
      for (const s of saved.tabs) {
        if (!validState(s.state)) continue;
        normalizeState(s.state);
        tabs.push(makeTab(s.state, s.name, null, !!s.dirty));
      }
      if (tabs.length) { activateTab(tabs[Math.max(0, Math.min(saved.active || 0, tabs.length - 1))]); return; }
    }
  } catch (_) { /* ignore */ }
  // first start: take over the diagram remembered by older versions, otherwise show the example
  let st = null;
  try {
    const v1 = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (validState(v1)) st = v1;
  } catch (_) { /* ignore */ }
  newTab(st || exampleState());
}

// ---------------------------------------------------------------- files (save / open)
const canPick = 'showSaveFilePicker' in window;   // Chrome/Edge: write directly to the opened file

function fileContent(st = state) {
  const layout = { dir: st.dir, directed: st.directed, engine: st.engine, nextId: st.nextId, edgeNext: st.edgeNext, nodes: st.nodes, edges: st.edges };
  return generateCode(st.nodes, st.edges, st) + '\n\n' + LAYOUT_TAG + ' ' + JSON.stringify(layout) + '\n';
}
function baseName() {
  return ($('saveName').value.trim() || 'diagram').replace(/\.(gv|dot|txt|md)$/i, '').replace(/[\\/:*?"<>|]+/g, '_');
}
const stripExt = (fileName) => fileName.replace(/\.(gv|dot|txt|md)$/i, '');
function setName(name) {
  cur.name = name || untitledName();
  $('saveName').value = cur.name;
}
$('saveName').addEventListener('input', (ev) => {
  cur.name = ev.target.value.trim() || UNTITLED;
  renderTabs(); persist();
});
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function save(asNew = false) {
  const tb = cur;
  try {
    if (canPick) {
      if (!tb.fileHandle || asNew) {
        tb.fileHandle = await window.showSaveFilePicker({
          suggestedName: baseName() + '.gv',
          types: [{ description: 'Graphviz DOT', accept: { 'text/plain': ['.gv', '.dot'] } }],
        });
        if (tb === cur) setName(stripExt(tb.fileHandle.name)); else tb.name = stripExt(tb.fileHandle.name);
      }
      const w = await tb.fileHandle.createWritable();
      await w.write(fileContent(tb.state));
      await w.close();
      toast(t('toast.saved', tb.fileHandle.name));
    } else {
      download(baseName() + '.gv', fileContent(tb.state), 'text/plain;charset=utf-8');
      toast(t('toast.downloaded', baseName() + '.gv'));
    }
    tb.dirty = false;
    update();
  } catch (err) {
    if (err.name !== 'AbortError') toast(t('toast.saveError', err.message));
  }
}

// Opens a diagram in a new tab (or in the current one, if it is empty and untouched).
function loadText(text, name, handle = null, msg = null) {
  const next = parseDot(text);
  if (!validState(next)) throw new Error(t('err.unknownFormat'));
  normalizeState(next);
  const title = stripExt(name || '') || null;
  if (cur && isBlank(cur)) {
    setState(next);
    sel = emptySel();
    cur.fileHandle = handle;
    cur.dirty = false;
    setName(title);
    update();
  } else {
    newTab(next, title, handle);
  }
  toast(msg || t('toast.opened', name));
}

// ---------------------------------------------------------------- paste from the clipboard
function importFromText(text) {
  if (!text || !text.trim()) { toast(t('toast.clipboardEmpty')); return false; }
  try {
    loadText(text, null, null, t('toast.pasted'));
    return true;
  } catch (err) {
    toast(t('toast.loadFailed', err.message));
    return false;
  }
}
function clipData(text) {
  const line = text.split('\n').find((l) => l.trim().startsWith(CLIP_TAG));
  if (!line) return null;
  try { return JSON.parse(line.trim().slice(CLIP_TAG.length)); } catch (_) { return null; }
}

$('btnPaste').addEventListener('click', async () => {
  const dlg = $('pasteDialog'), ta = $('pasteText');
  ta.value = '';
  dlg.returnValue = '';
  dlg.showModal();
  ta.focus();
  // if the browser allows reading the clipboard, prefill it
  try {
    const clip = await navigator.clipboard.readText();
    if (clip && !ta.value) { ta.value = clip; ta.select(); }
  } catch (_) { /* no permission – the user pastes with ⌘V */ }
});
$('pasteDialog').addEventListener('close', () => {
  if ($('pasteDialog').returnValue === 'ok') importFromText($('pasteText').value);
});
$('pasteText').addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); $('pasteOk').click(); }
});

// ⌘V outside text fields: copied components are inserted into the current diagram,
// any other DOT code is opened as a diagram (in a new tab)
document.addEventListener('paste', (ev) => {
  if (isTyping() || $('pasteDialog').open) return;
  ev.preventDefault();
  const text = ev.clipboardData.getData('text/plain');
  const data = clipData(text);
  if (data) pasteComponents(data);
  else importFromText(text);
});

async function openFile() {
  if ('showOpenFilePicker' in window) {
    try {
      const [h] = await window.showOpenFilePicker({
        types: [{ description: 'Graphviz DOT', accept: { 'text/plain': ['.gv', '.dot', '.txt', '.md'] } }],
      });
      const f = await h.getFile();
      loadText(await f.text(), f.name, h);
    } catch (err) {
      if (err.name !== 'AbortError') toast(t('toast.error', err.message));
    }
  } else {
    $('fileInput').click();
  }
}
$('fileInput').addEventListener('change', async (ev) => {
  const f = ev.target.files[0];
  ev.target.value = '';
  if (!f) return;
  try { loadText(await f.text(), f.name); } catch (err) { toast(t('toast.error', err.message)); }
});

// dropping files onto the window (each opens in its own tab)
let dragDepth = 0;
window.addEventListener('dragenter', (ev) => {
  if (ev.dataTransfer?.types.includes('Files')) { dragDepth++; document.body.classList.add('dragging'); ev.preventDefault(); }
});
window.addEventListener('dragleave', () => {
  if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); }
});
window.addEventListener('dragover', (ev) => ev.preventDefault());
window.addEventListener('drop', async (ev) => {
  ev.preventDefault();
  dragDepth = 0; document.body.classList.remove('dragging');
  const items = [...(ev.dataTransfer?.items || [])].filter((i) => i.kind === 'file');
  const entries = await Promise.all(items.map(async (item) => ({
    file: item.getAsFile(),
    handle: item.getAsFileSystemHandle ? await item.getAsFileSystemHandle().catch(() => null) : null,
  })));
  for (const { file, handle } of entries) {
    try {
      loadText(await file.text(), file.name, handle && handle.kind === 'file' ? handle : null);
    } catch (err) { toast(t('toast.error', err.message)); }
  }
});

$('btnSave').addEventListener('click', () => save(false));
$('btnSaveAs').addEventListener('click', () => save(true));
$('btnOpen').addEventListener('click', openFile);
$('btnNew').addEventListener('click', () => newTab());
$('btnSvg').addEventListener('click', () => {
  const s = document.querySelector('#preview svg');
  if (!s) { toast(t('toast.previewNotReady')); return; }
  download(baseName() + '.svg', new XMLSerializer().serializeToString(s), 'image/svg+xml');
});

window.addEventListener('keydown', (ev) => {
  if (!(ev.metaKey || ev.ctrlKey)) return;
  const k = ev.key.toLowerCase();
  if (k === 's') { ev.preventDefault(); save(ev.shiftKey); }
  else if (k === 'o') { ev.preventDefault(); openFile(); }
});

// ---------------------------------------------------------------- language switch
const langSel = $('lang');
langSel.value = LANG;
langSel.addEventListener('change', (ev) => setLang(ev.target.value));
window.addEventListener('langchange', () => {
  langSel.value = LANG;
  fillSelects();
  fillEngineSelect();
  update({ save: false });
  if (!viz) renderPreview($('code').value);
});

// ---------------------------------------------------------------- start
applyI18n();
restoreTabs();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
