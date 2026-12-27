// Joelito OS wallpapers. The first one is the default. `dark` means light text on top, `deep` that the desktop uses smoked glass, `focus` is object-position.
// `set` groups them in Settings. Sources and licences: assets/wall/CREDITS.md
window.WALLS = [
  { id: 'asakusa', name: 'Asakusa', set: 'After dark', credit: 'sysbird, CC0', dark: true, deep: true, focus: '50% 50%' },
  { id: 'osmena', name: 'Osmeña Peak', set: 'Cebu', credit: 'choypictures, CC0', dark: true, focus: '35% 60%' },
  { id: 'cclex', name: 'CCLEX at Dusk', set: 'Cebu', credit: 'PrincessRikah, CC0', dark: true, focus: '40% 50%' },
  { id: 'cebu', name: 'Cebu City, Late Sun', set: 'Cebu', credit: 'DisRaptor18, CC0', dark: true, focus: '40% 70%' },
  { id: 'strait', name: 'Cebu Strait', set: 'Cebu', credit: 'Vyacheslav Argenberg, CC BY 4.0', dark: true, focus: '25% 60%' },
  { id: 'kurashiki', name: 'Kurashiki Lane', set: 'After dark', credit: 'Imoto Hiroki, CC0', dark: true, deep: true, focus: '72% 50%' },
  { id: 'tokyo', name: 'Tokyo Tower', set: 'After dark', credit: 'sysbird, CC0', dark: true, deep: true, focus: '26% 50%' },
  { id: 'rain', name: 'Rain in Taipei', set: 'After dark', credit: 'Mohammad Adil Morshed, CC0', dark: true, deep: true, focus: '50% 60%' },
  { id: 'night', name: 'Midnight River', set: 'After dark', credit: 'Poly Haven, CC0', dark: true, deep: true, focus: '50% 60%' },
  { id: 'duomo', name: 'Florence', set: 'Quiet', credit: 'annezazu, CC0', dark: true, deep: true, focus: '55% 40%' },
  { id: 'zollhof', name: 'Facade', set: 'Quiet', credit: 'Poly Haven, CC0', dark: true, deep: true, focus: '45% 50%' },
  { id: 'ridge', name: 'Dark Ridge', set: 'Quiet', credit: 'jose3001, CC0', dark: true, deep: true, focus: '40% 40%' },
  { id: 'dunes', name: 'Dunes', set: 'Quiet', credit: 'Miguel Ángel Villar, CC0', dark: false, focus: '30% 50%' },
  { id: 'silk', name: 'Crimson', set: 'Drawn', credit: 'Made for this site', dark: true, deep: true, focus: '50% 50%' },
  { id: 'paper', name: 'Paper', set: 'Drawn', credit: 'Made for this site', dark: false, focus: '50% 50%' },
  { id: 'moon', name: 'Blood Moon', set: 'Drawn', dark: true, deep: true, focus: '50% 35%' },
  { id: 'itachi', name: 'Itachi', set: 'Drawn', dark: true, deep: true, focus: '50% 30%' },
  { id: 'keyblade', name: 'Keyblade', set: 'Drawn', dark: false, focus: '55% 40%' }
].map(w => ({ ...w, src: `assets/wall/${w.id}.webp`, small: `assets/wall/${w.id}-s.webp` }));
