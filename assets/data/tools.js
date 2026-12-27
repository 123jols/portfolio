// SKELETON: the content engineer replaces this file.
window.TOOLS = {
  categories: [{ id: 'frontend', name: 'Frontend and Interfaces', tools: [{ name: 'React', icon: 'assets/icons/react.svg', core: true, color: '#149ECA' }, { name: 'Three.js', icon: 'assets/icons/three-js.svg', core: true, color: '#111113' }] }],
  usedIn: name => window.PORTFOLIO.projects.filter(p => p.technologies.includes(name))
};
