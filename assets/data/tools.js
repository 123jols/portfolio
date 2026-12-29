// Every tool in the "Tools I work with." index. Names must match `technologies` in projects.js exactly.
// core: shown before "View all tools". icon: single-colour SVG, sources in assets/icons/CREDITS.md. color: brand colour on hover.
window.TOOLS = {
  categories: [
    { id: 'frontend', name: 'Frontend and Interfaces', tools: [
      { name: 'HTML', icon: 'assets/icons/html.svg', core: false, color: '#E34F26' },
      { name: 'CSS', icon: 'assets/icons/css.svg', core: false, color: '#663399' },
      { name: 'JavaScript', icon: 'assets/icons/javascript.svg', core: true, color: '#F7DF1E' },
      { name: 'TypeScript', icon: 'assets/icons/typescript.svg', core: true, color: '#3178C6' },
      { name: 'React', icon: 'assets/icons/react.svg', core: true, color: '#61DAFB' },
      { name: 'Next.js', icon: 'assets/icons/next-js.svg', core: true, color: '#000000' },
      { name: 'Tailwind CSS', icon: 'assets/icons/tailwind-css.svg', core: false, color: '#06B6D4' },
      { name: 'Vite', icon: 'assets/icons/vite.svg', core: false, color: '#9135FF' },
      { name: 'GSAP', icon: 'assets/icons/gsap.svg', core: false, color: '#0AE448' },
      { name: 'ESLint', icon: 'assets/icons/eslint.svg', core: false, color: '#4B32C3' }
    ] },
    { id: 'backend', name: 'Backend and Data', tools: [
      { name: 'Node.js', icon: 'assets/icons/node-js.svg', core: true, color: '#5FA04E' },
      { name: 'Express', icon: 'assets/icons/express.svg', core: false, color: '#0A0A0A' },
      { name: 'Supabase', icon: 'assets/icons/supabase.svg', core: true, color: '#3FCF8E' },
      { name: 'PostgreSQL', icon: 'assets/icons/postgresql.svg', core: false, color: '#4169E1' },
      { name: 'MongoDB', icon: 'assets/icons/mongodb.svg', core: true, color: '#47A248' },
      { name: 'Prisma', icon: 'assets/icons/prisma.svg', core: false, color: '#2D3748' },
      { name: 'SQLite', icon: 'assets/icons/sqlite.svg', core: false, color: '#003B57' },
      { name: 'REST APIs', icon: 'assets/icons/rest-api.svg', core: false, color: '#C8102E' }
    ] },
    { id: 'ai', name: 'AI and Computer Vision', tools: [
      { name: 'Python', icon: 'assets/icons/python.svg', core: true, color: '#3776AB' },
      { name: 'TensorFlow', icon: 'assets/icons/tensorflow.svg', core: true, color: '#FF6F00' },
      { name: 'MediaPipe', icon: 'assets/icons/mediapipe.svg', core: true, color: '#0097A7' },
      { name: 'OpenCV', icon: 'assets/icons/opencv.svg', core: false, color: '#5C3EE8' },
      { name: 'scikit-learn', icon: 'assets/icons/scikit-learn.svg', core: false, color: '#F7931E' },
      { name: 'Gemini API', icon: 'assets/icons/google-gemini.svg', core: false, color: '#8E75B2' },
      { name: 'Claude API', icon: 'assets/icons/claude-api.svg', core: false, color: '#D97757' },
      { name: 'OpenAI API', icon: 'assets/icons/openai-api.svg', core: false, color: '#412991' },
      { name: 'AI agents', icon: 'assets/icons/ai-agents.svg', core: false, color: '#C8102E' }
    ] },
    { id: 'automation', name: 'Automation and CRM', tools: [
      { name: 'n8n', icon: 'assets/icons/n8n.svg', core: true, color: '#FF7F9C' },
      { name: 'GoHighLevel', icon: 'assets/icons/gohighlevel.svg', core: true, color: '#188BF6' }
    ] },
    { id: 'creative', name: 'Creative and Interactive', tools: [
      { name: 'Three.js', icon: 'assets/icons/three-js.svg', core: true, color: '#000000' },
      { name: 'WebGL', icon: 'assets/icons/webgl.svg', core: false, color: '#990000' },
      { name: 'AR', icon: 'assets/icons/ar-3d.svg', core: false, color: '#C8102E' },
      { name: 'SVG', icon: 'assets/icons/svg.svg', core: false, color: '#FFB13B' },
      { name: '3D visualization', icon: 'assets/icons/3d-visualization.svg', core: false, color: '#C8102E' }
    ] },
    { id: 'mobile', name: 'Mobile and Maps', tools: [
      { name: 'Capacitor', icon: 'assets/icons/capacitor.svg', core: false, color: '#119EFF' },
      { name: 'PWA', icon: 'assets/icons/pwa.svg', core: false, color: '#5A0FC8' },
      { name: 'Leaflet', icon: 'assets/icons/leaflet.svg', core: true, color: '#199900' },
      { name: 'MapLibre GL', icon: 'assets/icons/maplibre-gl.svg', core: false, color: '#396CB2' },
      { name: 'OpenStreetMap', icon: 'assets/icons/openstreetmap.svg', core: false, color: '#7EBC6F' },
      { name: 'PeerJS', icon: 'assets/icons/peerjs.svg', core: false, color: '#C8102E' },
      { name: 'Web Speech', icon: 'assets/icons/web-speech.svg', core: false, color: '#C8102E' }
    ] },
    { id: 'infra', name: 'Deployment and Infrastructure', tools: [
      { name: 'GitHub', icon: 'assets/icons/github.svg', core: false, color: '#181717' },
      { name: 'Vercel', icon: 'assets/icons/vercel.svg', core: true, color: '#000000' },
      { name: 'Docker', icon: 'assets/icons/docker.svg', core: false, color: '#6172FF' },
      { name: 'Cloudflare', icon: 'assets/icons/cloudflare.svg', core: false, color: '#F38020' },
      { name: 'AWS', icon: 'assets/icons/aws.svg', core: false, color: '#FF9900' },
      { name: 'Tailscale', icon: 'assets/icons/tailscale.svg', core: false, color: '#242424' },
      { name: 'PowerShell', icon: 'assets/icons/powershell.svg', core: false, color: '#5391FE' },
      { name: 'Network tools', icon: 'assets/icons/network-tools.svg', core: false, color: '#C8102E' },
      { name: 'Sentry', icon: 'assets/icons/sentry.svg', core: false, color: '#362D59' }
    ] }
  ],
  usedIn: name => window.PORTFOLIO.projects.filter(p => p.technologies.includes(name))
};
