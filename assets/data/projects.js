// Every project, in one place. The site, Joelito OS, the terminal and search all read this file.
// How to add one: docs/ADDING-PROJECTS.md. What each field means: docs/ARCHITECTURE.md. Check it with: node scripts/check-data.mjs
(() => {
  // shot('forme/home', 'desktop', 1920, 1200, alt, caption) uses assets/work/forme/home.webp and home-s.webp (the small one)
  const shot = (path, kind, w, h, alt, caption = '') => ({ src: `assets/work/${path}.webp`, small: `assets/work/${path}-s.webp`, kind, w, h, alt, caption });
  const desk = (path, alt, caption) => shot(path, 'desktop', 1920, 1200, alt, caption);
  const phone = (path, alt, caption) => shot(path, 'phone', 780, 1688, alt, caption);
  const GH = 'https://github.com/123jols/';

  const projects = [
    {
      id: 'p-forme', name: 'FORME', slug: 'forme', featured: 1,
      description: 'A 3D fashion studio in the browser, where a mannequin wears the clothes you own.',
      longDescription: [
        'FORME lets you dress a faceless mannequin set to your own proportions. You keep a digital wardrobe, put outfits together on the figure and turn a look into a fashion poster.',
        'You can start with the sample clothes, or upload a photo of a piece and FORME builds a 3D version of it.'
      ],
      category: 'Fashion studio', projectType: 'personal', collections: ['web', '3d', 'ai', 'creative'], year: 2026, status: 'In development',
      technologies: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Three.js', 'WebGL', '3D visualization', 'Supabase', 'PostgreSQL', 'Claude API', 'ESLint', 'GitHub'],
      alsoUses: ['React Three Fiber', 'Zustand', 'Transformers.js'],
      screenshots: [
        desk('forme/home', 'FORME home page with a mannequin in a leather jacket and wide jeans', 'Home, with a sample look'),
        desk('forme/studio', 'FORME studio showing the dressed mannequin and a list of its five pieces', 'The studio lists every piece in the look'),
        desk('forme/wardrobe', 'FORME wardrobe with shirts hanging on a rack beside the mannequin', 'The wardrobe rack with sample shirts'),
        desk('forme/back', 'The same outfit seen from behind in the FORME studio', 'Turned to the back'),
        desk('forme/pose', 'FORME studio with the pose menu open', 'Choosing a pose'),
        phone('forme/phone-home', 'FORME home page on a phone', 'Home on a phone'),
        phone('forme/phone-discover', 'FORME discover page on a phone with the Brown Study look', 'Discover on a phone')
      ],
      tone: { bg: '#EFEDE8', ink: '#1B1A18', accent: '#7A5F48' },
      githubUrl: GH + 'FORME', demoUrl: 'https://123jols.github.io/FORME/', demoLabel: 'Open the live version',
      updatedAt: '2026-12-26T10:32:28Z',
      focus: 'Improving the customizable 3D mannequins and digital clothing.',
      role: 'Design and development.',
      problem: 'It is hard to know whether clothes work together until you put them on, and a pile of photos does not show how they sit on a body.',
      approach: 'A quiet white room with one dressed figure in it. The clothes bring the colour and the interface stays ink on paper. One press on the rack wears a piece straight away, and one undo takes it off.',
      features: [
        'A mannequin you can set to your own proportions',
        'A wardrobe rack with sample clothes to try',
        'Clothes made from an uploaded photo',
        'A studio for poses, light and saved looks',
        'Runs without an account, with everything kept in your browser'
      ],
      challenges: [
        'Keeping uploaded clothes true to their photo. Colour, width, length and stripes all had to survive the move to 3D.',
        'Holding chest prints in place on clothes made from a picture.',
        'Closing the gaps that showed under jackets when pieces are layered.'
      ],
      progress: 'Still in development. The live version runs entirely in the browser, so it has no accounts, sharing or AI service yet.',
      visibility: 'public'
    },
    {
      id: 'p-signbridge', name: 'SignBridge', slug: 'signbridge', featured: 2,
      description: 'Filipino Sign Language to text, with live captions for spoken replies.',
      longDescription: [
        'SignBridge is our capstone prototype. A trained model reads hand signs through the camera and shows what they mean in English, Filipino and Cebuano. When the other person speaks, their words come back as live captions.',
        'Two people can share one phone or connect two and talk between them.'
      ],
      category: 'Capstone app', projectType: 'capstone', collections: ['web', 'mobile', 'ai', 'team'], year: 2026, status: 'Prototype',
      technologies: ['React', 'Vite', 'MediaPipe', 'TensorFlow', 'OpenCV', 'scikit-learn', 'Python', 'Supabase', 'PeerJS', 'Web Speech', 'Capacitor', 'PWA', 'Vercel'],
      alsoUses: ['TensorFlow.js'],
      screenshots: [
        phone('signbridge/home', 'SignBridge home screen with buttons for signing and speaking', 'Choose who is signing and who is speaking'),
        phone('signbridge/welcome', 'SignBridge welcome screen with a bridge between a hand and a speaker', 'Welcome screen'),
        phone('signbridge/sign', 'SignBridge screen explaining that signs become words, with a figure in a camera frame', 'Signs become text'),
        phone('signbridge/captions', 'SignBridge screen showing speech as large captions', 'Speech becomes captions'),
        phone('signbridge/translate', 'SignBridge guide listing sign to text, speech to text and face to face', 'The ways to translate'),
        desk('signbridge/desktop', 'SignBridge welcome page on a computer', 'On a computer'),
        shot('signbridge/early-welcome', 'phone', 390, 844, 'Earlier lavender version of the SignBridge welcome screen', 'An earlier design'),
        shot('signbridge/early-role', 'phone', 390, 844, 'Earlier SignBridge screen asking if you are Deaf, hearing or learning', 'Setup in the earlier design')
      ],
      tone: { bg: '#C7FF34', ink: '#11130A', accent: '#11130A' },
      githubUrl: null, demoUrl: 'https://signbridge-iota-two.vercel.app', demoLabel: 'Open the live demo',
      updatedAt: null,
      role: 'Capstone developer, working with a team.',
      problem: 'A Deaf person who signs and a hearing person who does not can be face to face and still have no shared language.',
      approach: 'Each side keeps their own way of talking. One person signs, the other speaks, and the screen carries both as text.',
      features: [
        'Reads hand signs through the phone camera',
        'Shows the meaning in English, Filipino and Cebuano',
        'Turns spoken replies into live captions',
        'Works on one phone or between two',
        'Quick phrases and an emergency card',
        'Can be tried without an account'
      ],
      progress: 'A working prototype that is still learning. The camera reads only some signs, it can be wrong, and an FSL expert has not checked it yet.',
      visibility: 'private'
    },
    {
      id: 'p-transitgo', name: 'TransitGo', slug: 'transitgo', featured: 3,
      description: 'A jeepney and bus planner for getting around Metro Cebu.',
      longDescription: [
        'TransitGo finds jeepney and bus routes between places in Metro Cebu, estimates the fare and draws the trip on a map.',
        'It also warns you when a route passes a flood-prone street, sends ride notifications and has an assistant you can ask about routes.'
      ],
      category: 'Transit app', projectType: 'personal', collections: ['web', 'mobile', 'ai'], year: 2026, status: 'Live',
      technologies: ['React', 'Vite', 'Leaflet', 'MapLibre GL', 'OpenStreetMap', 'Supabase', 'Gemini API', 'Capacitor', 'PWA', 'Cloudflare', 'Vercel'],
      alsoUses: [],
      screenshots: [
        phone('transitgo/results', 'TransitGo route from Colon Street to Ayala Center Cebu with time and fare', 'Two ways to Ayala Center'),
        phone('transitgo/map', 'TransitGo home map of downtown Cebu City with search fields', 'The home map'),
        shot('transitgo/details', 'phone', 390, 844, 'TransitGo route details with fare, travel time and flood-prone streets', 'Route details with flood notes'),
        phone('transitgo/welcome', 'TransitGo welcome screen with a drawn route across Cebu', 'Welcome screen'),
        phone('transitgo/trips', 'TransitGo trips page with popular routes to start with', 'Trips'),
        phone('transitgo/explore', 'TransitGo explore map with schools and places nearby', 'Places near you')
      ],
      tone: { bg: '#E1ECE4', ink: '#0E2A1B', accent: '#12663C' },
      githubUrl: null, demoUrl: 'https://transitgo-ashy.vercel.app', demoLabel: 'Open the live app',
      updatedAt: null,
      role: 'Design and development.',
      problem: 'Jeepney routes in Cebu are codes you learn by asking around. If you are new to an area, it is hard to tell which one to ride or what it should cost.',
      approach: 'The map comes first and the answer sits in a sheet below it: how long, how much and which code to look for.',
      features: [
        'Jeepney and bus routes between landmarks',
        'Fare estimates with rider discounts',
        'Notes on flood-prone streets along a route',
        'Terminals and places near you',
        'An AI assistant for route questions',
        'English, Cebuano and Tagalog'
      ],
      progress: 'Live, and you can look around as a guest.',
      visibility: 'private'
    },
    {
      id: 'p-jyn', name: 'JYN', slug: 'jyn', featured: 4,
      description: 'A streetwear storefront with its first drop set between earth and stars.',
      longDescription: [
        'JYN is a store for graphic tees, with collections named after camping trips and zodiac signs. The front page puts the shirts in front of a mountain landscape and a night sky.',
        'You can browse, filter, search, save pieces, check sizes and fill a bag. The catalogue is still sample data, and checkout is a demo that never charges anyone.'
      ],
      category: 'Streetwear store', projectType: 'personal', collections: ['web', 'creative'], year: 2026, status: 'In development',
      technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'GSAP', 'Supabase', 'Python', 'GitHub'],
      alsoUses: ['Shopify', 'Zustand', 'Blender'],
      screenshots: [
        desk('jyn/home', 'JYN front page reading Between Earth and Stars above a row of shirts and two marble busts', 'The front page'),
        desk('jyn/product', 'JYN product page for the ivory Gemini Oversized Tee', 'A product page'),
        desk('jyn/shop', 'JYN shop page with filters and three shirts', 'The shop with its filters'),
        desk('jyn/collection', 'JYN Adventure Awaits collection page over a mountain landscape', 'The Adventure Awaits collection'),
        desk('jyn/lookbook', 'JYN lookbook page with a green shirt in front of dark mountains', 'The lookbook'),
        shot('jyn/campaign-gemini', 'art', 1400, 1750, 'Black Gemini shirt in front of a green and an ivory marble bust', 'Lookbook image for the Gemini collection'),
        shot('jyn/campaign-camp', 'art', 1400, 1750, 'Black Adventure Awaits shirt against snowy mountains at night', 'Lookbook image for Adventure Awaits'),
        phone('jyn/phone-home', 'JYN front page on a phone', 'The front page on a phone'),
        phone('jyn/phone-product', 'JYN product page on a phone', 'A product page on a phone')
      ],
      tone: { bg: '#0F3440', ink: '#F2ECDD', accent: '#E0665C' },
      githubUrl: GH + 'JYN', demoUrl: 'https://123jols.github.io/JYN/', demoLabel: 'Visit the storefront',
      updatedAt: '2026-12-26T17:44:26Z',
      focus: 'Developing a streetwear shopping experience.',
      role: 'Design and development.',
      problem: 'A small clothing drop needs to feel like a campaign and still be easy to shop.',
      approach: 'The front page and lookbook carry the mood. The shop pages stay plain, so the print on the back of each shirt gets the attention.',
      features: [
        'Shop with filters, search and a wishlist',
        'Product pages with close-ups of the print and fabric',
        'A lookbook with shoppable images',
        'Size guide and shopping bag',
        'Ready to switch to Shopify and Supabase when their keys are added'
      ],
      challenges: [
        'Making clean product images from the original shirt photos. Scripts cut out each tee, remove the print to get a blank, then place the artwork back at full resolution.'
      ],
      progress: 'In development. Browsing works today. Checkout and accounts are demos until the store is connected.',
      visibility: 'public'
    },
    {
      id: 'p-afterglow', name: 'Afterglow', slug: 'afterglow', featured: 5,
      description: 'A music player that turns the lyrics into the wallpaper.',
      longDescription: [
        'Afterglow is a music app I designed and built for the browser. While a song plays, its lyrics appear line by line in large lettering over moving silk. When a song has no timed lyrics, the artwork takes their place.',
        'It plays 76 full songs that their artists share under open licences, five original demos and any music files you add. Search also finds songs it cannot play, and says so instead of offering a cover or a clip.',
        'The same player runs inside Joelito OS, the desktop version of this portfolio, where the lyrics fill the desktop.',
        'Behind it is a backend of ten n8n workflows that look up songs, artists, albums and lyrics. It has its own page here: Afterglow Backend.'
      ],
      category: 'Music player', projectType: 'personal', collections: ['web', 'creative'], year: 2026, status: 'In development',
      technologies: ['HTML', 'CSS', 'JavaScript', 'WebGL', 'Node.js', 'n8n', 'GitHub', 'Vercel'],
      alsoUses: ['Web Audio'],
      screenshots: [
        desk('afterglow/now', 'Afterglow playing Let It In, with the album cover on the left and a lyric in large cream and gold letters over red silk', 'The player. Let It In by Josh Woodward, CC BY 4.0'),
        desk('afterglow/desktop', 'Joelito OS desktop with a lyric in large letters behind the widgets, icons and dock', 'Lyrics as the desktop wallpaper'),
        desk('afterglow/song', 'Song page with the cover, the song details and the current lyric line highlighted', 'A song page that follows the music'),
        desk('afterglow/live', 'A lyric filling the whole screen in large serif letters over red silk', 'The words on the whole screen'),
        desk('afterglow/home', 'Afterglow home page with a moonlit mountain lake and a row of collections', 'Home, with collections by mood'),
        desk('afterglow-backend/map', 'Diagram of a question going from Afterglow through a server to n8n workflows and music sources', 'The n8n backend behind it'),
        phone('afterglow/phone-lyrics', 'Lyrics in large letters above the playback controls on a phone', 'Lyrics on a phone'),
        phone('afterglow/phone-now', 'Album cover, song title and playback controls on a phone', 'The player on a phone')
      ],
      tone: { bg: '#1A0B0F', ink: '#FFF5E5', accent: '#E8C9A0' },
      githubUrl: GH + 'afterglow', demoUrl: 'https://123jols.github.io/afterglow/', demoLabel: 'Open the player',
      updatedAt: '2026-12-29T09:46:34Z',
      focus: 'Making the lyrics follow every song more closely.',
      role: 'Design and development.',
      problem: 'Music apps keep lyrics in a side panel. I wanted them to be the thing you look at, in a player for my own files.',
      approach: 'One audio engine feeds everything, so the lyrics, the artwork and the controls always agree. The silk and the lettering are drawn live in the browser, with no framework and no packages.',
      features: [
        'Live Lyrics in eleven looks, from Velvet to Chrome',
        '76 full songs under open licences, each with its credit',
        'Your own files, or a music folder that is checked for new songs',
        'Search with artist pages and a filter for songs you can play',
        'The same player on the Joelito OS desktop'
      ],
      challenges: [
        'Finding a song is easy, but having the right to play it is not. Afterglow only plays your own files and music that is shared openly, and explains why when a song has no sound here.',
        'Lyric times differ between versions of the same song. Afterglow looks for times made for the recording that is playing, and shows the artwork when it finds none.'
      ],
      progress: 'In development. Playback, your own files and Live Lyrics work today. Timed lyrics cover part of the collection so far, and no commercial music is included.',
      visibility: 'public'
    },
    {
      id: 'p-afterglow-backend', name: 'Afterglow Backend', slug: 'afterglow-backend', featured: 0,
      description: 'The n8n workflows that find songs, artists, albums and lyrics for Afterglow.',
      longDescription: [
        'When someone searches in Afterglow, the question goes to a small server and from there to n8n. A workflow checks it, looks in its own memory, asks public music sources and sends back one clean answer.',
        'There are ten workflows with 223 steps in total. Six answer questions. The others keep the memory tidy, note errors and report whether the backend is online. One is no longer used.'
      ],
      category: 'Automation backend', projectType: 'personal', collections: ['web'], year: 2026, status: 'In development',
      technologies: ['n8n', 'Node.js', 'JavaScript', 'REST APIs'],
      alsoUses: ['MusicBrainz', 'ListenBrainz', 'LRCLIB', 'Wikidata'],
      screenshots: [
        desk('afterglow-backend/map', 'Diagram of a question going from Afterglow and Joelito OS through a server to six n8n workflows and on to seven music sources', 'How a question travels'),
        desk('afterglow-backend/search', 'Diagram of the search workflow with its 22 steps in three rows: check, look up and answer', 'The search workflow, drawn from n8n'),
        desk('afterglow-backend/workflows', 'Small diagrams of all ten workflows with the number of steps in each', 'All ten workflows')
      ],
      tone: { bg: '#10090C', ink: '#FFF5E5', accent: '#FF7F9C' },
      githubUrl: null, demoUrl: null, demoLabel: null,
      updatedAt: '2026-12-28T18:53:45Z',
      role: 'Design and development.',
      problem: 'Facts about a song are spread over many services. Each one has its own format and its own limits, and a browser should never hold a secret key.',
      approach: 'Each question has its own workflow in n8n. The server in between checks every question, limits how many can be asked and adds the key, so the browser never sees n8n.',
      features: [
        'Search, song, artist, album, lyrics and recommendation workflows',
        'Answers are remembered, so the same question is not asked twice',
        'Waits and tries again when a source is busy',
        'Errors are saved with keys and tokens removed',
        'A weekly clean-up of old answers'
      ],
      challenges: [
        'The same recording appears many times under slightly different names. The search workflow removes the copies and puts the best match first.',
        'Free sources allow only a few questions at a time. The workflows pause between calls, and the server stops asking once its daily limit is reached.'
      ],
      progress: 'All ten workflows are published in n8n Cloud. They work with the app on my computer. Connecting the public site is the next step.',
      visibility: 'private'
    },
    {
      id: 'p-unti', name: 'UNTI', slug: 'unti', featured: 0,
      description: 'A Filipino app for setting aside a little each day, so bills are ready before they are due.',
      longDescription: [
        'UNTI turns a monthly bill into a small daily amount. You add a bill and its due date, and the app works out how much to set aside each day and shows how close you are.',
        'Tingi, a small maya bird with a green sling bag, keeps you company along the way. The app is in English, Filipino and Cebuano, with a light and a dark mode.'
      ],
      category: 'Finance app', projectType: 'personal', collections: ['mobile', 'creative'], year: 2027, status: 'In development',
      technologies: ['TypeScript', 'React', 'Next.js', 'PostgreSQL', 'Supabase', 'REST APIs', 'GitHub'],
      alsoUses: ['React Native', 'Expo', 'Rust', 'Axum', 'Redis', 'Skia'],
      screenshots: [
        phone('unti/welcome', 'UNTI welcome screen with Tingi the maya bird beside a jar of coins in front of a volcano', 'Welcome screen'),
        phone('unti/home', 'UNTI home screen with a daily target of 318.55 pesos and Tingi asleep by the sea in a salakot', 'Home at night, with the coast landscape'),
        phone('unti/new-goal', 'UNTI screen asking what you are preparing for, with pictures of bills such as electricity, rent and tuition', 'Choosing a bill to prepare for'),
        phone('unti/garden', 'UNTI garden where each bill is a plant that grows as money is set aside', 'Every goal grows a plant'),
        phone('unti/talk', 'Talk to Tingi answering how much to save today, with an amount for each bill', 'Asking Tingi how much to save'),
        phone('unti/companion', 'UNTI companion settings with outfits for Tingi and three home landscapes', 'Outfits and landscapes'),
        phone('unti/wallet', 'UNTI wallet showing money in goals, held for bills and still pending', 'Where your money is'),
        phone('unti/home-dark', 'UNTI home screen in dark mode', 'Dark mode')
      ],
      tone: { bg: '#DDEDE1', ink: '#153E2C', accent: '#246448' },
      githubUrl: null, demoUrl: null, demoLabel: null,
      updatedAt: '2027-01-02T14:17:41Z',
      role: 'Design and development.',
      problem: 'Bills arrive once a month, but many people earn by the day or have an income that changes. The full amount is hard to find all at once.',
      approach: 'The home screen leads with one number, the amount for today. Missing a day never hurts your plants, and the app talks about money calmly.',
      features: [
        'A daily amount worked out for every bill',
        'A calendar of bills and the money you added',
        'A garden where each goal grows a plant',
        'Talk to Tingi, for questions about your plan',
        'What if, to try a change before making it',
        'Six outfits and three landscapes for your companion'
      ],
      challenges: [
        'Being honest about money. Pending money never counts as saved, and a bill is never shown as paid just because its goal is full.',
        'Keeping every balance exact. Amounts are counted in whole centavos, and every balance comes from a ledger where each entry has to balance.'
      ],
      progress: 'In development, and demo only. All payments are simulated, no real money moves and there is no payment partner. It has been tested in a browser but not yet on a real phone.',
      visibility: 'private'
    },
    {
      id: 'p-liloan', name: 'Liloan in Six Stamps', slug: 'liloan', featured: 0,
      description: 'The story of Liloan, Cebu, told as one day in six stamps.',
      longDescription: [
        'An unofficial portrait of Liloan, a town 18 km north of Cebu City. As you scroll, the hours pass and each stamp shows another part of it: the whirlpool it is named after, the church, the rosquillos, the water and the lighthouse.',
        'There is also a small 3D model of the town to explore, and a timeline of how it was made.'
      ],
      category: 'Cultural site', projectType: 'personal', collections: ['web', 'creative', '3d'], year: 2026, status: 'Live',
      technologies: ['HTML', 'CSS', 'JavaScript', 'Three.js', 'WebGL', '3D visualization', 'GitHub'],
      alsoUses: [],
      screenshots: [
        desk('liloan/stamp-parola', 'Opening stamp with the word Liloan standing in the sea beside a lighthouse', 'The first stamp, at 5:50 in the morning'),
        desk('liloan/town', 'Miniature 3D view of Liloan with the church, beach and lighthouse', 'The town you can explore'),
        desk('liloan/church', 'Stamp of the San Fernando Rey church on a yellow page', 'The church faces the mountains'),
        desk('liloan/water', 'Stamp of a beach with boats and a giant rosquillo', 'Afternoons are for the water'),
        desk('liloan/lighthouse', 'Stamp of the Bagacay Point lighthouse at dusk', 'One flash every five seconds'),
        phone('liloan/phone', 'The opening Liloan stamp on a phone', 'On a phone')
      ],
      tone: { bg: '#F1603F', ink: '#171B3C', accent: '#171B3C' },
      githubUrl: GH + 'Liloan', demoUrl: 'https://123jols.github.io/Liloan/', demoLabel: 'Visit the site',
      updatedAt: '2026-12-22T15:45:51Z',
      focus: 'Exploring the culture of Liloan through digital stamps.',
      role: 'Research, design and development.',
      approach: 'Each part of the town is printed as a stamp, with the time of day in the corner.',
      features: [
        'Six illustrated stamps that follow one day',
        'A miniature 3D town with the lighthouse and the church',
        'A history timeline with its sources listed',
        'Picture stamps on devices without 3D support'
      ],
      challenges: ['Some buildings only survive in written descriptions, so the older tower and scaffolds are drawn from text and the site says so.'],
      progress: 'Live. It is an independent tribute and not an official site of the municipality.',
      visibility: 'public'
    },
    {
      id: 'p-bai', name: 'BAI Network Monitor', slug: 'bai-network-monitor', featured: 0,
      description: 'A self-hosted dashboard that watches an office internet line, router and devices.',
      longDescription: [
        'Our internship project at BAI Philippines. It checks the connection every 30 seconds, runs speed tests on a schedule and keeps an outage log that can be downloaded for a ticket to the internet provider.',
        'It can also send alerts by email.'
      ],
      category: 'Internship tool', projectType: 'internship', collections: ['web', 'team'], year: 2026, status: null,
      technologies: ['Node.js', 'Python', 'JavaScript', 'REST APIs', 'SVG', 'PowerShell', 'Network tools'],
      alsoUses: [],
      screenshots: [
        shot('bai-network-monitor/overview', 'desktop', 1200, 750, 'Network dashboard with connection status, readings and a live ping chart', 'Overview'),
        shot('bai-network-monitor/speed-test', 'desktop', 1200, 750, 'Speed test page with ping, download and upload results', 'Speed test'),
        shot('bai-network-monitor/history', 'desktop', 1200, 750, 'History page with an outage log and an hourly report', 'Outage log and hourly report')
      ],
      tone: { bg: '#E6EBF5', ink: '#101B3D', accent: '#2B50C8' },
      githubUrl: null, demoUrl: null, demoLabel: null,
      updatedAt: null,
      role: 'IT intern, building it with my team.',
      problem: 'When the office internet slows down, it helps to have a record of what happened and when before calling the provider.',
      features: [
        'Connection checks every 30 seconds',
        'Scheduled speed tests compared with the paid plan',
        'Outage log with a download for provider tickets',
        'Email alerts',
        'Charts drawn in SVG'
      ],
      progress: 'Private, because it was made for an office network. Network details are covered in these screenshots.',
      visibility: 'private'
    },
    {
      id: 'p-heart', name: 'Heart Anatomy AR', slug: 'heart-anatomy-ar', featured: 0,
      description: 'An AR lesson on heart anatomy, with a step-by-step guide to circulation.',
      longDescription: [
        'An AR learning prototype. Scan a printed QR card and a 3D heart appears on your desk. The site walks through how blood moves in seven steps and explains the chambers, vessels and valves.'
      ],
      category: 'AR learning', projectType: 'capstone', collections: ['web', '3d'], year: 2026, status: 'Prototype',
      technologies: ['React', 'Vite', 'Three.js', 'WebGL', 'AR', '3D visualization', 'Vercel'],
      alsoUses: ['model-viewer', 'AR Quick Look'],
      screenshots: [
        desk('heart-anatomy-ar/circulation', 'Diagram of blood flowing between the lungs, the heart and the body', 'The circulation guide'),
        desk('heart-anatomy-ar/anatomy', 'Cards describing the four chambers of the heart', 'Notes on each structure'),
        desk('heart-anatomy-ar/card', 'Page with a printable QR card that opens the heart in AR', 'The QR card')
      ],
      tone: { bg: '#0A1428', ink: '#E8EEFA', accent: '#6FA2F8' },
      githubUrl: null, demoUrl: 'https://heart-anatomy-ar.vercel.app', demoLabel: 'Open the live demo',
      updatedAt: null,
      role: 'Capstone prototype.',
      problem: 'A flat diagram makes it hard to picture where each part of the heart sits and which way the blood goes.',
      features: [
        'Circulation guide in seven steps',
        'Notes on the chambers, great vessels and valves',
        'A QR card that opens the heart in AR',
        'Printable card'
      ],
      progress: 'A prototype. The 3D model on the live site did not load when I last checked it in December 2026. The circulation guide and anatomy notes work.',
      visibility: 'private'
    },
    {
      id: 'p-lowtide', name: 'Low Tide', slug: 'low-tide', featured: 0,
      description: 'A storefront for a small Cebu streetwear drop.',
      longDescription: [
        'A single-page store for Low Tide, a limited streetwear brand from Cebu. The red horse campaign image opens the page, followed by the first drop, product pages, a cart drawer and a lookbook.'
      ],
      category: 'Storefront', projectType: 'personal', collections: ['web', 'creative'], year: 2026, status: 'Live',
      technologies: ['HTML', 'CSS', 'JavaScript', 'Vercel', 'GitHub'],
      alsoUses: [],
      screenshots: [
        desk('low-tide/home', 'Low Tide front page with a man walking beside a red horse', 'The front page'),
        desk('low-tide/catalog', 'Low Tide catalogue with three printed shirts', 'New arrivals'),
        desk('low-tide/product', 'Low Tide product page for the Red Line Tee', 'A product page'),
        desk('low-tide/lookbook', 'Low Tide lookbook images with the red horse', 'The lookbook')
      ],
      tone: { bg: '#FDEFD9', ink: '#2A1512', accent: '#B9201F' },
      githubUrl: GH + 'low-tide', demoUrl: 'https://low-tide-zeta.vercel.app', demoLabel: 'Visit the store',
      updatedAt: '2026-11-07T03:50:07Z',
      role: 'Design and development.',
      features: [
        'Catalogue with filters and sorting',
        'Product pages with an image slider and sizes',
        'Cart drawer and quick add',
        'Lookbook'
      ],
      progress: 'Live as a demo. The cart runs in the browser and does not take real orders.',
      visibility: 'public'
    },
    {
      id: 'p-nova', name: 'Nova', slug: 'nova', featured: 0,
      description: 'My own AI coding assistant, running on my PC.',
      longDescription: [
        'Nova answers questions and can read and edit my code projects. It runs on my own computer, and I can open it from my phone when I am away from the desk.'
      ],
      category: 'AI tool', projectType: 'personal', collections: ['web', 'ai'], year: 2026, status: null,
      technologies: ['Node.js', 'SQLite', 'Docker', 'Tailscale'],
      alsoUses: [],
      screenshots: [
        shot('nova/chat', 'desktop', 960, 600, 'Nova start screen asking what we are building', 'The start screen')
      ],
      tone: { bg: '#F1EDE6', ink: '#1D1A17', accent: '#A8431F' },
      githubUrl: null, demoUrl: null, demoLabel: null,
      updatedAt: null,
      role: 'Development, for my own use.',
      features: ['Reads and edits my code projects', 'Remembers past chats', 'Reachable from my phone'],
      progress: 'Private, because it has access to my own files.',
      visibility: 'private'
    },
    {
      id: 'p-aichat', name: 'My AI Chat', slug: 'my-ai-chat', featured: 0,
      description: 'A personal chat app that can switch AI models mid-conversation.',
      longDescription: [
        'A chat app for my own use. I can change models in the middle of a conversation, upload a document and ask about it, or talk by voice. It remembers past conversations.'
      ],
      category: 'AI web app', projectType: 'personal', collections: ['web', 'ai'], year: 2026, status: 'Prototype',
      technologies: ['Next.js', 'React', 'TypeScript', 'Prisma', 'SQLite', 'Claude API', 'OpenAI API', 'Web Speech', 'ESLint', 'GitHub'],
      alsoUses: ['Groq'],
      screenshots: [
        desk('my-ai-chat/chat', 'My AI Chat empty conversation with buttons to switch between Claude, ChatGPT and Groq', 'An empty conversation, with the model switch at the top')
      ],
      tone: { bg: '#E9E9E6', ink: '#151517', accent: '#4A4950' },
      githubUrl: GH + 'edonlano-my-ai-chat', demoUrl: null, demoLabel: null,
      updatedAt: '2026-08-02T08:00:08Z',
      role: 'Development.',
      features: ['Switch models mid-chat', 'Ask about uploaded documents', 'Voice in and out', 'Saved conversations'],
      progress: 'The code is public. There is no live demo, because it needs private API keys.',
      visibility: 'public'
    },
    {
      id: 'p-store', name: 'Mobile Store CRUD', slug: 'mobile-store', featured: 0,
      description: 'An inventory dashboard for a phone store.',
      longDescription: [
        'A school project for managing the stock of a phone store. You can add, edit, search and delete items, and the page keeps totals for stock and inventory value.'
      ],
      category: 'School project', projectType: 'school', collections: ['web'], year: 2026, status: null,
      technologies: ['Node.js', 'Express', 'MongoDB', 'HTML', 'CSS', 'JavaScript', 'REST APIs'],
      alsoUses: [],
      screenshots: [
        shot('mobile-store/home', 'desktop', 960, 490, 'Mobile Store front page reading What’s on the shelf today', 'The front page'),
        shot('mobile-store/stock', 'desktop', 960, 480, 'Mobile Store stock list with prices, quantities and edit buttons', 'The stock list')
      ],
      tone: { bg: '#FDF1DC', ink: '#1C1715', accent: '#A81B26' },
      githubUrl: null, demoUrl: null, demoLabel: null,
      updatedAt: null,
      role: 'School project.',
      features: ['Add, edit and delete items', 'Search and filter the stock list', 'Stock and inventory value totals'],
      visibility: 'private'
    }
  ];
  projects.forEach(p => { p.coverImage = p.screenshots[0] || null; });

  window.PORTFOLIO = {
    person: {
      name: 'Joelito Laurente',
      headline: 'IT student, aspiring UI/UX designer and software engineer',
      email: 'joelitolaurente7@gmail.com',
      github: 'https://github.com/123jols',
      photo: 'assets/me.webp',
      location: 'Cebu, Philippines',
      timeZone: 'Asia/Manila',
      school: 'ACLC College of Mandaue',
      program: 'Information Technology',
      availability: 'Open to internships',
      about: "I'm Joelito, a 21-year-old IT student and intern who's still learning. Curiosity keeps pulling me toward new ideas, and I learn the most when I build the thing.",
      interests: ['Interface design', 'Interactive 3D', 'Maps and transit', 'Computer vision'],
      goals: "I'm working toward becoming a UI/UX designer or a software engineer, one project at a time.",
      resumeUrl: 'assets/Joelito-Laurente-Resume.pdf' // public copy, without a phone number
    },
    projects,
    experience: [
      { when: '2026', title: 'IT Intern', org: 'BAI Philippines', text: 'Built a self-hosted network monitor with my team: connection checks every 30 seconds, speed tests, outage logs for provider tickets and email alerts.', projects: ['bai-network-monitor'] },
      { when: '2026', title: 'Capstone Developer', org: 'SignBridge', text: 'Worked on a Filipino Sign Language to text prototype that reads hand signs through the camera, with live captions and two-phone chat.', projects: ['signbridge'] },
      { when: 'Present', title: 'Information Technology', org: 'ACLC College of Mandaue', text: 'Learning by building mobile apps, AI tools, AR and web projects alongside my studies.', projects: [] }
    ],
    collections: [
      { id: 'web', name: 'Web Applications' },
      { id: 'mobile', name: 'Mobile Applications' },
      { id: 'ai', name: 'AI and Machine Learning' },
      { id: 'creative', name: 'Creative Experiments' },
      { id: '3d', name: '3D and AR' },
      { id: 'team', name: 'Team Projects' }
    ]
  };
})();
