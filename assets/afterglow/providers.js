// AG.providers: where a song may be played from. Finding a song and being allowed to play it are separate things.
(() => {
  'use strict';
  const AG = window.AG = window.AG || {}, heard = new Set();
  const answer = track => ({ playable: !!track, provider: track ? track.store === 'open' ? 'open' : 'library' : null, track: track || null, reason: track ? null : 'no_source' });
  const local = song => { const r = AG.open?.resolve(song, AG.library?.tracks || []); return r?.playable ? r.track : null; };
  AG.providers = {
    list: () => [], local, resolve: async song => answer(local(song)), check: async songs => songs.map(s => answer(local(s))), connect: async () => false, disconnect: async () => {},
    on(name, fn) { if (name === 'change') heard.add(fn); return () => heard.delete(fn); }
  };
})();
