# Music in Joelito OS

One system plays sound: `JOS.music` (`assets/os/music.js`). It wraps the engine shared with the Afterglow app. Windows, widgets, menus and the Terminal only call it. Never create another `Audio`, and never let a `<video>` for music make sound.

## Files

| File | Holds | Loaded |
| --- | --- | --- |
| `assets/data/music.js` | public songs, playlists, project soundtracks | always |
| `assets/afterglow/player.js`, `lyrics.js` | shared engine and lyrics reader. Edit them in the Afterglow repository, then `node scripts/sync-afterglow.mjs` | always |
| `assets/afterglow/match.js`, `tags.js`, `library.js` | reading and keeping a visitor's own files | when someone adds music |
| `assets/os/music.js` | `JOS.music`, settings, lazy loading | always |
| `assets/os/now.js`, `now.css` | entrance panel, desktop widget, Now Playing in the menu bar, phone mini player, the Afterglow dock icon | always |
| `assets/os/afterglow.js`, `afterglow.css`, `discover.js` | the Afterglow window | always, `discover.js` on first search |
| `assets/afterglow/discover.js`, `api/_proxy.cjs` | lyrics for songs found online. Copies from the Afterglow repository | when the Lyrics tab of a found song opens |
| `assets/afterglow/search.js` | `AG.find`: works out whether a song, artist or album was meant, ranks the answers, suggests names. Shared with the Afterglow app | with the Afterglow window |
| `assets/afterglow/quick.js` | music search: kept answers, spacing, retries, original recordings first | with the Afterglow window |
| `assets/afterglow/open-catalog.js`, `open/` | full songs shared under Creative Commons licences, and their covers. The sound comes from archive.org | with the Afterglow window |
| `assets/afterglow/video.js` | the official YouTube player and what is known about each video | when a found song opens |
| `assets/os/lyrics.js`, `lyrics.css` | lyrics on the wallpaper | first song with lyrics switched on |
| `assets/os/living.js`, `living.css` | living desktop, visual modes, video wallpaper | first song with effects on |

## Tracks

`{ id, title, artist, album, year, duration, len, cover, tint, colors, focus, peaks, video, canvas, lines, instrumental, effect, store }`

- `cover` is a ready address or null. Never use `art`, `audio` or `video` as an address.
- `video`, `canvas`: truthy when the song has one. `store` is `demo` for the public collection, `open` for Creative Commons songs and `browser` for the visitor's own files. Open songs also have `licence`, `source`, `genre` and `moods`; always show the licence.
- `lines`: `[{ time, text, end?, words?: [{ time, text }] }]` or null. `AG.lyrics.find(lines, time)` gives `{ line, word, part }`.
- Songs with `instrumental` or without lines show a visualizer. Nothing is ever invented.

## JOS.music

