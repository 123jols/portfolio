# Adding a project

Everything a visitor reads about a project comes from `assets/data/projects.js`. Add it there once and it shows up in the portfolio, the Projects app, search, the terminal and the tools index.

## 1. Add the images

Put them in `assets/work/<slug>/` as WebP, two sizes each:

| Kind | Main file | Small file |
| --- | --- | --- |
| Computer screen | `home.webp`, 1920×1200 | `home-s.webp`, 800 wide |
| Phone screen | `phone-home.webp`, 780×1688 | `phone-home-s.webp`, 440 wide |
| Artwork | `campaign.webp`, up to 1400 wide | `campaign-s.webp`, 800 wide |

Use real screens. Check for names, emails, network names and addresses before saving, and cover them with solid blocks or crop them out (blurring can sometimes be undone).

## 2. Add the entry

Copy a similar project in `projects.js` and change it. The fields are explained in [ARCHITECTURE.md](ARCHITECTURE.md). The parts that are easy to get wrong:

- `id` starts with `p-`. It is a public link (`site.html#p-forme`), so never change it later.
- `screenshots`: the first one becomes the cover. Use the short helpers:
  ```js
  screenshots: [
    desk('forme/home', 'What the picture shows, for someone who cannot see it', 'Short caption'),
    phone('forme/phone-home', 'FORME home page on a phone', 'Home on a phone'),
    shot('jyn/campaign-camp', 'art', 1400, 1750, 'Black shirt against snowy mountains', 'Lookbook image')
  ]
  ```
  `desk` means 1920×1200 and `phone` means 780×1688. For any other size use `shot` with the real width and height.
- `technologies` must match names in `assets/data/tools.js`. Put anything else in `alsoUses`.
- `featured` is `0` for the archive. Selected Work uses `1` to `5`. Its layout is designed for the current five, so replacing one means looking at the page afterwards.
- `visibility: 'private'` for a project without a public repository, with `githubUrl: null`.
- `updatedAt` is the last real update, or `null` when you do not know it.

Leave out `problem`, `approach`, `challenges` and `progress` when there is nothing true to say. The page skips them.

## 3. Show it in Currently Building (optional)

Add `focus`, one sentence about what you are working on. The project appears while its `updatedAt` is in the current month. For public repositories the date moves by itself when you push. Remove `focus` to take it out.

New repositories never appear on their own, and commit messages are never shown.

## 4. Check it

```
node scripts/check-data.mjs
```

It finds missing files, wrong sizes, unknown tool names and duplicate links. Then open the site locally and look at the new project.

## Adding a tool

Add it to a category in `assets/data/tools.js` with a one-colour SVG in `assets/icons/`, and write the source in `assets/icons/CREDITS.md`. `core: true` shows it before "View all tools".

## Adding a résumé

Save it in `assets/` and set `person.resumeUrl` in `projects.js`.
