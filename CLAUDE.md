# CLAUDE.md: threestrandpartners.com

Static site for 3Strand Partners, served by GitHub Pages from `main` (custom domain in `CNAME`).

## Rules come from Teams

Brand rules, naming, voice, writing rules, and the change process are kept in the firm's Microsoft Teams, not in this repo. Before editing copy or design, read them through the Microsoft 365 connector. The `3strand-brand` and `3strand-website` skills say how.

1. Start with the map: Partners team → General → Files → `Assets/Notes/README.md` ("3Strand skills and assets"). It lists where every other file lives, so follow it rather than any path written here.
2. Read the brand rules, the style rules, the website copy guide, the website process page, and the Decisions log at the locations the map gives.

If they can't be reached, say so before changing any wording or styling.

## Structure

1. `src/pages/<slug>.html`: page content, body only. Title, description and nav key are comments at the top. **Edit pages here.**
2. `build.py`: wraps every page in the shared header, navigation and footer (including the footer's legal text) and writes `<slug>/index.html` (`src/pages/index.html` becomes `index.html` at the root).
3. `css/site.css`: shared styles. `img/`: images. `media/`: videos. `downloads/`: press kit, white paper, checklist.
4. Don't touch `CNAME`, `robots.txt` or `.nojekyll`.

## Workflow

The full steps, owners, and open items are on the website process page in Teams (see the map). The summary below is for quick reference; the Teams page wins if they differ.

1. Work on a branch, never directly on `main`.
2. After any edit to `src/pages/`, `build.py` or the CSS, run `python3 build.py` and commit the source and built files together. Never hand-edit a built `index.html`.
3. Preview the built site privately before anything is pushed.
4. Push or open a pull request only after an explicit yes from Bart or Pritpal.
5. Video files and poster images are produced by Pritpal: flag problems in them, don't edit them.
