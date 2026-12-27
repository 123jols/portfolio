# Joelito Laurente · Portfolio

The portfolio of Joelito Laurente, an IT student at ACLC College of Mandaue in Cebu, Philippines. It has two ways in:

- `index.html`: a 3D desk. Log in on the monitor and you are in Joelito OS, a small desktop with my projects, a terminal and a music player.
- `site.html`: the classic portfolio, for reading.

Live at https://portfolio-iota-sand-jgrv3gwq99.vercel.app

## Run it

There is nothing to install or build. Serve the folder and open http://localhost:4173:

```
python -m http.server 4173
```

`npx serve -l 4173` works too. Opening the files directly will not work, because browsers block 3D modules on `file://`.

`http://localhost:4173/index.html?open` skips the desk and goes straight to the desktop.

## Change things

| What | Where |
| --- | --- |
| Projects, bio, experience | `assets/data/projects.js`, see [Adding a project](docs/ADDING-PROJECTS.md) |
| Films | `assets/data/films.js`, see [Adding a film](docs/ADDING-FILMS.md) |
| Tools | `assets/data/tools.js` |
| Colours, fonts and timing | `assets/base.css` |
| Classic portfolio | `site.html`, `assets/site/` |
| Joelito OS | `index.html`, `assets/os/` |
| The 3D desk | `assets/desk3d.js`, `assets/desk/` |

[How the site is put together](docs/ARCHITECTURE.md) explains how the parts talk to each other.

After changing data, films or project images, run `node scripts/check-data.mjs`.

## Deploy

On Vercel, import the repository with the framework preset "Other" and no build command. Any static host works.

## Credits

Fonts, icons, wallpapers and three.js keep their own licences. See the licence and credit files beside them in `assets/`. Project screenshots show projects I built, alone or with a team.
