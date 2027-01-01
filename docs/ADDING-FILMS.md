# Adding a film

The Films section in `site.html` and the Cinema app in Joelito OS both read `assets/data/films.js`, so a film is added once. You need FFmpeg installed.

1. Make the web files. Your original video is only read, never changed.

   ```bash
   scripts/prepare-film.sh my-film ~/Videos/my-film.mp4 3.5 10 "2 12 25 40"
   ```

   Portrait and landscape both work, and posters are shown in the film's own shape. The numbers are, in order: the second to use for the poster, the second where the hover preview starts, and the seconds to use as stills in the case study. This writes everything to `assets/films/my-film/` and prints the measurements.

2. Add an entry to the list in `assets/data/films.js`. Use the same id as the folder and copy the printed measurements.

   ```js
   {
     id: 'my-film', title: 'My Film', year: 2026, genre: 'Drama', kinds: ['short'],
     published: true, dateAdded: '2026-12-27',
     description: 'One or two sentences about the story.',
     duration: 42.5, resolution: '1920x1080', fps: 24, audio: true, stills: 4,
     credits: EDIT.credits, tools: EDIT.tools,
     productionProcess: { idea: '…', direction: '…', ai: '…', engineering: '…', post: '…' }
   }
   ```

   - `kinds`: `short`, `animation` or `experiment`. These fill the categories in the Cinema app. The Films section of the site groups by `genre`: a genre with two or more films gets its own filter.
   - Anything you leave out is not shown. Nothing appears until `published` is `true`.
   - `featured: true` puts a film at the top. Keep it on one film only.

3. Run `node scripts/check-data.mjs` to make sure nothing is missing.

4. Optional extras:
   - **Its project**: add `project: 'jyn'` (a slug from `projects.js`) to link the film to a case study.
   - **Captions**: save `captions.vtt` in the film's folder and add `captions: true`. The film's page then also shows a transcript.
   - **Step by step**: add `breakdown: [{ step, still, title, text, tools: ['Claude'], data: [['Label', 'fact']] }]` to take one film apart, tab by tab. `still` is the number of a still, or 0 for the thumbnail. See `sea-urchin` for a full example. The first film that has one is also shown on the site.
   - **Before and after**: add `comparison: { before: 'path/raw.mp4', after: 'path/final.mp4', aspect: '16/9' }`. Both play in sync.
   - **A vertical cut**: run the script again with `my-film/tall` and the vertical video, then add `tall: { resolution: '1080x1920' }`. Upright screens play that cut, so both cuts need the same length and timing.
   - **Hosted elsewhere**: add a full `videoUrl` to one film. To move all of them, upload `assets/films` to a file host and set `MEDIA_BASE` at the top of `assets/data/films.js`. The address must point to an MP4 file, not a YouTube page.

Four films are already listed and waiting for their videos: Liloan, The Last Door, Ang Huling Sakripisyo and Ang Huling Mensahe.
