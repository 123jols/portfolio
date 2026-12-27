// Joelito OS icons. App icons share a 64px grid, one light from above, flat matte shapes.
(() => {
  const tile = (bg, art) => `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="${bg}"/>${art}<rect x=".5" y=".5" width="63" height="63" rx="14.5" fill="none" stroke="#fff" stroke-opacity=".16"/></svg>`;
  const line = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const folder = tab => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 17a5 5 0 0 1 5-5h13.5a5 5 0 0 1 3.7 1.6L31.5 17H53a5 5 0 0 1 5 5v26H6z" fill="#B9AE9C"/><rect x="12" y="8" width="40" height="32" rx="2" fill="#FBF9F5"/>${tab}<path d="M4.2 28.600A4 4 0 0 1 8.2 24h47.600a4 4 0 0 1 4 4.600l-2.7 20A5 5 0 0 1 52.1 53H11.900a5 5 0 0 1-5-4.400z" fill="#DDD3C2"/><path d="M8.2 24.500h47.600a3.5 3.5 0 0 1 3.5 3.7" fill="none" stroke="#fff" stroke-opacity=".6"/></svg>`;
  window.OSICONS = {
    app: {
      // a framed print: red sun over a hill
      portfolio: tile('#EFE8DC', '<rect x="13" y="11" width="38" height="42" rx="2" fill="#1B1B1E"/><rect x="16" y="14" width="32" height="36" fill="#FBF9F5"/><rect x="20" y="18" width="24" height="25" fill="#E7D9C5"/><circle cx="33.5" cy="28.5" r="6" fill="#C8102E"/><path d="M20 38l7-5 6 4 5-3 6 5v4H20z" fill="#29292D"/>'),
      projects: tile('#C8102E', '<path d="M12 21a3.5 3.5 0 0 1 3.5-3.500h9l4 4h20A3.5 3.5 0 0 1 52 25v21H12z" fill="#7E0A1D"/><rect x="17" y="20" width="30" height="18" rx="1.5" fill="#fff"/><path d="M21 25h14M21 29h20" stroke="#C9C2B6" stroke-width="2"/><path d="M12 31.500h40V45a3.5 3.5 0 0 1-3.5 3.500h-33A3.5 3.5 0 0 1 12 45z" fill="#F4EDE1"/>'),
      // the graduation portrait: gown, white collar, crimson hood
      about: tile('#D6C7B2', '<path d="M10 64c0-14 9-21 22-21s22 7 22 21z" fill="#1B1B1E"/><path d="M22 45l10 15 10-15-4-3H26z" fill="#C8102E"/><path d="M26.5 42h11L32 51z" fill="#FBF9F5"/><path d="M28 35h8v7.500l-4 4-4-4z" fill="#B27F5C"/><path d="M22.5 25a9.5 10.5 0 0 1 19 0v3a9.5 11 0 0 1-19 0z" fill="#C8936D"/><path d="M20.5 27c-2-12 4-17 11.5-17s13.5 5 11.5 17l-2.5-1c0-4-1.5-6-4-6.5-4 2-9 2-13 .5-1.5 1.5-1.5 3.5-1.5 6z" fill="#1B1B1E"/>'),
      terminal: tile('#1B1B1E', '<path d="M8 17.500h48" stroke="#3A3A3F" stroke-width="1.5"/><circle cx="13" cy="12.5" r="1.6" fill="#5A5A60"/><circle cx="18.5" cy="12.5" r="1.6" fill="#5A5A60"/><path d="M15 27l8 7-8 7" fill="none" stroke="#F4EDE1" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="28" y="38.5" width="13" height="4" rx="1" fill="#F0475F"/>'),
      mail: tile('#46606F', '<rect x="10" y="18" width="44" height="30" rx="3" fill="#F7F2E8"/><path d="M11 46.5 27 32M53 46.5 37 32" stroke="#D6CCBA" stroke-width="1.8"/><path d="M10.5 20 29 35.500a4.7 4.7 0 0 0 6 0L53.5 20a3 3 0 0 0-2.5-2H13a3 3 0 0 0-2.5 2z" fill="#E6DCCA"/><circle cx="32" cy="35.5" r="4.5" fill="#C8102E"/>'),
      // a cinema seen from the back row
      cinema: tile('#1B1412', '<path d="M14 15h36v22H14z" fill="#F4EDE1"/><path d="M29 21.500v9l8-4.500z" fill="#C8102E"/><path d="M14 37h36l5 6H9z" fill="#F4EDE1" opacity=".13"/><path d="M7 64V53a5 5 0 0 1 10 0v11zM20 64V51a5.500 5.500 0 0 1 11 0v13zM33 64V51a5.500 5.500 0 0 1 11 0v13zM47 64V53a5 5 0 0 1 10 0v11z" fill="#C8102E"/>'),
      // a record going down like the sun
      afterglow: tile('#33111C', '<path d="M13 40a19 19 0 0 1 38 0z" fill="#EF8A57"/><path d="M19 40a13 13 0 0 1 26 0" fill="none" stroke="#C95F3C" stroke-width="1.4"/><path d="M24 40a8 8 0 0 1 16 0z" fill="#F7D9B5"/><circle cx="32" cy="38.5" r="1.8" fill="#33111C"/><path d="M13 44.500h38M18 49h28M24 53.500h16" stroke="#EF8A57" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>'),
      github: tile('#29292D', '<path transform="translate(11 10.5) scale(1.75)" fill="#F4EDE1" d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/>'),
      settings: tile('#A29E96', '<path d="M14 22h36M14 32h36M14 42h36" stroke="#4A4844" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="22" r="5.5" fill="#FBF9F5"/><circle cx="23" cy="32" r="5.5" fill="#C8102E"/><circle cx="35" cy="42" r="5.5" fill="#FBF9F5"/>'),
      help: tile('#7C8471', '<path d="M12 18c8-3 15-2 20 2 5-4 12-5 20-2v29c-8-3-15-2-20 2-5-4-12-5-20-2z" fill="#FBF9F5"/><path d="M32 20v29" stroke="#CFC8BA" stroke-width="1.5"/><path d="M17 25c4-1 7-.8 10 .5M17 31c4-1 7-.8 10 .5M37 25.500c3-1.3 6-1.5 10-.5" stroke="#8A867D" stroke-width="1.8" fill="none"/><path d="M43 31v9l-3-2.5-3 2.500v-8z" fill="#C8102E"/>')
    },
    folder: {
      work: folder('<rect x="16" y="12" width="15" height="20" fill="#C8102E"/><rect x="34" y="12" width="14" height="20" fill="#29292D"/>'),
      about: folder('<path d="M23 36c0-8 4-13 9-13s9 5 9 13z" fill="#29292D"/><circle cx="32" cy="17" r="5" fill="#29292D"/>'),
      films: folder('<rect x="16" y="11" width="32" height="21" fill="#1B1412"/><path d="M29 16.500v9l7-4.500z" fill="#F0475F"/>'),
      lab: folder('<path d="M28.5 11.5h7M30 12v6l-7 13h18l-7-13v-6" fill="none" stroke="#46606F" stroke-width="2" stroke-linejoin="round"/><path d="M27 23.5h10l4 7.5H23z" fill="#C8102E"/>')
    },
    ui: {
      min: line('<path d="M6 12h12"/>'), max: line('<rect x="6" y="6" width="12" height="12" rx="1.5"/>'), close: line('<path d="m7 7 10 10M17 7 7 17"/>'),
      back: line('<path d="M15 5l-7 7 7 7"/>'), next: line('<path d="m9 5 7 7-7 7"/>'), search: line('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
      reload: line('<path d="M19 11.500A7 7 0 1 0 17 17M19 5v6.500h-6.5"/>'), home: line('<path d="M4.5 11 12 4.5 19.5 11v8.500h-5V14h-5v5.500h-5z"/>'), out: line('<path d="M8 16 17 7M9.5 7H17v7.5"/>'),
      grid: line('<rect x="4.5" y="4.5" width="6" height="6" rx="1"/><rect x="13.5" y="4.5" width="6" height="6" rx="1"/><rect x="4.5" y="13.5" width="6" height="6" rx="1"/><rect x="13.5" y="13.5" width="6" height="6" rx="1"/>'), list: line('<path d="M9 6.500h11M9 12h11M9 17.500h11M4.5 6.500h.01M4.5 12h.01M4.5 17.500h.01"/>'),
      play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.200v13.600a.8.8 0 0 0 1.2.7l11-6.800a.8.8 0 0 0 0-1.400l-11-6.800A.8.8 0 0 0 8 5.200z"/></svg>',
      pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
      prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 6.200v11.600a.7.7 0 0 1-1.1.6L8.5 12.600a.7.7 0 0 1 0-1.200l8.4-5.800a.7.7 0 0 1 1.1.6z"/><rect x="5" y="5.5" width="2" height="13" rx=".8"/></svg>',
      skip: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6.200v11.600a.7.7 0 0 0 1.1.6l8.4-5.800a.7.7 0 0 0 0-1.200L7.1 5.600a.7.7 0 0 0-1.1.6z"/><rect x="17" y="5.5" width="2" height="13" rx=".8"/></svg>',
      vol: line('<path d="M4.5 9.500v5h3.500l4.5 4v-13l-4.5 4zM16 9a4 4 0 0 1 0 6M18.5 6.500a7.5 7.5 0 0 1 0 11"/>')
    }
  };
})();
