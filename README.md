# Graphviz Editor Web

A simple offline visual editor for [Graphviz](https://graphviz.org) (DOT) graphs – a sibling of
[Mermaid Editor Web](https://github.com/radovargic/mermaid-editor-web).
You draw the graph with the mouse (nodes, links, labels, colors) and the DOT code and a live Graphviz preview are generated next to it.

Graphviz itself runs in the browser ([Viz.js](https://github.com/mdaines/viz-js), Graphviz compiled to WebAssembly, bundled in `web/vendor/`),
so the editor needs no server, no installed Graphviz and no internet access.

## Features

- directed (`digraph`) or undirected (`graph`) graphs; direction TB / LR / BT / RL
- layout engines dot, neato, fdp, circo, twopi, or **positions from the canvas** (neato with pinned `pos`, i.e. the preview matches the canvas)
- node shapes: box, rounded box, ellipse, circle, double circle, diamond, hexagon, parallelogram, cylinder, note, text only; 8 colors
- link types: arrow, line, dashed, dotted, bold, two-way; labels on nodes and links (`<br>` = line break)
- tabs, selection rectangle, ⌘C / ⌘X / ⌘V between tabs, undo/redo per tab
- **Open…** / drag & drop / ⌘V of any DOT code: it is parsed and laid out by Graphviz and becomes editable
  (clusters/subgraphs are flattened, unknown shapes become boxes)
- **Save** writes a `.gv` file: plain DOT plus a `// graphviz-editor-layout: …` comment with the canvas layout
- **Copy for Quarto** wraps the code in a ```` ```{dot} ```` block; a saved file can also be included with `//| file: diagram.gv`
- English / Slovak interface

## Development

```bash
python3 -m http.server 8792 --directory web     # then open http://127.0.0.1:8792/
./packaging/build_dmg.command                    # builds dist/GraphvizEditorWeb-<version>.dmg
```

## License

Editor code: MIT, see [LICENSE](LICENSE).
Bundled Viz.js: MIT; it contains Graphviz (EPL-1.0) and Expat (MIT), see [web/vendor/LICENSE-viz.txt](web/vendor/LICENSE-viz.txt).
