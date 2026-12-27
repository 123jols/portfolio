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
      technologies: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Three.js', 'WebGL', '3D visualization', 'Supabase', 'PostgreSQL', 'Claude API', 'GitHub'],
      alsoUses: ['React Three Fiber', 'Zustand', 'Transformers.js'],
      screenshots: [],
      tone: { bg: '#EFEDE8', ink: '#1B1A18', accent: '#7A5F48' },
      githubUrl: GH + 'FORME', demoUrl: 'https://123jols.github.io/FORME/', demoLabel: 'Open the live version',
      updatedAt: '2026-12-26T10:32:28Z',
      focus: 'Improving the customizable 3D mannequins and digital clothing.',
      role: 'Solo project. I design and build it.',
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
      screenshots: [],
      tone: { bg: '#ECEAF2', ink: '#17151F', accent: '#5F4FC4' },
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
        'Can be tried without an account'
      ],
      progress: 'A working prototype. Messages and friends need an account, and translating does not.',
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
      technologies: ['React', 'Vite', 'Leaflet', 'MapLibre', 'OpenStreetMap', 'Supabase', 'Gemini API', 'Capacitor', 'PWA', 'Cloudflare', 'Vercel'],
      alsoUses: [],
      screenshots: [],
      tone: { bg: '#E1ECE4', ink: '#0E2A1B', accent: '#12663C' },
      githubUrl: null, demoUrl: 'https://transitgo-ashy.vercel.app', demoLabel: 'Open the live app',
      updatedAt: null,
      role: 'Solo project. I designed and built it.',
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
      screenshots: [],
      tone: { bg: '#0F3440', ink: '#F2ECDD', accent: '#E0665C' },
      githubUrl: GH + 'JYN', demoUrl: 'https://123jols.github.io/JYN/', demoLabel: 'Visit the storefront',
      updatedAt: '2026-12-26T17:44:26Z',
      focus: 'Developing a streetwear shopping experience.',
      role: 'Solo project. I design and build it.',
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
      description: 'A browser music player with artists, full-screen video and timed lyrics.',
      longDescription: [
        'Afterglow starts by asking who you want to listen to, then opens a player built around the cover art. It has timed lyrics, a queue and full-screen video.',
        'It comes with five original instrumental demos and a video for Midnight Drive. You can add your own music, which stays in your browser.'
      ],
      category: 'Music player', projectType: 'personal', collections: ['web', 'creative'], year: 2026, status: 'In development',
      technologies: ['HTML', 'CSS', 'JavaScript', 'Node.js', 'GitHub'],
      alsoUses: [],
      screenshots: [],
      tone: { bg: '#1A0B0F', ink: '#F7E9E4', accent: '#F08A72' },
      githubUrl: GH + 'afterglow', demoUrl: 'https://123jols.github.io/afterglow/', demoLabel: 'Open the player',
      updatedAt: '2026-12-26T09:15:50Z',
      focus: 'Building an interactive music and video player.',
      role: 'Solo project. I design and build it.',
      problem: 'I wanted a player for my own files that feels like putting a record on.',
      approach: 'The artwork sets the mood of the whole screen. No framework and no packages, so it opens from a single HTML file.',
      features: [
        'Pick an artist first, then their music',
        'Timed lyrics and a queue',
        'Full-screen video and a focus mode',
        'Import your own audio, covers and video',
        'Five original demo tracks included'
      ],
      progress: 'In development. No commercial music is bundled. The bigger artist pages only list songs and link to outside services.',
      visibility: 'public'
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
      screenshots: [],
      tone: { bg: '#F1603F', ink: '#171B3C', accent: '#171B3C' },
      githubUrl: GH + 'Liloan', demoUrl: 'https://123jols.github.io/Liloan/', demoLabel: 'Visit the site',
      updatedAt: '2026-12-22T15:45:51Z',
      focus: 'Exploring the culture of Liloan through digital stamps.',
      role: 'Solo project. I researched, designed and built it.',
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
      category: 'Internship tool', projectType: 'internship', collections: ['web', 'team'], year: 2026, status: 'Complete',
      technologies: ['Node.js', 'Python', 'JavaScript', 'REST APIs', 'SVG', 'PowerShell'],
      alsoUses: [],
      screenshots: [],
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
      progress: 'Private, because it was made for an office network. Network names are blurred in these screenshots.',
      visibility: 'private'
    },
    {
      id: 'p-heart', name: 'Heart Anatomy AR', slug: 'heart-anatomy-ar', featured: 0,
      description: 'A 3D heart for learning anatomy, with a step-by-step guide to circulation.',
      longDescription: [
        'An AR learning prototype. Scan a printed QR card and a 3D heart appears on your desk. The site walks through how blood moves in seven steps and explains the chambers, vessels and valves.'
      ],
      category: 'AR learning', projectType: 'personal', collections: ['web', '3d'], year: 2026, status: 'Prototype',
      technologies: ['React', 'Vite', 'Three.js', 'WebGL', 'AR', '3D visualization', 'Vercel'],
      alsoUses: ['model-viewer', 'AR Quick Look'],
      screenshots: [],
      tone: { bg: '#0A1428', ink: '#E8EEFA', accent: '#6FA2F8' },
      githubUrl: null, demoUrl: 'https://heart-anatomy-ar.vercel.app', demoLabel: 'Open the live demo',
      updatedAt: null,
      role: 'Solo project.',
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
      screenshots: [],
      tone: { bg: '#FDEFD9', ink: '#2A1512', accent: '#B9201F' },
      githubUrl: GH + 'low-tide', demoUrl: 'https://low-tide-zeta.vercel.app', demoLabel: 'Visit the store',
      updatedAt: '2026-11-07T03:50:07Z',
      role: 'Solo project. I designed and built it.',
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
      category: 'AI tool', projectType: 'personal', collections: ['web', 'ai'], year: 2026, status: 'In development',
      technologies: ['Node.js', 'SQLite', 'Docker', 'Tailscale'],
      alsoUses: [],
      screenshots: [],
      tone: { bg: '#F1EDE6', ink: '#1D1A17', accent: '#A8431F' },
      githubUrl: null, demoUrl: null, demoLabel: null,
      updatedAt: null,
      role: 'Solo project, for my own use.',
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
      technologies: ['Next.js', 'React', 'TypeScript', 'Prisma', 'SQLite', 'Claude API', 'OpenAI API', 'Web Speech', 'GitHub'],
      alsoUses: ['Groq'],
      screenshots: [],
      tone: { bg: '#E9E9E6', ink: '#151517', accent: '#4A4950' },
      githubUrl: GH + 'edonlano-my-ai-chat', demoUrl: null, demoLabel: null,
      updatedAt: '2026-08-02T08:00:08Z',
      role: 'Solo project.',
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
      category: 'School project', projectType: 'school', collections: ['web'], year: 2026, status: 'Complete',
      technologies: ['Node.js', 'Express', 'MongoDB', 'HTML', 'CSS', 'JavaScript', 'REST APIs'],
      alsoUses: [],
      screenshots: [],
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
      resumeUrl: null // add a path such as 'assets/resume.pdf' and the résumé link appears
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
