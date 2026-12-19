# BLR Trip Finder

A static website: pick a return-flight budget and a travel month, and see which international destinations from Bengaluru (BLR) fit. Data comes from the *International Travel Guide from Bengaluru (BLR)* PDF.

No build step and no dependencies. Files: `index.html`, `style.css`, `app.js`, `data.js`.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder.

## Deploy on GitHub Pages

1. Create a new GitHub repository and push these files to the `main` branch.
2. In the repository go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.

## Updating the data

Everything lives in `data.js`. Each destination has a fare range (`min`, `max`), the months it is best to visit (`best`), visa type (`free`, `evisa` or `sticker`) and the text shown on its card.
Budget bands are in the `BUDGETS` array.

A destination appears for a budget band when its fare range overlaps that band. It counts as "in season" when the chosen month is in its `best` list.

Selections are saved in the URL (`?budget=30-40&month=5`), so a result can be shared as a link.

## Map view

The "Map" toggle plots the matching destinations on a world map. `map-data.js` holds the land outline and each destination's position (Natural Earth 110m, public domain, Natural Earth projection). If you add a destination to `data.js`, add its name and `[x, y]` to `MAP.xy` in `map-data.js` so it appears on the map.

## Bundling the place photos (one time)

Tapping a dot on the map shows a "Top places" photo slider. By default the browser looks photos up on Wikipedia live, which some networks or previews block. To keep the photos in your own repo instead:

1. Open a terminal in this folder and run `node fetch-photos.mjs` (Node 18+) or `python3 fetch_photos.py` (Python 3.8+, no packages).
2. It saves a picture for every place into `photos/` and writes `photos-data.js`. Each tile links to the place's Wikipedia article.
3. Commit the `photos` folder and `photos-data.js`.

If a tile has the wrong picture, add `"Place name": "Exact Wikipedia article title"` to `photo-overrides.json` and run the script again (it only downloads what is missing). Photos come from Wikipedia and Wikimedia Commons under their own licences (the linked article pages list them), and, if you use the optional stock-photo modes (`PIXABAY_KEY=... python3 fetch_photos.py`, or `PEXELS_KEY=...`), from Pixabay or Pexels contributors, who are credited when you hover a tile.