State: `on` (started and not stopped), `playing`, `waiting`, `track`, `tracks`, `queue`, `time`, `songTime` (use this one for lyrics), `duration`, `volume`, `shuffle`, `repeat` (`off` `all` `one`), `likes`, `recent`, `playlists`, `featured`.
Do: `start(track, list?)`, `pick(index, start?)`, `play()`, `pause()`, `toggle()`, `next()`, `prev()`, `seek(s)`, `stop()`, `mute()`, `add(t)`, `playNext(t)`, `move(a, b)`, `removeAt(i)`, `clear()`, `playList(listOrPlaylist, track?)`, `like(t?)`, `liked(t)`, `soundtrack(slug)`, `import(files)`, `remove(t)`, `nudge(t?)`, `setNudge(s, t?)`, `lines(t?)`, `byId(id)`, `forget()`, `openMusic()` (loads the open songs into `open`), `own(t)` (the visitor's own file).
Looks: `levels()` gives `{ bass, mid, treble, energy, hit }`. `wave(peaks)` gives a CSS mask. `clock(s)` gives `1:04`. `screen(host)` puts the synced silent video in `host` and returns a function that gives it back; the last caller has it.
Lyrics anywhere: `await JOS.need('lyrics'); const off = JOS.lyrics.render(el, { mode: 'full' })`. `two` is a two-line version. Add `data-keep-clear` to a desktop element that wallpaper lyrics must avoid.
Settings: `get(key)`, `set(key, value)` or `set({ … })`, `defaults`, `resetSettings()`. `lively` says whether wallpaper effects may run. `calm` says motion must stay minimal.

Events, through `JOS.on(name, fn)`: `music` (song, play state, queue, volume, likes), `musictime` (about 4 a second), `musicset` (a setting), `musiclist` (songs, likes or history), `musicscreen` (the video changed). `JOS.on` exists from `DOMContentLoaded`. Files loaded later can use it at once.

## Settings

| Key | Values |
| --- | --- |
| `effects` | master switch for every visual effect |
| `lyrics`, `style` | on or off; `floating` `cinematic` `immersive` `letter` `mini` |
| `size` .7 to 1.5, `align` `left` `center` `right`, `font` `auto` `sans` `serif`, `opacity` .3 to 1, `motion` `full` `soft` `none`, `color` `auto` `white` `cream` or a hex, `shade` 0 to 1, `place` `auto` `top` `middle` `bottom` | how the lyrics look |
| `living`, `scene`, `amount` 0 to 1, `grain` | `scene`: null (my wallpaper, gently lit) `original` `silk` `midnight` `golden` `cherry` `dream` `aura` `cinema` |
| `fit` `cover` `contain`, `dim` 0 to .8, `blur` 0 to 24, `edges`, `quality` `auto` `low` `high` | video wallpaper |
| `widget` | `compact` `expanded` `lyrics` `artwork` `hidden` |
| `island`, `dockArt`, `resume`, `intro` | Now Playing, artwork on the dock icon, resume after a film, entrance panel answered |

## One controller at a time

1. The widget is the controller while the desktop is visible.
2. When a window covers the widget, or it is hidden, Now Playing in the menu bar takes over.
3. While the Afterglow window is in front, neither shows controls.
4. On phones there is one mini player above the home bar.

## Layers

Wallpaper (`#wall`), living light, video, shade, lyrics, desktop icons and widgets, windows, dock, menu bar. Everything musical below the icons has `pointer-events: none` and `aria-hidden`, except controls.

## Look

- Read the material notes at the top of `assets/os/os.css` and use those tokens. Dark smoked glass over dark wallpapers comes from `.smoke`.
- The song's colour (`track.tint`) is an accent: progress, a playing bar, a soft reflection. Text stays `--ink`. Check contrast on both themes.
- Type: the site's sans (`--sans`). Lyrics may use a system serif stack (`'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif`). No new font files.
- Motion: `--glide` and `--spring`, 120 to 360 ms for controls, slow (4 s and up) for light. Nothing flashes, shakes, bounces on repeat or pulses with the beat. `JOS.calm()` means fades only.
- No purple gradients, sparkles, particles, neon, stacked glass cards, or text that explains the interface. Labels are short and plain.

## Performance

Nothing is downloaded before the visitor presses play. One `requestAnimationFrame` loop per module, stopped when the page is hidden, the music is paused and settled, or the layer is covered. Animate `transform` and `opacity` only. Remove elements and listeners when a feature is switched off.

## Found songs

`JOS.discover.results()` draws what `AG.find.explore()` returns: top result, songs, artists, popular songs, albums and, when asked, videos. The ranking and its weights are in `assets/afterglow/search.js`; edit it in the Afterglow repository. The only listening figure is the song's place in Apple Music's daily list of a country, from `/api/discover/charts`. Never show a listener or play count that no source gave. `singer(el, name)` draws an artist. Favorites without a recording here are kept in `localStorage` under `joelito:found`.

Search uses Apple's public catalog from the browser through `AG.quick`. These are facts, not music. A found song can be heard in three ways: the visitor's own file, the public or open collection, or the artist's official video.

- **Video**: `/api/discover/video` asks n8n, which asks the YouTube Data API. `AG.video.best()` only takes an original from the artist's own channel that YouTube reports as embeddable in the Philippines and without an age limit. That is a promise to try, not proof that it plays; "verified" needs one uninterrupted listen to the end.
- **The player** is YouTube's own and stays that way: visible, at least 200 by 200, its controls and links untouched, nothing over it. It starts after a press and pauses when it is hidden or covered. Never take its sound or picture.
- **Lyrics**: `/api/discover/lyrics`. Words are shown only when the answer is `available`.

In Vercel, set `N8N_WEBHOOK_BASE` and `N8N_WEBHOOK_KEY`, and `AFTERGLOW_ALLOWED_ORIGINS=https://123jols.github.io` if the public Afterglow may use it too. Without them, or when the 100 YouTube searches of a day are used up, the page says that the recording can't be played and offers full songs instead. The keys must never be in this repository.

## Publishing

`assets/data/music.js` is public and everything it names can be downloaded. Afterglow's Admin writes it for songs marked "Show in Joelito OS" after the owner confirms the right to share them. The private library, the public collection and a visitor's own files never mix.
