// UI translations (Slovak / English).
// Language: the user's choice from the selector (stored in localStorage), otherwise English.
'use strict';

const LANG_KEY = 'graphvizWebEditor.lang';

const STRINGS = {
  en: {
    'btn.new': 'New',
    'btn.new.title': 'New empty diagram in a new tab',
    'btn.open': 'Open…',
    'btn.open.title': 'Open a .gv or .dot file (⌘O); you can also drop files onto the window',
    'btn.paste': 'Paste code',
    'btn.paste.title': 'Load DOT code from the clipboard (or press ⌘V on the canvas)',
    'save.name.placeholder': 'file name',
    'save.name.title': 'File name used when saving',
    'btn.save': 'Save',
    'btn.save.title': 'Save (⌘S)',
    'btn.saveAs': 'Save as…',
    'btn.saveAs.title': 'Save as a new file (⇧⌘S)',
    'lang.title': 'Language',

    'tb.graph': 'Graph',
    'tb.engine': 'Layout',
    'tb.dir': 'Direction',
    'tb.addNode': '+ Node',
    'tb.text': 'Text',
    'tb.shape': 'Shape',
    'tb.color': 'Color',
    'tb.edge': 'Link',
    'tb.delete': 'Delete',
    'tb.undo.title': 'Undo (⌘Z)',
    'tb.redo.title': 'Redo (⇧⌘Z)',
    'prop.placeholder': 'select a node / link',
    'prop.edgePlaceholder': 'link label (optional)',

    'hint': '<b>Double-click</b> the canvas = new node · ' +
      '<b>drag from the dot</b> (or Shift + drag a node) = link; dropping on empty space creates a new node · ' +
      '<b>double-click</b> a node/link = edit text (<code>&lt;br&gt;</code> = line break) · ' +
      '<b>drag on empty canvas</b> = select · <b>⌘/Ctrl + click</b> = add to selection · <b>⌘A</b> = select all · ' +
      '<b>⌘C / ⌘X / ⌘V</b> = copy / cut / paste (also between tabs; ⌘V with DOT code opens it) · ' +
      '<b>Del</b> = delete · <b>⌘Z</b> = undo · <b>⌘S</b> = save',

    'panel.code': 'DOT code',
    'btn.copy': 'Copy',
    'btn.copyQuarto': 'Copy for Quarto',
    'btn.copyQuarto.title': 'Wraps the code in a ```{dot} … ``` block',
    'panel.preview': 'Preview',
    'btn.svg': 'Download SVG',
    'btn.svg.title': 'Download the rendered diagram as SVG',

    'paste.heading': 'Paste DOT code',
    'paste.text': 'Paste the graph code (⌘V). It can also be a whole <code>```{dot} … ```</code> block or text that contains one.',
    'paste.placeholder': 'digraph G {\n    A [label="Start"];\n    A -> B -> C;\n}',
    'paste.cancel': 'Cancel',
    'paste.ok': 'Load',
    'drop.hint': 'Drop a .gv / .dot file to open it',

    'shape.box': 'Box',
    'shape.rounded': 'Rounded box',
    'shape.ellipse': 'Ellipse',
    'shape.circle': 'Circle',
    'shape.doublecircle': 'Double circle',
    'shape.diamond': 'Diamond',
    'shape.hexagon': 'Hexagon',
    'shape.parallelogram': 'Parallelogram',
    'shape.cylinder': 'Cylinder',
    'shape.note': 'Note',
    'shape.plaintext': 'Text only',

    'edge.arrow': 'arrow',
    'edge.line': 'line (no head)',
    'edge.dashed': 'dashed',
    'edge.dotted': 'dotted',
    'edge.bold': 'bold',
    'edge.both': 'two-way',

    'graph.directed': 'directed (digraph)',
    'graph.undirected': 'undirected (graph)',
    'engine.dot': 'dot (hierarchy)',
    'engine.neato': 'neato (spring)',
    'engine.fdp': 'fdp (spring)',
    'engine.circo': 'circo (circular)',
    'engine.twopi': 'twopi (radial)',
    'engine.canvas': 'positions from canvas',

    'color.default': 'default',
    'color.blue': 'blue',
    'color.green': 'green',
    'color.yellow': 'yellow',
    'color.orange': 'orange',
    'color.red': 'red',
    'color.purple': 'purple',
    'color.gray': 'gray',

    'example.start': 'Start',
    'example.process': 'Process',
    'example.done': 'Done?',
    'example.no': 'no',
    'node.default': 'Node',

    'preview.unavailable': 'Preview is not available (Graphviz failed to load). The code works anyway.',
    'preview.error': 'Error in DOT code:',
    'toast.copied': 'DOT code copied ✓',
    'toast.quartoCopied': 'Quarto block copied ✓',
    'toast.saved': 'Saved: {0}',
    'toast.downloaded': 'Downloaded: {0}',
    'toast.saveError': 'Error while saving: {0}',
    'toast.opened': 'Opened: {0}',
    'toast.clipboardEmpty': 'The clipboard is empty',
    'toast.pasted': 'Diagram loaded from the clipboard',
    'toast.copiedN': 'Copied: {0} nodes, {1} links',
    'toast.cutN': 'Cut: {0} nodes, {1} links',
    'toast.pastedN': 'Pasted: {0} nodes, {1} links',
    'prop.multi': '{0} items selected',
    'tab.new.title': 'New tab',
    'tab.close.title': 'Close tab',
    'confirm.closeTab': 'Close "{0}"? Unsaved changes will be lost.',
    'toast.loadFailed': 'Could not load: {0}',
    'toast.error': 'Error: {0}',
    'toast.previewNotReady': 'The preview has not been rendered yet',
    'err.vizNotReady': 'Graphviz is still loading, try again in a moment.',
    'err.noGraph': 'No graph or digraph found.',
    'err.unknownFormat': 'Unknown file format.',
  },

  sk: {
    'btn.new': 'Nový',
    'btn.new.title': 'Nový prázdny diagram v novej záložke',
    'btn.open': 'Otvoriť…',
    'btn.open.title': 'Otvoriť .gv alebo .dot (⌘O); súbory môžeš aj pretiahnuť do okna',
    'btn.paste': 'Vložiť kód',
    'btn.paste.title': 'Načítať DOT kód zo schránky (alebo stlač ⌘V na ploche)',
    'save.name.placeholder': 'názov súboru',
    'save.name.title': 'Názov súboru pri ukladaní',
    'btn.save': 'Uložiť',
    'btn.save.title': 'Uložiť (⌘S)',
    'btn.saveAs': 'Uložiť ako…',
    'btn.saveAs.title': 'Uložiť ako nový súbor (⇧⌘S)',
    'lang.title': 'Jazyk',

    'tb.graph': 'Graf',
    'tb.engine': 'Rozloženie',
    'tb.dir': 'Smer',
    'tb.addNode': '+ Uzol',
    'tb.text': 'Text',
    'tb.shape': 'Tvar',
    'tb.color': 'Farba',
    'tb.edge': 'Spojenie',
    'tb.delete': 'Zmazať',
    'tb.undo.title': 'Späť (⌘Z)',
    'tb.redo.title': 'Znova (⇧⌘Z)',
    'prop.placeholder': 'vyber uzol / spojenie',
    'prop.edgePlaceholder': 'popis spojenia (nepovinný)',

    'hint': '<b>Dvojklik</b> na plochu = nový uzol · ' +
      '<b>ťahaj z bodky</b> (alebo Shift + ťahaj uzol) = spojenie, pustenie do prázdna vytvorí nový uzol · ' +
      '<b>dvojklik</b> na uzol/spojenie = úprava textu (<code>&lt;br&gt;</code> = nový riadok) · ' +
      '<b>ťahanie po prázdnej ploche</b> = označiť · <b>⌘/Ctrl + klik</b> = pridať k výberu · <b>⌘A</b> = označiť všetko · ' +
      '<b>⌘C / ⌘X / ⌘V</b> = kopírovať / vystrihnúť / vložiť (aj medzi záložkami; ⌘V s DOT kódom ho otvorí) · ' +
      '<b>Del</b> = zmazať · <b>⌘Z</b> = späť · <b>⌘S</b> = uložiť',

    'panel.code': 'DOT kód',
    'btn.copy': 'Kopírovať',
    'btn.copyQuarto': 'Kopírovať pre Quarto',
    'btn.copyQuarto.title': 'Obalí kód do bloku ```{dot} … ```',
    'panel.preview': 'Náhľad',
    'btn.svg': 'Stiahnuť SVG',
    'btn.svg.title': 'Stiahnuť vykreslený diagram ako SVG',

    'paste.heading': 'Vložiť DOT kód',
    'paste.text': 'Vlož kód grafu (⌘V). Môže byť aj celý blok <code>```{dot} … ```</code> alebo text, ktorý taký blok obsahuje.',
    'paste.placeholder': 'digraph G {\n    A [label="Začiatok"];\n    A -> B -> C;\n}',
    'paste.cancel': 'Zrušiť',
    'paste.ok': 'Načítať',
    'drop.hint': 'Pusť súbor .gv / .dot na otvorenie',

    'shape.box': 'Obdĺžnik',
    'shape.rounded': 'Zaoblený obdĺžnik',
    'shape.ellipse': 'Elipsa',
    'shape.circle': 'Kruh',
    'shape.doublecircle': 'Dvojitý kruh',
    'shape.diamond': 'Kosoštvorec',
    'shape.hexagon': 'Šesťuholník',
    'shape.parallelogram': 'Rovnobežník',
    'shape.cylinder': 'Valec',
    'shape.note': 'Poznámka',
    'shape.plaintext': 'Len text',

    'edge.arrow': 'šípka',
    'edge.line': 'čiara (bez šípky)',
    'edge.dashed': 'čiarkovaná',
    'edge.dotted': 'bodkovaná',
    'edge.bold': 'hrubá',
    'edge.both': 'obojsmerná',

    'graph.directed': 'orientovaný (digraph)',
    'graph.undirected': 'neorientovaný (graph)',
    'engine.dot': 'dot (hierarchia)',
    'engine.neato': 'neato (pružinový)',
    'engine.fdp': 'fdp (pružinový)',
    'engine.circo': 'circo (kruhový)',
    'engine.twopi': 'twopi (radiálny)',
    'engine.canvas': 'pozície z plátna',

    'color.default': 'predvolená',
    'color.blue': 'modrá',
    'color.green': 'zelená',
    'color.yellow': 'žltá',
    'color.orange': 'oranžová',
    'color.red': 'červená',
    'color.purple': 'fialová',
    'color.gray': 'sivá',

    'example.start': 'Štart',
    'example.process': 'Spracovanie',
    'example.done': 'Hotovo?',
    'example.no': 'nie',
    'node.default': 'Uzol',

    'preview.unavailable': 'Náhľad nie je dostupný (Graphviz sa nenačítal). Kód funguje aj tak.',
    'preview.error': 'Chyba v DOT kóde:',
    'toast.copied': 'DOT kód skopírovaný ✓',
    'toast.quartoCopied': 'Quarto blok skopírovaný ✓',
    'toast.saved': 'Uložené: {0}',
    'toast.downloaded': 'Stiahnuté: {0}',
    'toast.saveError': 'Chyba pri ukladaní: {0}',
    'toast.opened': 'Otvorené: {0}',
    'toast.clipboardEmpty': 'Schránka je prázdna',
    'toast.pasted': 'Diagram načítaný zo schránky',
    'toast.copiedN': 'Skopírované: uzly {0}, spojenia {1}',
    'toast.cutN': 'Vystrihnuté: uzly {0}, spojenia {1}',
    'toast.pastedN': 'Vložené: uzly {0}, spojenia {1}',
    'prop.multi': 'vybraných položiek: {0}',
    'tab.new.title': 'Nová záložka',
    'tab.close.title': 'Zavrieť záložku',
    'confirm.closeTab': 'Zavrieť „{0}“? Neuložené zmeny sa stratia.',
    'toast.loadFailed': 'Nepodarilo sa načítať: {0}',
    'toast.error': 'Chyba: {0}',
    'toast.previewNotReady': 'Náhľad ešte nie je vykreslený',
    'err.vizNotReady': 'Graphviz sa ešte načítava, skús to o chvíľu.',
    'err.noGraph': 'Nenašiel som graph ani digraph.',
    'err.unknownFormat': 'Neznámy formát súboru.',
  },
};

function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && STRINGS[saved]) return saved;
  } catch (_) { /* storage unavailable */ }
  return 'en';
}

let LANG = detectLang();

// t('toast.saved', name) -> "Saved: name"
function t(key, ...args) {
  const s = (STRINGS[LANG] && STRINGS[LANG][key]) ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\d+)\}/g, (_, i) => (args[i] ?? ''));
}

// Translate static elements marked with data-i18n* attributes.
function applyI18n(root = document) {
  document.documentElement.lang = LANG;
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}

function setLang(lang) {
  if (!STRINGS[lang] || lang === LANG) return;
  LANG = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch (_) { /* storage unavailable */ }
  applyI18n();
  window.dispatchEvent(new Event('langchange'));
}
