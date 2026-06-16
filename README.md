# Layout Generator

Rule-based A4 layout generator for quickly exploring editorial, poster, minimal, catalog, and experimental compositions.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Zustand

## v1.0 Features

- A4 portrait canvas with a 12-column grid.
- Content fields for headline, subheadline, body text, caption, image, and logo.
- Style Mode: Editorial, Poster, Minimal, Catalog, Experimental.
- Randomize layout generation.
- Lock Position for individual elements.
- History of generated variants.
- Undo and Redo.
- Show and hide grid overlay.
- PNG export of the A4 page.
- Development-only Stress Test for layout stability checks.

## Run Locally

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000
```

## Production Build

```bash
npm run typecheck
npm run build
npm run start
```

## How To Use

1. Add the required content: headline, body text, and image.
2. Optionally add subheadline, caption, and logo.
3. Choose a Style Mode.
4. Click Randomize to generate a composition.
5. Select elements on the canvas to inspect their placement.
6. Use Lock Position to preserve an element while generating new variants.
7. Use History, Undo, and Redo to compare generated variants.
8. Toggle the grid when checking alignment.

## Export PNG

Click Export PNG after required content is present.

The exported file is:

```text
layout-generator-a4.png
```

The export includes only the A4 page content. The application UI and grid overlay are excluded.

## Known Limitations

- Layout quality is experimental.
- Styles are rule-based, not art-directed yet.
- No manual drag/drop.
- No resize controls.
- No custom page sizes yet.
- No PDF export yet.
- No JPG export yet.
- No saved projects yet.
- Design history/style grammar planned for v2.

## Roadmap

### V1.1

- Color controls.
- Custom page size.
- Better typography controls.

### V2

- Design Rulebook.
- Style grammar based on graphic design movements.
- Better scoring.
- Curated archetype library.
- AI-assisted layout critique.

### V3

- Saved projects.
- Template library.
- PDF export.
- Figma export.
