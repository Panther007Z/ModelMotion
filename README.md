# ModelMotion

ModelMotion is an interactive 3D vehicle exploration platform. The current featured project is a 1:8 scale educational reconstruction of the 1988 McLaren MP4/4, with a browser-based 3D viewer and downloadable construction resources.

## Run locally

Serve the repository root over HTTP rather than opening the HTML files directly. For example:

- Windows: run `Start_local_website.bat`
- Any platform: run `python -m http.server 8000` from the repository root, then open `http://localhost:8000`

The 3D viewer requires WebGL 2 and a modern browser. The full vehicle GLB is a large asset, so the first load can take a little time.

## Main pages

- `index.html` — Explore / platform landing page
- `library.html` — model catalogue, favourites and recently viewed models
- `mclaren-mp4-4.html` — McLaren MP4/4 profile and construction overview
- `viewer.html` — interactive engineering viewer
- `resources.html` — construction downloads, dimensions and attribution

GitHub Pages is configured to publish the repository root from the `main` branch.

## Front-end structure

Page styles are kept in dedicated CSS files (`site-home.css`, `site-library.css`, `site-viewer.css`, `site-account.css`, `site-admin.css`, `site-resources.css`, and `mp44-profile.css`). Larger page-specific behavior lives in matching JavaScript files, while `site-ui.js` provides shared responsive navigation and accessibility enhancements. Script order and original behavior are preserved when splitting inline code into files.

## Model attribution

Original 3D model: [“1988 Mclaren MP4/4”](https://skfb.ly/pP69Q) by Dave Love on Sketchfab, licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

Modified for this project: scaled to 1:8, separated into selectable mesh groups, windscreen transparency adjusted, construction framework added, and dimensions and printable templates derived. This is an unofficial educational reconstruction; no endorsement is implied. Third-party trademarks are not covered by the model licence. See [LICENSE-MODEL.txt](LICENSE-MODEL.txt).
