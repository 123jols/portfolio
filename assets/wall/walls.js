// Joelito OS wallpapers. The first one is the default. `dark` means light text on top, `focus` is background-position.
// Sources and licences: assets/wall/CREDITS.md
window.WALLS = [
  { id: 'osmena', name: 'Osmeña Peak', credit: 'choypictures, CC0', dark: true, focus: '35% 60%' },
  { id: 'cclex', name: 'CCLEX at Dusk', credit: 'PrincessRikah, CC0', dark: true, focus: '40% 50%' },
  { id: 'strait', name: 'Cebu Strait', credit: 'Vyacheslav Argenberg, CC BY 4.0', dark: true, focus: '25% 60%' },
  { id: 'cebu', name: 'Cebu City', credit: 'DisRaptor18, CC0', dark: true, focus: '40% 70%' },
  { id: 'ridge', name: 'Dark Ridge', credit: 'jose3001, CC0', dark: true, focus: '40% 40%' },
  { id: 'night', name: 'Midnight River', credit: 'Poly Haven, CC0', dark: true, focus: '50% 60%' },
  { id: 'zollhof', name: 'Facade', credit: 'Poly Haven, CC0', dark: true, focus: '45% 50%' },
  { id: 'silk', name: 'Crimson', credit: 'Made for this site', dark: true, focus: '50% 50%' },
  { id: 'paper', name: 'Paper', credit: 'Made for this site', dark: false, focus: '50% 50%' },
  { id: 'moon', name: 'Blood Moon', dark: true, focus: '50% 35%' },
  { id: 'itachi', name: 'Itachi', dark: true, focus: '50% 30%' },
  { id: 'keyblade', name: 'Keyblade', dark: false, focus: '55% 40%' }
].map(w => ({ ...w, src: `assets/wall/${w.id}.webp`, small: `assets/wall/${w.id}-s.webp` }));
