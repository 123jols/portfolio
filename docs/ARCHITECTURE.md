# How this site is put together

A static site with no build step. Serve the folder (`python -m http.server 4173`) or deploy it as is on Vercel.

| Page | What it is | Its files |
| --- | --- | --- |
| `index.html` | The desk, then Joelito OS inside the monitor | `assets/desk/*`, `assets/desk3d.js`. In `assets/os`: the shell (`os.js`, `wm.js`, `icons.js`, `dock.js`, `settings.js`, `os.css`, `dock.css`) and the apps (`apps.js`, `browser.js`, `afterglow.js`, `apps.css`) |
| `site.html` | The classic portfolio | `assets/site/site.css` and `site.js`, films in `assets/cinema/*` |

Shared by both: `assets/base.css` (tokens, fonts), `assets/data/*` (all content), `assets/work/*` (project images), `assets/wall/*`, `assets/icons/*`, `assets/wordmark.svg`.

Music has its own page: [Music in Joelito OS](MUSIC.md).

## Data

Classic scripts that set globals, so they work from any page without modules.

`assets/data/projects.js` sets `window.PORTFOLIO = { person, projects, experience, collections }`.

A project:

| Field | Meaning |
| --- | --- |
| `id` | Legacy anchor, for example `p-transitgo`. Never change one that is published. |
| `name`, `slug` | Slug is used in `?project=<slug>` |
| `description` | One sentence for cards |
| `longDescription` | Array of paragraphs, the overview |
| `category`, `projectType` | Category is what a visitor reads ("Fashion studio"). Project type is `personal`, `capstone`, `internship` or `school`. |
| `collections` | Any of `web`, `mobile`, `ai`, `creative`, `3d`, `team` |
| `year`, `status` | Status is `In development`, `Live`, `Prototype` or `Complete`, or `null` when it is not confirmed (nothing is shown) |
| `featured` | 1 to 5 for the Selected Work order, or `0` |
| `technologies` | Tool names exactly as spelled in `tools.js` |
| `alsoUses` | Other technologies worth naming that are not in `tools.js` |
| `coverImage`, `screenshots` | `{ src, small, alt, w, h, kind, caption }`. `kind` is `desktop`, `phone` or `art`. `small` is a narrow version (about 800px wide). |
| `tone` | `{ bg, ink, accent }` colours for this project's own presentation |
| `githubUrl`, `demoUrl`, `demoLabel` | `null` when there is none. Only public, verified addresses. |
| `updatedAt` | ISO date of the last verified change, or `null` when it is not known. Sort nulls last. |
| `focus` | One reviewed sentence for Currently Building. Only for projects that may appear there. |
| `role`, `problem`, `approach`, `features`, `challenges`, `progress` | Case study text. Leave out what is not known. |
| `visibility` | `public` or `private` (private: no repository link is shown) |

`assets/data/films.js` sets `window.JoelitoFilms = { all, published, featured, get(id), next(film) }`. Media lives in `assets/films/<id>/`. The fields are explained in [Adding a film](ADDING-FILMS.md). `assets/cinema/cinema.js` is the player and case study used by both pages, `film-section.js` draws the Films section of `site.html`, and `os-cinema.js` is the Cinema app. All three draw film cards and breakdowns with `Cinema.card` and `Cinema.breakdown`. A film that starts sends the event `joelito:pause-media`, which pauses Afterglow, and the other way round.

`assets/data/tools.js` sets `window.TOOLS = { categories: [{ id, name, tools: [{ name, icon, core, color }] }], usedIn(name) }`. `core: true` marks the 10 to 12 shown first. `usedIn` returns the projects that list the tool.

`assets/data/notes.js` holds the text of the Notes app. A note may have `links: [{ label, act }]`. `assets/wall/walls.js` lists the wallpapers; their licences are in `assets/wall/CREDITS.md`.

`assets/data/activity.js` sets `window.ACTIVITY`. `watch(paint)` calls `paint({ heading, label, items: [{ project, date, day, note }] })` immediately and again if GitHub has newer dates.

## Desk and OS

`#screen` is the live OS. While the visitor is at the desk it is pinned onto the monitor with a CSS `matrix3d`; after logging in, `body.full` makes it fill the browser.

- `assets/desk/desk.js` (classic script, always works): `window.__desk = { enter(), leave(), restart(), setQuality(level), setLamp(on), lamp, full }`. It shows the poster (a render of the 3D scene), pins `#screen` onto it, and swaps in the WebGL scene whenever that is ready. There is no time limit. It fires `desk:entered` and `desk:left` on `window`. `index.html?open` skips the desk.
- `assets/desk3d.js` (module): the WebGL scene, with `kit.js` (materials), `props.js` (objects) and `tower.js` (the PC) in `assets/desk`.
- `assets/os/os.js`: `window.__os = { scr, startBoot }`. Unlocks on `desk:entered`, locks on `desk:left`.
- `window.__joelitoOS = { act(action), theme(dark), section(id) }`: used by `site.html` when it runs in the OS browser window.

## How the desk, the shell and the apps talk to each other

- **Actions** are strings run by `JOS.act(action)`: `open:<app>`, `proj:<slug>`, `folder:<set>`, `film:<id>`, `films:<view>`, `case:<slug>`, `about:<profile|education|experience>`, `set:<pane>`, `snap:<zone>`, `split`, `max`, `min`, `arrange`, `site`, `desk`, `lock`, `theme`, `wall[:id]`. Anything with `data-act="…"` inside `#screen` runs one.
- **Objects on the desk** call `window.__desk.enter({ open: action })`. `desk:entered` then carries `detail.open`, and the shell runs that action once the desktop is unlocked. Without `open`, it is a normal log in.
- **The PC power button** calls `window.__os.power(on)`: `false` turns the monitor black, `true` replays the boot screen. The OS itself keeps its state, and windows stay open while the visitor is at the desk.
- **Keys at the desk**: Enter or Space logs in. Other keys only move the keys of the 3D keyboard.
- **An app** is `JOS.apps[id] = { name, w, h, init(body, win), show?(win, options), menu?, state?(win) }`. `menu` is a list of `{ label, act }` or `{ label, run(win), key? }` for the File menu while the app is in front. `state(win)` returns a small JSON value, and `show(win, thatValue)` must be able to restore it: this is how the session comes back. A window may set `win._back()` (returns true when it handled going back), `win._pause()` and `win._close()`.
- **Sound**: whoever starts playing sends `joelito:pause-media`, so music and film never overlap.

## Links that must keep working

- `site.html#home #work #building #more #films #about #experience #skills #contact` and every `#p-…` anchor.
- `site.html?project=<slug>` opens a case study, `site.html?film=<id>` a film. `site.html?from=os` shows the way back to the OS.
- `index.html?open` goes straight to the desktop. `index.html?open=<app>` also opens an app.

## Preferences (localStorage, always in try/catch)

`theme` (`dark` or `light`), `cinema.*` (progress, favorites, captions, volume), `osWall`, `osDock`, `osDockOrder`, `osWidgets`, `osIntensity`, `osView`, `osInfo`, `osVolume`, `osShuffle`, `osRepeat`, `osFavs`, `osNotes`, `osSession`, `osIcons`, `deskLamp`, `osAccent`, `osMotion`, `osSound`, `osQuality`, `joelito.activity`.
