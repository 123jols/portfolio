/* Film library. The classic site (site.html) and the Cinema app in Joelito OS both read this file.
   How to add a film: see docs/ADDING-FILMS.md.

   Only `published: true` films ever appear. Write only what is true: a field you leave out is simply not shown. */
(() => {
  // Leave empty to use the files in this repo. To move the big files to a CDN, upload the
  // assets/films folder there and put its address here, e.g. 'https://media.example.com/films'.
  // One film can also point somewhere else with its own full `videoUrl`.
  const MEDIA_BASE = '';

  // Shared by the films that were built on my own Three.js film engine.
  const ENGINE = {
    tools: ['Claude', 'Three.js', 'WebGL', 'Python', 'Playwright', 'FFmpeg', 'ElevenLabs', 'Speech recognition'],
    credits: { 'Creator & editor': 'Joelito Laurente', 'AI tools': 'Claude, ElevenLabs (synthetic narration)', 'Rendering engine': 'Three.js, captured in headless Chromium' },
    ai: 'I work with Claude on the script, the scene code and each round of fixes. The narrator is a synthetic ElevenLabs voice.',
    engineering: 'Every shot is a Three.js scene written in code. A Python script opens it in headless Chromium, moves the clock one frame at a time and pipes each frame to FFmpeg, so a slow render never drops a frame. The work is split into 60-frame parts, and one bad shot can be rendered again without redoing the film.',
    post: 'Speech recognition finds the moment each word is spoken. Cuts, on-screen words and sound effects are all placed from those times.'
  };
  const EDIT = {
    tools: ['Claude', 'FFmpeg'],
    credits: { 'Creator & editor': 'Joelito Laurente', 'AI tools': 'Claude' },
    ai: 'Claude is part of how I create and edit my videos, and I used it on this one.'
  };

  const all = [
    {
      id: 'hospital', title: 'Hospital', year: 2026, genre: 'Horror', kinds: ['experiment'], featured: true, published: true, dateAdded: '2026-12-27',
      description: 'One flashlight, one long corridor in an abandoned hospital, and something waiting at the end of it.',
      note: 'There is a sudden jump scare.',
      duration: 15, resolution: '1920x1080', fps: 24, audio: true, stills: 4,
      credits: { ...EDIT.credits, 'Production status': 'Preview cut' }, tools: EDIT.tools,
      productionProcess: {
        idea: 'One horror scene in fifteen seconds: walk in, look around, find out you are not alone.',
        direction: 'First person, 24 frames a second, widescreen. The flashlight leaves most of the frame dark. A red light at the far end of the hall gives you somewhere to look, and the open doors on both sides give you something to worry about.',
        ai: EDIT.ai,
        post: 'Fast turns are motion-blurred to hide the cut to the reveal. The sound is mixed to −14 LUFS.'
      }
    },
    {
      id: 'portfolio-commercial', title: 'What If a Portfolio Had Its Own Operating System?', year: 2026, genre: 'Portfolio commercial', kinds: ['experiment'], published: true, dateAdded: '2026-12-29',
      description: 'Ninety seconds inside this portfolio: the desk, Joelito OS, the projects, the tools and the films.',
      duration: 90, resolution: '1920x1080', fps: 60, audio: true, stills: 4, captions: true,
      tall: { resolution: '1080x1920' },
      credits: { 'Creator & editor': 'Joelito Laurente', 'Versions': 'Widescreen and vertical' }, tools: ['FFmpeg']
    },
    {
      id: 'sea-urchin', title: 'You Stepped on a Sea Urchin', year: 2026, genre: 'Survival explainer', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'A ball of needles, and a next move that could make it worse. The film goes inside the foot to show why you should not yank the spine.',
      duration: 71.533, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: ENGINE.credits, tools: [...ENGINE.tools, 'NumPy'],
      productionProcess: {
        idea: 'Start with what people do by instinct, which is grab the spine and pull, then show from the inside why it snaps. At the end the story flips to the urchin, which never saw you coming.',
        direction: 'A golden-hour beach above, a clear reef below, and a cutaway deep in the skin. The camera stays close, low and always moving.',
        ai: ENGINE.ai,
        engineering: ENGINE.engineering + ' The hero is a 46,000-point model with real toes, because most of the film is about a foot. Skin, rock and tissue get their colour, bumps and shine from noise written into the shaders.',
        post: ENGINE.post + ' The splashes, crunches and waves are synthesised in Python with NumPy, then mixed under the voice. The last word leads back into the first, so the film loops.'
      },
      // One film taken apart step by step. `still` is a still number, 0 is the thumbnail. Numbers come from its timing sheet and project files.
      breakdown: [
        { step: 'Concept', still: 2, title: 'Find the mistake first', tools: ['Claude'], text: 'I look for the thing people do by instinct that makes it worse. The film opens on that mistake and then explains it.', data: [['Instinct', 'grab the spine and pull'], ['Reality', 'it snaps and the tip stays in'], ['Question', 'so what should you do?']] },
        { step: 'Storyboard', still: 1, title: 'Every beat gets a time', tools: ['Claude'], text: 'The script is cut into beats, each with one job. The first scene lasts five seconds and stops before the answer.', data: [['0:00.00', 'hook, foot above the urchin'], ['0:05.00', 'crunch'], ['0:07.20', 'grab, pull, snap'], ['0:11.45', 'the tip is still inside']] },
        { step: 'Assets', still: 4, title: 'Build the foot properly', tools: ['Three.js', 'WebGL', 'Python'], text: 'Sets, props and the hero are made in code. This story is about a foot, so the model has real toes and paler soles.', data: [['Hero', '46,000 points'], ['Surfaces', 'colour, bumps and shine from noise'], ['Sets', 'reef, beach, inside the skin']] },
        { step: 'Animation', still: 0, title: 'Motion is a function of time', tools: ['Three.js'], text: 'Ask the film for any moment and it draws exactly that picture. Nothing is random, so a shot looks the same every time it is rendered.', data: [['Frame rate', '30 a second'], ['Frames', '2,146 in the film']] },
        { step: 'Editing', still: 3, title: 'Cut to the voice', tools: ['Speech recognition', 'Python'], text: 'Speech recognition finds when each word is said. Cuts and on-screen words are placed from those times.', data: [['0:00.96', 'ball'], ['0:01.24', 'of'], ['0:01.44', 'needles!'], ['0:02.28', 'And']] },
        { step: 'Sound', still: 2, title: 'Sound effects written in Python', tools: ['NumPy', 'ElevenLabs'], text: 'Waves, splashes and crunches are short Python functions, mixed under the narration.', data: [['Voice', 'synthetic, ElevenLabs'], ['Effects', 'synthesised in NumPy'], ['Level', '−15.9 LUFS']] },
        { step: 'Rendering', still: 4, title: 'One frame at a time', tools: ['Playwright', 'FFmpeg'], text: 'A script steps a headless browser through the film and pipes each frame to FFmpeg. If one shot is wrong, only that part is rendered again.', data: [['Each part', '60 frames'], ['Parts', '36, joined into one film']] },
        { step: 'Final film', still: 0, title: 'It ends where it begins', tools: ['FFmpeg'], text: 'The last word runs into the first, so the film can loop. Then it is encoded for the web at its full size.', data: [['Size', '1080 × 1920'], ['Length', '1:11, 2,146 frames'], ['Captions', 'English']] }
      ]
    },
    {
      id: 'jyn-commercial', title: 'JYN: Pisces / Capricorn', year: 2026, genre: 'Product film', kinds: ['experiment'], project: 'jyn', published: true, dateAdded: '2026-12-27',
      description: 'A black tee turns slowly on a marble plinth, between ruined columns and a winged statue, until the zodiac print faces the sun.',
      duration: 10, resolution: '1080x1920', fps: 30, audio: false, stills: 4,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'A ten-second commercial for JYN, the streetwear label whose online store is also one of my code projects. The shirt stands where a statue would.',
        direction: 'One unbroken move: down from the clouds, a half turn of the shirt, then a slow push toward the print. Everything is gold except the tee, so the black fabric stands out.',
        ai: EDIT.ai,
        post: 'It is silent and made to loop, so any music can go over it.'
      }
    },
    {
      id: 'volcano', title: 'The Volcano Just Exploded', year: 2026, genre: 'Survival explainer', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'Your brain is screaming run. The film explains why you should not turn your back on it.',
      duration: 71.5, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: ENGINE.credits, tools: ENGINE.tools,
      productionProcess: {
        idea: 'Running is the obvious answer, but if you turn around you never see the rock coming. The four moves in the film follow from that.',
        direction: 'Ash, lava light and a tiny hiker in yellow, so you can always find him against the mountain. A plain green studio breaks the tension for the baseball comparison.',
        ai: ENGINE.ai, engineering: ENGINE.engineering + ' The ash column, sparks and falling rock are particle systems in the same scene.', post: ENGINE.post
      }
    },
    {
      id: 'penguin-boss', title: 'My Boss Is a Penguin', year: 2026, genre: 'Comedy short', kinds: ['short', 'animation'], published: true, dateAdded: '2026-12-27',
      description: 'He polishes his boots every morning. The penguin eats a fish, falls over and gets promoted. Inspired by Sir Nils Olav, the real king penguin of Norway’s King’s Guard.',
      duration: 99.567, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'A real penguin at a zoo in Scotland holds a rank in Norway’s King’s Guard. The short tells it from the side of the soldier who keeps losing to him.',
        direction: 'Everyone plays it completely straight. The flags, medals and drill lines are serious, and the penguin is the only joke in the frame.',
        ai: EDIT.ai, post: 'Big on-screen words come in with the punchlines, and the 1972 flashback is in faded sepia.'
      }
    },
    {
      id: 'jet-on-fire', title: 'Your Jet Is on Fire', year: 2026, genre: 'Survival explainer', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'So light a rocket under your seat. How an ejection seat saves a pilot, and how sitting badly in one can break a back.',
      duration: 77.9, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: ENGINE.credits, tools: ENGINE.tools,
      productionProcess: {
        idea: 'The way out of a burning jet is a rocket under your chair. The film shows how that works, and why the pilot has to sit up straight.',
        direction: 'Sunset clouds outside, a dark X-ray studio inside. A soda can stands in for the spine, straight and then dented.',
        ai: ENGINE.ai, engineering: ENGINE.engineering, post: ENGINE.post
      }
    },
    {
      id: 'cut-the-line', title: 'She Cut the Line and Lost $10 Million', year: 2026, genre: 'Comedy short', kinds: ['short', 'animation'], published: true, dateAdded: '2026-12-27',
      description: 'Forty minutes in a grocery queue, one very rude customer, and a prize for shopper number one million.',
      duration: 113.533, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'Everyone has had someone cut in front of them. She pushed in, so she was customer 999,999.',
        direction: 'A bright supermarket where every character has one colour, so you can follow the whole queue at a glance.',
        ai: EDIT.ai, post: 'The checkout beep opens the story, starts the twist and closes the loop.'
      }
    },
    {
      id: 'frozen-tongue', title: 'Your Tongue Is Frozen to a Pole', year: 2026, genre: 'Survival explainer', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'The bus is coming and pulling is the worst idea. Why cold metal grabs a tongue, and how warm breath lets it go.',
      duration: 80.9, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'Everyone knows not to do it. Few people know why it sticks: metal takes heat away far faster than a tongue can bring it back.',
        direction: 'A cheerful snowy street outside, and close-ups of ice crystals and warm blood to explain what is going on.',
        ai: EDIT.ai, post: 'One spoken word on screen at a time, with a green tick or red cross for what to do and what to avoid.'
      }
    },
    {
      id: 'gift', title: 'He Threw the Gift at My Head', year: 2026, genre: 'Comedy short', kinds: ['short', 'animation'], published: true, dateAdded: '2026-12-27',
      description: 'A delivery driver, a customer who refuses to be nice, and a note on the box that nobody read.',
      duration: 91.233, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'He signs without reading. The whole story is built so that signature comes back to him.',
        direction: 'One sunny street, three doors. The box is bright teal so you can always see who has it.',
        ai: EDIT.ai, post: 'It opens on the throw, jumps back to “earlier that day”, and keeps a running score between the two men.'
      }
    },
    {
      id: 'building-collapse', title: 'A Building Just Fell on You', year: 2026, genre: 'Survival explainer', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'You are alive, so do not scream. What dust does to your lungs, and why tapping on a pipe beats shouting.',
      duration: 80.2, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: ENGINE.credits, tools: ENGINE.tools,
      productionProcess: {
        idea: 'Shouting for help is the instinct, and it fills your lungs with dust. When everything goes silent, it is because the rescuers are listening for you.',
        direction: 'A tight pocket of concrete with one hole of light. A cross-section of the rubble shows how close the rescuers are.',
        ai: ENGINE.ai, engineering: ENGINE.engineering, post: ENGINE.post
      }
    },
    {
      id: 'pan-fire', title: 'Your Pan Is on Fire', year: 2026, genre: 'Survival explainer', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'He was only frying lumpia. Why a glass of water turns a small fire into a big one, and why a lid ends it.',
      duration: 81.3, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'Fire is hot and water is cold, so water should work. The film slows down the half second where it goes wrong.',
        direction: 'The fire lights the room, so the kitchen turns orange as the danger grows. The pan is cut in half to show water sinking under burning oil.',
        ai: EDIT.ai, post: 'The mistake plays out first, then the film rewinds and does it properly in four numbered steps.'
      }
    },
    {
      id: 'drop-this-egg', title: 'If You Drop This Egg', year: 2026, genre: 'Science explainer', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'Southeast Asia, 3,500 years ago, and an egg slipping out of your hand. Does every chicken disappear?',
      duration: 59.7, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'The chicken and egg question, told as a time-travel accident. The answer is that there was never one first chicken.',
        direction: 'Warm rice fields for the past and a flat blue studio for the ideas. A clock fits 195 million years into one day.',
        ai: EDIT.ai, post: 'The last line stops on “because”, which runs straight into the opening question.'
      }
    },
    {
      id: 'soda-can', title: 'This Soda Can Has One Part Missing', year: 2026, genre: 'How it works', kinds: ['animation'], published: true, dateAdded: '2026-12-27',
      description: 'He flattened the curve under a soda can. Three seconds later he found out what it was for.',
      duration: 45.6, resolution: '1080x1920', fps: 30, audio: true, stills: 4, captions: true,
      credits: EDIT.credits, tools: EDIT.tools,
      productionProcess: {
        idea: 'The hollow under a can looks like a way to sell you less soda. The film takes it away to show it was holding the soda in.',
        direction: 'A small workshop for the experiment and a teal cutaway for the physics. A curved dam explains the shape in one shot.',
        ai: EDIT.ai, post: 'Pressure gauges count up on the numbers, and the ending loops into the first line.'
      }
    },

    {
      id: 'midnight-drive', title: 'Midnight Drive', year: 2026, genre: 'Music video', kinds: ['animation'], published: true, dateAdded: '2026-12-26', project: 'afterglow',
      description: 'A music video for Midnight Drive, one of the original demo songs in Afterglow.',
      duration: 64, resolution: '960x540', fps: 24, audio: true, stills: 3,
      credits: { 'Track': 'Midnight Drive, Sora Lane' }
    },

    // Waiting for their video files. They stay hidden until `published` is true.
    { id: 'liloan', title: 'Liloan: The Light of the North', published: false },
    { id: 'the-last-door', title: 'The Last Door', published: false },
    { id: 'ang-huling-sakripisyo', title: 'Ang Huling Sakripisyo', published: false },
    { id: 'ang-huling-mensahe', title: 'Ang Huling Mensahe', published: false }
  ];

  // Fill in everything that can be worked out from the id and the measurements.
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  for (const f of all) {
    f.slug = f.slug || f.id;
    const local = 'assets/films/' + f.slug, media = MEDIA_BASE ? MEDIA_BASE.replace(/\/$/, '') + '/' + f.slug : local;
    f.videoUrl = f.videoUrl || media + '/film.mp4';
    f.preview = f.preview || media + '/preview.mp4';
    f.poster = f.poster || local + '/poster.webp';
    f.thumb = f.thumb || local + '/thumb.webp';
    f.sprite = f.sprite === undefined ? local + '/sprite.webp' : f.sprite;
    f.captions = f.captions === true ? local + '/captions.vtt' : f.captions || null;
    f.stills = typeof f.stills === 'number' ? Array.from({ length: f.stills }, (_, i) => `${local}/still-${i + 1}.webp`) : f.stills || [];
    f.kinds = f.kinds || []; f.tools = f.tools || []; f.credits = f.credits || {}; f.productionProcess = f.productionProcess || {};
    // a second cut for upright screens, in the film's own `tall` folder
    if (f.tall) {
      const [w, h] = f.tall.resolution.split('x').map(Number);
      f.tall = { videoUrl: media + '/tall/film.mp4', poster: local + '/tall/poster.webp', thumb: local + '/tall/thumb.webp', sprite: local + '/tall/sprite.webp', w, h, ...f.tall };
    }
    if (f.resolution) {
      [f.w, f.h] = f.resolution.split('x').map(Number);
      const g = gcd(f.w, f.h); f.aspectRatio = f.aspectRatio || `${f.w / g}:${f.h / g}`;
    }
  }

  // What each tool did, for the tools list on the site.
  const TOOLS = {
    'Claude': 'Scripts, scene code and edit passes, worked through together',
    'Three.js': 'Sets, characters, lights and camera moves',
    'WebGL': 'Shaders for skin, rock, fire and X-ray looks',
    'Python': 'Runs the renders and mixes the sound',
    'NumPy': 'Splashes, crunches and waves, written as functions',
    'Playwright': 'Steps a browser through the film one frame at a time',
    'FFmpeg': 'Joins, encodes and prepares every film for the web',
    'ElevenLabs': 'The narrator’s voice',
    'Speech recognition': 'Finds when each word is spoken, for cuts and captions'
  };

  const published = all.filter(f => f.published);
  window.JoelitoFilms = {
    all, published, TOOLS,
    featured: published.find(f => f.featured) || published[0],
    get: id => published.find(f => f.id === id || f.slug === id),
    next: f => published[(published.findIndex(x => x.id === f.id) + 1) % published.length]
  };
})();
