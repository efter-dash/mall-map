# Skyline Mall — Interactive 3D Map

A fun, Minecraft-inspired 3D wayfinder for the first floor of the mall, traced from
the architectural blueprint. Visitors tap where they are standing (or pick a gate),
then tap the shop they want — the map draws the walking route, shows distance and
time, and a little explorer walks the way there.

## Two modes

| Link | Who it's for | What it does |
|---|---|---|
| `index.html` | **Visitors** | Use the map. No editing possible. |
| `index.html?edit=1` | **You** | Everything above **plus** the ✏️ editor: rename shops, upload logos, export. |

Keep the `?edit=1` link to yourself — share only the plain link.

## Using the map (visitors)

1. **Locate yourself** — tap your spot on any walkway, tap the shop you're standing
   in front of, or pick the gate you came in through.
2. **Pick a destination** — tap any building, or use the search box.
3. Follow the red arrows (and the little walker). Tap a walkway again at any time to
   move your pin; **New shop** picks a different destination.

Drag to spin the map, pinch or scroll to zoom, use 🧭 to reset the view.

## Editing names & logos (you)

Open the map with `?edit=1`, tap ✏️, then tap any shop:

- **Rename** it — type the real shop name.
- **Upload logo** — pick any image; it's automatically shrunk to a small square and
  shown on the shop's name tag and as a big decal on its roof. **Remove** clears it.
- Tap the mall title to rename the mall itself.

Your edits save automatically in your browser while you work.

## Publishing your edits to everyone

Visitors only see what's in **`customizations.js`**. To publish:

1. In the editor, click **⬇ Export** — it downloads `customizations.js`.
2. Replace the `customizations.js` in this folder/repo with the downloaded one.
3. Commit & push (if hosted on GitHub Pages). Done — everyone now sees your names
   and logos.

**Import** loads an exported file back into the editor (e.g. to continue editing on
another computer). **Reset names** clears your local edits.

## Run it locally

No install, no internet needed. Either double-click `index.html`, or run:

```
python3 serve.py
```

then open http://localhost:8642 (or `http://<your-computer-ip>:8642` from a phone
on the same Wi-Fi).

## Host it for free (GitHub Pages)

1. Create a repository on GitHub and push this folder to it.
2. Repo **Settings → Pages → Deploy from a branch → main / (root) → Save**.
3. Your public link is `https://<username>.github.io/<repo>/` — share that.
   Your private editor is the same link + `?edit=1`.

## Files

| File | What it is |
|---|---|
| `index.html` | The app shell and interface styling |
| `mapdata.js` | The floor layout — corridors, courts, gates, and every shop (edit here to move/add shops) |
| `customizations.js` | **Published** shop names & logos (replace via Export) |
| `app.js` | 3D engine, pathfinding, and interactions |
| `vendor/` | Three.js library (bundled locally, works offline) |
| `serve.py` | Optional one-line local web server |

Note: the original blueprint image (`HQ Blueprint.png`) is deliberately **not**
committed to the repo (see `.gitignore`) so the architectural drawing stays private.
