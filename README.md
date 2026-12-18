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
