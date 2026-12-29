// The Notes app reads this. Only verified facts: everything here must be backed by projects.js, films.js or the repository.
// A note: { id, title, folder, date, body, links } where body is an array of paragraphs or { h: 'Heading' } or { list: [] }.
// date is an ISO day or null when there is no date to show. links: [{ label, act }] with an action from docs/ARCHITECTURE.md.
window.NOTES = [
  {
    id: 'learning', folder: 'Learning', date: null, title: 'What I am learning',
    body: [
      'I study Information Technology at ACLC College of Mandaue, and I learn the most when I build the thing. These are the four areas I am interested in, and the project where each one shows up.',
      { list: [
        'Interface design: JYN, where the front page carries the mood and the shop pages stay plain.',
        'Interactive 3D: FORME and its mannequin, and the small 3D town in Liloan in Six Stamps.',
        'Maps and transit: TransitGo, with Leaflet, MapLibre GL and OpenStreetMap.',
        'Computer vision: SignBridge, with MediaPipe, TensorFlow and OpenCV.'
      ] },
      'I am working toward becoming a UI/UX designer or a software engineer, one project at a time.'
    ],
    links: [{ label: 'FORME', act: 'proj:forme' }, { label: 'TransitGo', act: 'proj:transitgo' }, { label: 'SignBridge', act: 'proj:signbridge' }]
  },
  {
    id: 'ai-films', folder: 'Learning', date: null, title: 'How I use AI on my films',
    body: [
      'Claude is part of how I make and edit my videos. On the films built with my own Three.js engine we go through the script, the scene code and each round of fixes together.',
      'The narrator in those films is a synthetic ElevenLabs voice, and the credits say so.',
      { h: 'What the tools do' },
      { list: ['Three.js draws the sets, characters, lights and camera moves.', 'Python runs the renders and mixes the sound.', 'Speech recognition finds when each word is spoken, so cuts and captions land on it.', 'FFmpeg joins and encodes the result.'] }
    ],
    links: [{ label: 'Open Cinema', act: 'open:cinema' }]
  },
  {
    id: 'now-forme', folder: 'Building now', date: '2026-12-26', title: 'FORME: bodies and clothes',
    body: [
      'I am improving the mannequins you can set to your own proportions, and the digital clothes that go on them.',
      { h: 'Works' },
      { list: ['Dressing the mannequin from a rack of sample clothes', 'Making a 3D piece from an uploaded photo', 'Poses, light and saved looks'] },
      { h: 'Not in the live version' },
      { list: ['Accounts', 'Sharing', 'The AI service'] },
      'The live version runs entirely in the browser, so what you make stays there.'
    ],
    links: [{ label: 'Open FORME', act: 'proj:forme' }]
  },
  {
    id: 'now-jyn', folder: 'Building now', date: '2026-12-27', title: 'JYN: a shop that is not selling yet',
    body: [
      'Browsing, filters, search, the wishlist, the size guide and the bag work today. The catalogue is sample data.',
      'Checkout and accounts are demos and nobody is ever charged. The store is ready to switch to Shopify and Supabase once their keys are added.'
    ],
    links: [{ label: 'Open JYN', act: 'proj:jyn' }, { label: 'Watch the JYN film', act: 'film:jyn-commercial' }]
  },
  {
    id: 'now-afterglow', folder: 'Building now', date: '2026-12-29', title: 'Afterglow: lyrics on the desktop',
    body: [
      'Play a song and turn on Live Lyrics in the music widget. The words appear on this desktop, line by line, in time with the music. Songs without timed lyrics show their artwork instead.',
      'It is the same player as the Afterglow app: 76 full songs under open licences, five original demos and your own files. No commercial music is included.',
      'Next I am working on closer lyric times for more songs.'
    ],
    links: [{ label: 'Play the demos', act: 'open:afterglow' }, { label: 'About the project', act: 'proj:afterglow' }]
  },
  {
    id: 'lab-liloan', folder: 'Experiments', date: '2026-12-22', title: 'A town in six stamps',
    body: [
      'Liloan in Six Stamps tells one day in a town 18 km north of Cebu City. Every part of it is a stamp with the time of day in the corner, from 5:50 in the morning to the lighthouse at dusk.',
      'Some of the old buildings only survive in written descriptions. The older tower and the scaffolds are drawn from the text, and the site says so.',
      'There is a small 3D model of the town as well. On devices without 3D support you get picture stamps.'
    ],
    links: [{ label: 'Open Liloan', act: 'proj:liloan' }]
  },
  {
    id: 'lab-heart', folder: 'Experiments', date: null, title: 'A heart on your desk',
    body: [
      'Heart Anatomy AR starts with a printed QR card. Scan it and a 3D heart appears on the desk in front of you. The page then follows the blood in seven steps.',
      { h: 'Known problem' },
      'The 3D model on the live site did not load when I last checked it in December 2026. The circulation guide and the anatomy notes work.'
    ],
    links: [{ label: 'Open Heart Anatomy AR', act: 'proj:heart-anatomy-ar' }]
  },
  {
    id: 'lab-film-engine', folder: 'Experiments', date: null, title: 'Films made out of code',
    body: [
      'Several of my explainers have no camera footage. Every shot is a Three.js scene.',
      'A Python script opens the scene in a browser with no window, moves the clock one frame at a time and sends each frame to FFmpeg. A slow render takes longer, but it never drops a frame.',
      'The work is split into parts of 60 frames, so one bad shot can be rendered again without redoing the film.'
    ],
    links: [{ label: 'You Stepped on a Sea Urchin', act: 'film:sea-urchin' }, { label: 'The Volcano Just Exploded', act: 'film:volcano' }]
  },
  {
    id: 'lab-assistants', folder: 'Experiments', date: null, title: 'Two assistants of my own',
    body: [
      'My AI Chat can switch models in the middle of a conversation, answer questions about a document and talk by voice. The code is public. There is no live demo because it needs private API keys.',
      'Nova runs on my own PC. It reads and edits my code projects, and I can open it from my phone. It stays private because it has access to my files.'
    ],
    links: [{ label: 'My AI Chat', act: 'proj:my-ai-chat' }, { label: 'Nova', act: 'proj:nova' }]
  },
  {
    id: 'journey-portfolio', folder: 'Journey', date: '2026-12-27', title: 'How this portfolio changed',
    body: [
      { h: '2 December' }, 'The first version went up as a single page.',
      { h: '7 December' }, 'I redesigned it in red and white, with the spinning photo card and the Cebu globe. The same day it got a 3D desk and the first Joelito OS.',
      { h: '27 December' }, 'The desk and the desktop were rebuilt, and my films got their own section and the Cinema app. The rebuild had replaced the classic page too, so I brought the original back around the new project gallery and toolbox.'
    ],
    links: [{ label: 'Open the classic portfolio', act: 'open:portfolio' }]
  },
  {
    id: 'journey-2026', folder: 'Journey', date: null, title: '2026 in public code',
    body: [
      'The day each of these first went up on GitHub.',
      { list: ['18 July: My AI Chat', '7 November: Low Tide', '22 December: Liloan in Six Stamps', '26 December: FORME and Afterglow', '27 December: JYN'] },
      'SignBridge, TransitGo, Heart Anatomy AR, Nova and the BAI monitor are not in the list because their code is private.'
    ],
    links: [{ label: 'My GitHub', act: 'open:github' }]
  },
  {
    id: 'journey-bai', folder: 'Journey', date: null, title: 'Internship at BAI Philippines',
    body: [
      'As an IT intern I built a network monitor with my team. When the office internet slows down, it helps to have a record of what happened and when before calling the provider.',
      { list: ['It checks the connection every 30 seconds.', 'It runs speed tests on a schedule and compares them with the paid plan.', 'It keeps an outage log that can be downloaded for a provider ticket.', 'It can send alerts by email.'] },
      'It was made for an office network, so the code is private and the network details are covered in the screenshots.'
    ],
    links: [{ label: 'See the monitor', act: 'proj:bai-network-monitor' }]
  },
  {
    id: 'eng-signbridge', folder: 'Decisions', date: null, title: 'SignBridge: each side keeps its own language',
    body: [
      'One person signs, the other speaks, and the screen carries both as text. Neither of them has to change how they talk.',
      { h: 'What it cannot do yet' },
      { list: ['The camera reads only some signs.', 'It can be wrong.', 'A Filipino Sign Language expert has not checked it.'] },
      'It is a capstone prototype that I work on with a team, so those limits are written on the project page.'
    ],
    links: [{ label: 'Open SignBridge', act: 'proj:signbridge' }]
  },
  {
    id: 'eng-transitgo', folder: 'Decisions', date: null, title: 'TransitGo: the map comes first',
    body: [
      'Jeepney routes in Cebu are codes you learn by asking around. So the map comes first, and the answer sits in a sheet below it: how long, how much, and which code to look for.',
      'A route also gets a note when it passes a flood-prone street.'
    ],
    links: [{ label: 'Open TransitGo', act: 'proj:transitgo' }]
  },
  {
    id: 'eng-forme', folder: 'Decisions', date: '2026-12-26', title: 'FORME: staying true to the photo',
    body: [
      'A shirt made from a photo has to look like the shirt in the photo. Four things had to survive the move to 3D: colour, width, length and stripes.',
      { list: ['Chest prints are held in place on clothes made from a picture.', 'The gaps that showed under jackets are closed when pieces are layered.', 'One press on the rack wears a piece, and one undo takes it off.'] }
    ],
    links: [{ label: 'Open FORME', act: 'proj:forme' }]
  },
  {
    id: 'eng-jyn', folder: 'Decisions', date: null, title: 'JYN: getting the shirt out of the photo',
    body: [
      'The shop needed clean product images, and I started from photos of the shirts. Python scripts cut out each tee and remove the print to get a blank. Then they place the original artwork back at full resolution.',
      'The untouched originals are kept, so every image on the site can be built again.'
    ],
    links: [{ label: 'Open JYN', act: 'proj:jyn' }]
  },
  {
    id: 'eng-desktop', folder: 'Decisions', date: null, title: 'This desktop: one list of projects',
    body: [
      'There is no framework and no build step here. The classic page, this desktop, the terminal and the search all read the same project file, so I add a project once.',
      'Films work the same way. A film and the music player also tell each other when they start, so two sounds never play at once.'
    ],
    links: [{ label: 'Open Terminal', act: 'open:terminal' }]
  }
];
