# Joelito Laurente · Portfolio

Personal portfolio of Joelito Laurente, IT student at ACLC College of Mandaue, learning by building.

A static site: open `index.html`, or deploy the folder as-is on Vercel (no build step, framework preset "Other").

## Add a film

The Film section in `site.html` and the Cinema app in Joelito OS both read `data/films.js`, so a film is added once. You need FFmpeg installed.

1. Make the web files. Your original video is only read, never changed.

   ```bash
   tools/prepare-film.sh my-film ~/Videos/my-film.mp4 3.5 10 "2 12 25 40"
   ```

   The numbers are, in order: the second to use for the poster, the second where the hover preview starts, and the seconds to use as stills in the case study. This writes everything to `assets/films/my-film/` and prints the measurements.

2. Add an entry to the list in `data/films.js`. Use the same id as the folder and copy the printed measurements.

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

   - `kinds`: `short`, `animation` or `experiment`. These fill the Cinema folders.
   - Anything you leave out is not shown. Nothing appears until `published` is `true`.
   - `featured: true` puts a film at the top. Keep it on one film only.

3. Optional extras:
   - **Captions**: save `captions.vtt` in the film's folder and add `captions: true`.
   - **Before and after**: add `comparison: { before: 'path/raw.mp4', after: 'path/final.mp4', aspect: '16/9' }`. Both play in sync.
   - **Hosted elsewhere**: add a full `videoUrl` to one film. To move all of them, upload `assets/films` to a file host and set `MEDIA_BASE` at the top of `data/films.js`. The address must point to an MP4 file, not a YouTube page.

Four films are already listed and waiting for their videos: Liloan, The Last Door, Ang Huling Sakripisyo and Ang Huling Mensahe.
