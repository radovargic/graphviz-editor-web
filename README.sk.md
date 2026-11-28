# Graphviz Editor Web

*[English version](README.md)*

Jednoduchý offline vizuálny editor grafov [Graphviz](https://graphviz.org) (jazyk DOT) – súrodenec
[Mermaid Editor Web](https://github.com/radovargic/mermaid-editor-web).
Graf sa kreslí myšou (uzly, spojenia, popisy, farby) a vedľa sa priebežne generuje DOT kód a náhľad z Graphvizu.
Výsledný súbor `.gv` sa dá priamo použiť v Quarte, Markdowne alebo s nástrojmi Graphvizu z príkazového riadka.

Samotný Graphviz beží v prehliadači ([Viz.js](https://github.com/mdaines/viz-js), Graphviz skompilovaný do WebAssembly, pribalený vo `web/vendor/`),
takže editor nepotrebuje server, nainštalovaný Graphviz ani internet a grafy sa nikam neodosielajú.
Rozhranie je predvolene po anglicky; slovenčinu si zvolíš vpravo hore (voľba sa zapamätá).

## Použitie

### A. Priamo v prehliadači (odporúčané)

Otvor **https://radovargic.github.io/graphviz-editor-web/** (najlepšie v Chrome alebo Edge).

Inštalácia ako aplikácia do Docku a Spotlightu:

- **Chrome / Edge:** ikona inštalácie v adresnom riadku, alebo *⋮ → Prenášať, uložiť a zdieľať → Inštalovať stránku ako aplikáciu*.
- **Safari:** *Súbor → Pridať do Docku*.

Takto nainštalovaná aplikácia funguje aj offline.

### B. Aplikácia pre macOS (DMG)

1. Stiahni `GraphvizEditorWeb-<verzia>.dmg` z [Releases](../../releases/latest).
2. Otvor DMG a pretiahni **Graphviz Editor Web** do priečinka **Applications**.
3. Pri prvom spustení macOS upozorní, že aplikáciu nevie overiť (nie je podpísaná certifikátom Apple Developer):
    1. klikni na *Hotovo*,
    2. otvor *Systémové nastavenia → Súkromie a bezpečnosť*,
    3. dole pri hlásení o zablokovanej aplikácii klikni na *Napriek tomu otvoriť*.

   Stačí to urobiť raz.
   Alternatívne v Termináli: `xattr -dr com.apple.quarantine "/Applications/Graphviz Editor Web.app"`.

Aplikácia otvorí editor v samostatnom okne Google Chrome alebo Microsoft Edge, inak v predvolenom prehliadači.

## Nastavenia grafu

- **Graf:** orientovaný (`digraph`, `->`) alebo neorientovaný (`graph`, `--`).
- **Rozloženie:** algoritmy Graphvizu `dot` (hierarchia), `neato` a `fdp` (pružinové), `circo` (kruhové), `twopi` (radiálne),
  alebo **pozície z plátna** – `neato` s pevnými pozíciami uzlov, takže výsledok vyzerá ako na plátne.
- **Smer** (TB / LR / BT / RL) platí pre rozloženie `dot`.
- Tvary uzlov: obdĺžnik, zaoblený obdĺžnik, elipsa, kruh, dvojitý kruh, kosoštvorec, šesťuholník, rovnobežník, valec, poznámka, len text; 8 farieb.
- Typy spojení: šípka, čiara (bez šípky), čiarkovaná, bodkovaná, hrubá, obojsmerná; popisy uzlov aj spojení (`<br>` = nový riadok).

## Záložky, označovanie a kopírovanie

- Naraz môže byť otvorených viac grafov, každý vo vlastnej záložke (**+** alebo **New** otvorí novú).
  Každá záložka má vlastnú históriu Späť/Znova a vlastný súbor; bodka pri názve znamená neuložené zmeny.
- **Ťahanie po prázdnej ploche** nakreslí výberový obdĺžnik; **⌘/Ctrl + klik** pridá alebo odoberie prvok; **⌘A** označí všetko.
  Označené uzly sa presúvajú spolu; tvar, farba, typ spojenia aj **Delete** platia pre celý výber.
- **⌘C / ⌘X / ⌘V** kopíruje, vystrihne a vloží označené uzly aj so spojeniami, aj medzi záložkami a oknami editora.
  Do schránky ide bežný DOT kód a komentár s presnými údajmi pre editor.

## Ukladanie a otváranie

- **Uložiť** (⌘S) zapíše súbor `.gv`: na začiatku čistý DOT, na konci komentár `// graphviz-editor-layout: …` s rozložením plátna (Graphviz ho ignoruje).
    - Chrome / Edge: otvorí sa okno *Uložiť ako*, ďalšie *Uložiť* prepisuje ten istý súbor.
    - Safari / Firefox: súbor sa stiahne do priečinka *Stiahnuté*.
- **Otvoriť…** (⌘O), pretiahnutie súborov do okna, **Vložiť kód** alebo ⌘V na ploche otvorí **ľubovoľný DOT kód** v novej záložke:
  Graphviz ho načíta a rozloží a výsledok sa dá ďalej upravovať.
  Zhluky (`cluster`) sa zlúčia, neznáme tvary sa zmenia na obdĺžnik, HTML popisy na obyčajný text.
- **Kopírovať pre Quarto** obalí kód do bloku ```` ```{dot} ````; uložený súbor sa dá vložiť aj do bunky `{dot}` cez `//| file: diagram.gv`.
- **Stiahnuť SVG** uloží vykreslený náhľad ako obrázok.
- Prehliadač si pamätá všetky otvorené záložky aj po zatvorení.

## Vývoj

Postup pre vývoj a vydávanie nových verzií je v [anglickom README](README.md#development).

## Licencia

Kód editora: MIT, pozri [LICENSE](LICENSE).
Pribalená knižnica Viz.js: MIT; obsahuje Graphviz (EPL-1.0) a Expat (MIT), pozri [web/vendor/LICENSE-viz.txt](web/vendor/LICENSE-viz.txt).
