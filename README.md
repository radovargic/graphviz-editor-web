# Graphviz Editor Web

*[Slovenská verzia](README.sk.md)*

A simple offline visual editor for [Graphviz](https://graphviz.org) (DOT) graphs – a sibling of
[Mermaid Editor Web](https://github.com/radovargic/mermaid-editor-web).
You draw the graph with the mouse (nodes, links, labels, colors) and the DOT code and a live Graphviz preview are generated next to it.
The resulting `.gv` file can be used directly in Quarto, Markdown or with the Graphviz command-line tools.

Graphviz itself runs in the browser ([Viz.js](https://github.com/mdaines/viz-js), Graphviz compiled to WebAssembly, bundled in `web/vendor/`),
so the editor needs no server, no installed Graphviz and no internet access; graphs are never sent anywhere.
The interface is in English by default; Slovak can be selected in the top-right corner (the choice is remembered).

## Usage

### A. In the browser (recommended)

Open **https://radovargic.github.io/graphviz-editor-web/** (Chrome or Edge work best).

To install it as an app in the Dock and Spotlight:

- **Chrome / Edge:** the install icon in the address bar, or *⋮ → Cast, save and share → Install page as app*.
- **Safari:** *File → Add to Dock*.

An app installed this way also works offline.

### B. macOS app (DMG)

1. Download `GraphvizEditorWeb-<version>.dmg` from [Releases](../../releases/latest).
2. Open the DMG and drag **Graphviz Editor Web** into the **Applications** folder.
3. On first launch macOS warns that it cannot verify the app (it is not signed with an Apple Developer certificate):
    1. click *Done*,
    2. open *System Settings → Privacy & Security*,
    3. at the bottom, next to the message about the blocked app, click *Open Anyway*.

   You only need to do this once.
   Alternatively, in Terminal: `xattr -dr com.apple.quarantine "/Applications/Graphviz Editor Web.app"`.

The app opens the editor in its own Google Chrome or Microsoft Edge window, otherwise in the default browser.

## Graph options

- **Graph:** directed (`digraph`, `->`) or undirected (`graph`, `--`).
- **Layout:** the Graphviz engines `dot` (hierarchy), `neato` and `fdp` (spring models), `circo` (circular), `twopi` (radial),
  or **positions from canvas** – `neato` with pinned node positions, so the result looks like the canvas.
- **Direction** (TB / LR / BT / RL) applies to the `dot` layout.
- Node shapes: box, rounded box, ellipse, circle, double circle, diamond, hexagon, parallelogram, cylinder, note, text only; 8 colors.
- Link types: arrow, line (no head), dashed, dotted, bold, two-way; labels on nodes and links (`<br>` = line break).

## Tabs, selection and copying

- Several graphs can be open at once, each in its own tab (**+** or **New** opens a new one).
  Each tab has its own undo history and its own file; a dot next to the name marks unsaved changes.
- **Drag on empty canvas** draws a selection rectangle; **⌘/Ctrl + click** adds or removes an item; **⌘A** selects all.
  Selected nodes move together; shape, color, link type and **Delete** apply to the whole selection.
- **⌘C / ⌘X / ⌘V** copy, cut and paste selected nodes with their links, also between tabs and between editor windows.
  The clipboard holds plain DOT code plus a comment line with the exact data for the editor.

## Saving and opening

- **Save** (⌘S) writes a `.gv` file: plain DOT first, then a `// graphviz-editor-layout: …` comment with the canvas layout (Graphviz ignores it).
    - Chrome / Edge: a *Save as* dialog opens; subsequent saves overwrite the same file.
    - Safari / Firefox: the file is downloaded to the *Downloads* folder.
- **Open…** (⌘O), dropping files onto the window, **Paste code** or ⌘V on the canvas open **any DOT code** in a new tab:
  Graphviz parses and lays it out and the result becomes editable.
  Clusters/subgraphs are flattened, unknown shapes become boxes, HTML labels become plain text.
- **Copy for Quarto** wraps the code in a ```` ```{dot} ```` block; a saved file can also be included in a `{dot}` cell with `//| file: diagram.gv`.
- **Download SVG** saves the rendered preview as an image.
- The browser remembers all open tabs, even after closing it.

## Development

```
web/          the app (index.html, app.js, i18n.js, style.css, vendor/viz-global.js, PWA files)
packaging/    macOS launcher (AppleScript), icon, install notes and the DMG build script
VERSION       current version
```

Run locally, as on the web:

```bash
python3 -m http.server 8792 --directory web
```

and open http://127.0.0.1:8792/.

Build the DMG locally (output in `dist/`):

```bash
./packaging/build_dmg.command
```

### New release

1. When files in `web/` change, bump `CACHE = 'graphviz-editor-vN'` in `web/sw.js` so browsers fetch the new version.
2. Bump the version in `VERSION` and commit.
3. Create and push a tag:

   ```bash
   git tag v1.0.1
   git push origin main --tags
   ```

A push to `main` deploys the web app to GitHub Pages (workflow `pages.yml`; it can also be run manually from the *Actions* tab).
A `v*` tag builds the DMG on a macOS runner and attaches it to a new release (workflow `release.yml`).

## License

Editor code: MIT, see [LICENSE](LICENSE).
Bundled Viz.js: MIT; it contains Graphviz (EPL-1.0) and Expat (MIT), see [web/vendor/LICENSE-viz.txt](web/vendor/LICENSE-viz.txt).
