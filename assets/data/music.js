// The public music collection of Joelito OS. Everything listed here is downloadable by any visitor, so only publish music you made or have permission to share.
// Afterglow's Admin writes this file: mark a song with "Show in Joelito OS", then publish. It can also be edited by hand.
// `peaks` is the loudness of the song in 120 steps (0 to z). `lines` are timed lyrics or null. `instrumental` songs show a visualizer instead of lyrics.
window.MUSIC = {
  version: 1,
  tracks: [
    { id: 'midnight-drive', title: 'Midnight Drive', artist: 'Sora Lane', album: 'Afterglow Demos', year: 2026, duration: 64, audio: 'assets/os/music/0.mp3', art: 'assets/os/music/0.webp', video: 'assets/os/music/0.mp4', canvas: null, instrumental: true, lines: null, tint: '#F6A08A', colors: ['#F6A08A', '#A2465E', '#3A2C5C'], focus: '84%', effect: null, peaks: '56775766866675566687huopphuvxsvtupoawuxprwtmrpluwytwuvpqfwuyqsyvkromuxwsxtuorgwvyptzumrlqvwstxsumnbqmngiifba687532110000' },
    { id: 'solar-flare', title: 'Solar Flare', artist: 'Elio West', album: 'Afterglow Demos', year: 2026, duration: 50, audio: 'assets/os/music/1.mp3', art: 'assets/os/music/1.webp', video: null, canvas: null, instrumental: true, lines: null, tint: '#FF8A4C', colors: ['#FF8A4C', '#A83A1C', '#4A1A14'], focus: '62%', effect: null, peaks: 'qrxtvxwpyswyrwwuwzoyutwswsvyvryswxrwusuyvxrtrsxtuwurxqxvqwwtwxrysutrwttxtsyqyuqxvrwvwsrvrsxvtztqvpxurwxsyuuuqtqjgb762100' },
    { id: 'blue-hour', title: 'Blue Hour', artist: 'Nami', album: 'Afterglow Demos', year: 2026, duration: 44, audio: 'assets/os/music/2.mp3', art: 'assets/os/music/2.webp', video: null, canvas: null, instrumental: true, lines: null, tint: '#A3C6F2', colors: ['#A3C6F2', '#2F5687', '#13233F'], focus: '76%', effect: null, peaks: 'hkkkjjjgcljikffgd8uxtmlhffgjhhhebdbaqttrpkokhnoolkglgejrupkhdgennkjfefkjrzxxvrlgeca9765544555555443332222222211111110000' },
    { id: 'last-exit', title: 'Last Exit', artist: 'Nico Vale', album: 'Afterglow Demos', year: 2026, duration: 52, audio: 'assets/os/music/3.mp3', art: 'assets/os/music/3.webp', video: null, canvas: null, instrumental: true, lines: null, tint: '#FF92AC', colors: ['#FF92AC', '#B23A64', '#4A1F45'], focus: '30%', effect: null, peaks: 'ojhgpslprpqlpvkigfpgwoppmrkepkqqklwlljkjjkrmriurrqmztpmjmgflnkrlomlkfhhojllptqnnuukmiqllnmprpjgrskhlonqjglee8797743211000' },
    { id: 'soft-static', title: 'Soft Static', artist: 'June Park', album: 'Afterglow Demos', year: 2026, duration: 46, audio: 'assets/os/music/4.mp3', art: 'assets/os/music/4.webp', video: null, canvas: null, instrumental: true, lines: null, tint: '#A5D3BB', colors: ['#A5D3BB', '#3E7462', '#1B3230'], focus: '60%', effect: null, peaks: '5442a9afsjhbpp84tcb5sxdrsggbpqpjrde9rvhptjhbqpa3tcb5qyfrsihbpqmnrdedpwjbsjhbmod5scb6nzkrqihclqoqsde9jsmstkjcbe9321100000' }
  ],
  // `cover` picks a drawn cover: night, city, glow, grid, noon, wine, heart or loop. A playlist without songs stays hidden from visitors.
  playlists: [
    { id: 'building-afterglow', name: 'Building Afterglow', note: 'The five demos that came with the player.', cover: 'glow', tracks: ['midnight-drive', 'solar-flare', 'blue-hour', 'last-exit', 'soft-static'] },
    { id: 'midnight-coding', name: 'Midnight Coding', note: '', cover: 'night', tracks: ['midnight-drive', 'blue-hour', 'last-exit'] },
    { id: 'late-night-cebu', name: 'Late Night in Cebu', note: '', cover: 'city', tracks: ['last-exit', 'midnight-drive'] },
    { id: 'design-sessions', name: 'Design Sessions', note: '', cover: 'grid', tracks: ['soft-static', 'blue-hour'] },
    { id: 'sunday-afternoon', name: 'Sunday Afternoon', note: '', cover: 'noon', tracks: ['solar-flare', 'soft-static'] },
    { id: 'after-hours', name: 'After Hours', note: '', cover: 'wine', tracks: ['last-exit', 'blue-hour'] },
    { id: 'favorites', name: 'Joelito’s Favorites', note: '', cover: 'heart', tracks: [] },
    { id: 'on-repeat', name: 'Songs on Repeat', note: '', cover: 'loop', tracks: [] }
  ],
  featured: 'building-afterglow',
  // project slug: a playlist or track id. Only projects listed here offer "Play project soundtrack".
  projects: { afterglow: 'building-afterglow' }
};
