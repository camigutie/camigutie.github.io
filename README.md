# Camila Gutierrez

My personal website: **[camigutie.github.io](https://camigutie.github.io)**

I work in healthcare strategy and AI, and I care about getting new medicines to patients sooner. The site covers what I've done, what drives me, how I pay it forward, and how to reach me.

## Two ways to explore

Use the switch at the top right of the page.

- **Text:** one page to scroll. Hover over a section name (or tap the round lens on a phone) and the lens zooms in on a different part of a molecule.
- **Interactive:** a 3D protein bound to DNA. Click a part to open a section.

| Part of the molecule | Section |
|---|---|
| Protein subunit (apricot) | What I've done |
| Protein subunit (salmon) | Paying it forward |
| DNA (lavender) | What drives me |
| Small molecule (gold) | Let's connect |

To open the 3D view directly, go to [camigutie.github.io/#interactive](https://camigutie.github.io/#interactive).

## How it's built

The site is plain HTML, CSS and JavaScript, with [Three.js](https://threejs.org) for the 3D view. There is no framework and no build step.

- The 3D files load only when someone opens the Interactive view, so the text page stays light.
- All the words live in `index.html`. The 3D view reads them from there, so each edit happens once.
- The molecule is an illustration drawn in code. It is not a real protein structure.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page, its styles and all of its text |
| `interactive/` | The 3D view |
| `interactive/vendor/` | Three.js and its license |
| `lens/` | Pictures of the molecule for the round lens |
| `tools/render-lens.js` | Redraws the lens pictures after a change to the molecule |

## Run it on your computer

```bash
git clone https://github.com/camigutie/camigutie.github.io.git
cd camigutie.github.io
python3 -m http.server 8000
```

Then open <http://localhost:8000>. The 3D view needs a local server like this one, so opening `index.html` by double-clicking shows only the text page.

## Credits

Three.js is used under the [MIT License](interactive/vendor/three-LICENSE.txt). Fonts are Newsreader and Instrument Sans, from Google Fonts.

## Contact

[LinkedIn](https://linkedin.com/in/camila-ag) or [camila.gutie15@gmail.com](mailto:camila.gutie15@gmail.com)
