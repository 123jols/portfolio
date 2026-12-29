// Live Lyrics, the stage: draws the background and the words of the current song on the graphics card.
// The song's position decides everything about the words, so pausing, seeking, buffering and another speed need no special care.
//
// const live = AG.live.create(host, { source, back, safe, focus, quality, onstate })   fills `host`
//   source()  { time, playing, waiting?, duration, rate?, levels? }   levels: the real loudness, or null when the sound may not be read
//   safe()    the part of the screen where lyrics must stay: { x, y, w, h, fill? } in pixels, or null for all of it
//   titles: false  no title before the first line     cover: false  no artwork     reason: false  no sentence, in the picture for a song without words
// live.song({ id, title, artist, lines, colors, image, duration, reason }): new lines for the same id are taken over in the middle of the song.
//   Without lines the stage shows the artwork, the title, the artist and `reason`, one plain sentence, moving softly with the sound.
//  live.back('cloth' | null, {image, focus, grade}), live.start(), live.stop(), live.still(time), live.hush(true | false), live.destroy()
(() => {
  'use strict';
  const AG = window.AG = window.AG || {}, P = AG.plan, { clamp, mix, spin, themes } = P;
  const base = new URL('../assets/', document.currentScript?.src || location.href).href;
  const files = { base, silk: base + 'silk.webp' };

  // ---------- what the listener chose, kept on this device ----------
  const DEFAULTS = { theme: 'velvet', type: 'theme', anim: 'theme', intensity: 1, size: 1, palette: 'theme', bright: 1, motion: 1, grain: .5, shadow: 1, calm: 'auto', quality: 'auto' };
  const KEY = 'ag:live', heard = new Set(); let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window */ }
  const right = (k, v) => k === 'theme' ? !!themes[v] : typeof v === typeof DEFAULTS[k] && (typeof v !== 'number' || isFinite(v));
  const prefs = {
    all: () => { const out = { ...DEFAULTS }; for (const k in saved) if (k in DEFAULTS && right(k, saved[k])) out[k] = saved[k]; return out; }, get: k => prefs.all()[k], defaults: DEFAULTS,
    set(k, v) { if (!right(k, v)) return; saved = { ...saved, [k]: v }; keep(); }, reset() { saved = {}; keep(); }, on(fn) { heard.add(fn); return () => heard.delete(fn); }
  };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* full or private: it lasts for this visit */ } tellAll(); }, tellAll = () => { for (const fn of heard) fn(prefs.all()); };
  addEventListener('storage', e => { if (e.key !== KEY) return; try { saved = JSON.parse(e.newValue) || {}; } catch { saved = {}; } tellAll(); });
  const reduced = matchMedia('(prefers-reduced-motion:reduce)'), calmNow = p => p.calm === 'on' || p.calm === 'auto' && (reduced.matches || !!files.less?.()); // files.less: the page's own setting for less motion

  // ---------- colour ----------
  const rgb = h => { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }, blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, light = c => linear(c[0]) * .2126 + linear(c[1]) * .7152 + linear(c[2]) * .0722, contrast = (a, b) => (Math.max(light(a), light(b)) + .05) / (Math.min(light(a), light(b)) + .05), luma = c => c[0] * .3 + c[1] * .55 + c[2] * .15;
  const vivid = c => Math.max(...c) - Math.min(...c);
  // The colours of the cover take the place of the theme's own, at the same brightness, so what was readable stays readable.
  function tinted(own, want) { const l = luma(own); let c = want.map(v => v); for (let i = 0; i < 6; i++) { const k = l / Math.max(.02, luma(c)); c = c.map(v => clamp(v * k)); } const s = vivid(own); return blend([l, l, l], c, clamp(.45 + s * .7)); }
  function palette(theme, colors, on) {
    const own = theme.colors.map(rgb); if (!on || !colors?.length) return own; const c = colors.map(rgb).sort((a, b) => vivid(b) - vivid(a)); return [tinted(own[0], c[0]), tinted(own[1], c[1] || c[0]), tinted(own[2], c[2] || c[0]), tinted(own[3], c[0])];
  }
  const readable = (ink, ground, least = 4.5) => { let c = ink; const to = light(ground) > .25 ? [.05, .03, .04] : [1, .98, .95]; for (let i = 0; i < 10 && contrast(c, ground) < least; i++) c = blend(c, to, .25); return c; };

  // ---------- fonts and measuring ----------
  const FACES = { archivo: [['archivo.woff2', { weight: '100 900', stretch: '62% 125%' }]], bodoni: [['bodoni.woff2', { weight: '400 900' }], ['bodoni-italic.woff2', { weight: '400 900', style: 'italic' }]], serif: [['serif.woff2', {}], ['serif-italic.woff2', { style: 'italic' }]], dm: [['dm.woff2', { weight: '100 1000' }]] }, asked = {};
  let arrived = 0; // how many font files have come in: letters drawn before that are drawn again
  const font = f => asked[f] ||= Promise.all(FACES[f].map(([file, o]) => { const face = new FontFace('AG ' + f, `url("${files.base}${file}")`, o); document.fonts.add(face); return face.load().then(() => { arrived++; }).catch(() => { /* the fallback serif or sans is used */ }); }));
  const REST = { archivo: 'Impact, "Arial Narrow", sans-serif', bodoni: 'Didot, "Times New Roman", serif', serif: '"Times New Roman", serif', dm: 'system-ui, sans-serif' };
  const css = (s, px, w = s.w) => `${s.it ? 'italic ' : ''}${Math.round(w)} ${s.st ? s.st + ' ' : ''}${px}px "AG ${s.f}", ${REST[s.f]}`;
  const pad = document.createElement('canvas'), pen = pad.getContext('2d', { willReadFrequently: true, alpha: false }); let sizes = new Map();
  const id = s => `${s.f}|${s.w}|${s.st || ''}|${s.it ? 1 : 0}`;
  function ink(text, s, w) { pen.font = css(s, 200, w); const m = pen.measureText(text); return { l: m.actualBoundingBoxLeft / 200, r: m.actualBoundingBoxRight / 200, a: m.actualBoundingBoxAscent / 200, d: m.actualBoundingBoxDescent / 200, adv: m.width / 200 }; }
  function measure(text, s) { const key = id(s) + text; let m = sizes.get(key); if (!m) { const i = ink(text, s); m = { w: Math.max(.05, i.l + i.r), a: Math.max(.05, i.a), d: i.d, l: i.l }; if (sizes.size > 3000) sizes = new Map(); sizes.set(key, m); } return m; }

  // ---------- pictures ----------
  const loading = new Map();
  const image = src => { if (!loading.has(src)) { const p = new Promise((done, fail) => { const i = new Image(); if (/^https?:/.test(src) && new URL(src).origin !== location.origin) i.crossOrigin = 'anonymous'; i.onload = () => done(i); i.onerror = fail; i.src = src; }); loading.set(src, p); p.catch(() => loading.delete(src)); if (loading.size > 6) loading.delete(loading.keys().next().value); } return loading.get(src); };
  // Slope and height of a picture, read from its brightness.
  function relief(im) {
    const w = 384, h = Math.max(8, Math.round(384 * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data, n = w * h; let a = new Float32Array(n);
    for (let i = 0; i < n; i++) a[i] = Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) / 255; const src = a;
    const blur = (s, r) => { for (let k = 0; k < 3; k++) for (const across of [1, 0]) { const d = new Float32Array(n), L = across ? w : h, R = across ? h : w, st = across ? 1 : w, sr = across ? w : 1; for (let j = 0; j < R; j++) { const at = i => s[clamp(i, 0, L - 1) * st + j * sr]; let sum = 0; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < L; i++) { d[i * st + j * sr] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } } s = d; } return s; };
    const near = blur(src, 2), far = blur(src, 7); a = near.map((v, i) => v * .6 + far[i] * .4); let top = .02; for (const v of a) if (v > top) top = v; const out = new Uint8Array(n * 4), at = (x, y) => a[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; out[i] = clamp(.5 + (at(x + 2, y) - at(x - 2, y)) / top * 2.1) * 255; out[i + 1] = clamp(.5 + (at(x, y + 2) - at(x, y - 2)) / top * 2.1) * 255; out[i + 2] = at(x, y) / top * 255; out[i + 3] = 255; }
    return { w, h, px: out };
  }

  // ---------- shaders ----------
  const FLAT = '#version 300 es\nin vec2 q;out vec2 v;void main(){v=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0,1);}';
  const MIX = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D now,was;uniform float xf,bright,cap;
void main(){vec2 u=vec2(v.x,1.-v.y);vec3 c=texture(now,u).rgb;if(xf<1.)c=mix(texture(was,u).rgb,c,xf);c*=bright;float l=dot(c,vec3(.3,.59,.11));if(l>cap)c*=(cap+(l-cap)*.25)/l;o=vec4(c,1);}`; // cap: highlights stay below what light words need to be read
  const WORDV = `#version 300 es
in vec2 q;out vec2 v;uniform vec3 X,Y,O;uniform vec4 view;uniform vec2 mid;
void main(){v=q*.5+.5;vec3 p=O+X*q.x*.5+Y*q.y*.5;float w=1.-p.z/view.z;gl_Position=vec4((p.x+mid.x*w)*2./view.x,-(p.y+mid.y*w)*2./view.y,0.,w);}`;
  const WORDF = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D tx,sc;uniform vec4 cell,span;uniform vec2 px,mv,drop,wipe,sing;uniform vec3 c0,c1,c2;uniform float wait,emb,elod,al,lev,lod,push,lit,sha,shl,metal,t,part;
float cov(vec2 q,float l){vec2 b=step(vec2(0),q)*step(q,vec2(1));return textureLod(tx,cell.xy+q*cell.zw,l).r*b.x*b.y;}
float soft(vec2 q,float l,vec2 e){if(l<1.2)return cov(q,l);vec2 r=e*exp2(l)*.62;return .28*cov(q,l)+.18*(cov(q+r*vec2(.9,.3),l)+cov(q+r*vec2(-.3,.9),l)+cov(q-r*vec2(.9,.3),l)+cov(q-r*vec2(-.3,.9),l));}
void main(){
  vec2 s=gl_FragCoord.xy*px;vec4 b=texture(sc,s);float h=b.a;vec2 e=1./(vec2(textureSize(tx,0))*cell.zw),q=v;
  vec2 g=vec2(texture(sc,s+vec2(px.x*11.,0)).a-texture(sc,s-vec2(px.x*11.,0)).a,texture(sc,s+vec2(0,px.y*11.)).a-texture(sc,s-vec2(0,px.y*11.)).a)*.35;q+=vec2(-g.x,g.y)*push;
  vec2 dx=dFdx(v)/e,dy=dFdy(v)/e;float own=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))-.35),l=max(own,lod),a;
  if(dot(mv,mv)>1e-6){a=0.;for(int i=0;i<9;i++)a+=soft(q+mv*(float(i)/8.-.5),l,e);a/=9.;}else a=soft(q,l,e);
  float along=span.x+v.x*span.y,show=1.,edge=1.,lip=0.;
  if(lev<1.9){float d=lev-h-along*.32,w=max(.03,fwidth(d)*.9),near=1.-smoothstep(1.15,1.62,lev);show=smoothstep(-w,w,d);lip=smoothstep(-.13,-.01,d)*(1.-show)*near; // the fold that lies over the word: its lip, and the shadow it throws on the letters
    float over=0.;for(int i=1;i<5;i++)over=max(over,(texture(sc,s+px*vec2(-3.4,5.2)*float(i)).a+along*.32-lev)*(1.-float(i)*.13));edge=1.-near*max(.5*exp(-max(d,0.)*15.),.66*smoothstep(-.02,.16,over));}
  if(wipe.x<1.){float x=wipe.y>.5?1.-along:along;show*=smoothstep(0.,.14,wipe.x*1.16-x);}
  float shade=0.;if(sha>0.&&part!=1.)shade=soft(q-drop,shl,e)*sha*smoothstep(-.1,.2,lev-h-along*.32);
  if(part==0.&&sha>0.)shade=max(shade,0.);
  a*=show*al;if(part==2.)a=0.;
  vec3 c=mix(c0,c1,smoothstep(.15,.95,v.y));float near=dot(b.rgb,vec3(.5,.35,.15));c*=mix(1.,.8+.55*near,lit);c=mix(c,c*(.72+b.rgb*1.3),lit*.35);c*=edge;
  if(sing.y>0.){float ahead=smoothstep(-.06,.16,along-sing.x);a*=1.-.18*ahead*sing.y*wait;c=mix(c,c2,exp(-pow((along-sing.x)/.13,2.))*.6*sing.y);} // while it is sung, light runs through the word
  if(metal>0.){vec2 r=e*5.;vec2 n=vec2(cov(q+vec2(r.x,0),2.6)-cov(q-vec2(r.x,0),2.6),cov(q+vec2(0,r.y),2.6)-cov(q-vec2(0,r.y),2.6));float y=q.y*.9-n.y*.34+n.x*.16+.05*sin(t*.4+along*3.)+along*.12;
    float m=.5+.5*smoothstep(.2,.34,y)-.86*smoothstep(.46,.53,y)*(1.-smoothstep(.56,.74,y))-.18*smoothstep(.8,1.,y);m+=.5*exp(-pow((along-mod(t*.09,1.6)+.3+y*.2)/.09,2.));c=mix(c,mix(c0*.2,c0*1.06,clamp(m,0.,1.)),metal);}
  vec3 up=vec3(0);if(emb>0.&&part!=2.){ // before it comes out, the word presses against the cloth from behind
    vec2 r=e*exp2(elod)*.9;float gx=soft(q+vec2(r.x,0),elod,e)-soft(q-vec2(r.x,0),elod,e),gy=soft(q+vec2(0,r.y),elod,e)-soft(q-vec2(0,r.y),elod,e),l=(gx*.5+gy)*emb*(1.-show),body=soft(q,elod,e)*emb*(1.-show);
    up=(b.rgb*1.5+vec3(.1,.02,.026))*max(l,0.)+b.rgb*body*.2+(b.rgb*1.5+c2*.05)*lip*cov(q,max(own,1.))*.8;shade=max(shade,max(-l,0.)*.95);}
  o=vec4(c*a+up*al*(1.-a),a+shade*al*(1.-a));}`;
  // The artwork: a rounded picture with a soft shadow, light in its own colours, and slow rings in the cloth around it that follow the sound.
  const ARTF = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D art,sc;uniform vec2 px,crop;uniform vec3 halo,edge;uniform float al,big,t,e,bass,lift,dark;
float box(vec2 p,float r){vec2 d=abs(p)-.5+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){vec2 p=(v-.5)*big;float d=box(p,.05),w=fwidth(d)+.0005,in1=smoothstep(w,-w,d);float h=texture(sc,gl_FragCoord.xy*px).a,out1=max(d,0.);
  float far=smoothstep(big*.5-.5,.0,out1);float sh=dark*exp(-max(box(p-vec2(.012,.045+.02*lift),.07),0.)*(13.-4.*lift))*far;
  float glow=exp(-out1*5.)*(.10+.20*e+.10*bass)*far,ring=0.;for(int i=0;i<3;i++){float k=fract(t*.045+float(i)/3.),r=k*(big*.5-.56);ring+=exp(-pow((out1-r-.03*(h-.5))/(.006+.012*k),2.))*(1.-k)*smoothstep(0.,.14,k);}ring*=(.05+.34*e)*far;
  vec3 c=texture(art,(p)*crop+.5,-.3).rgb;float g=dot(p,vec2(.8,.6))-(fract(t*.05)*3.2-1.6);c+=.10*exp(-g*g*16.)*(1.-c);c=mix(c,edge,.16*smoothstep(-.007,-.001,d));
  vec3 l=halo*glow+edge*ring;float a=max(sh,(glow+ring)*.35);o=vec4(mix(l,c,in1),mix(a,1.,in1))*al;}`;
  const GRAIN = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform float k,t;float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
void main(){float n=h(floor(gl_FragCoord.xy)*.0131+fract(t*vec2(.71,.37)))-.5;o=vec4(vec3(step(0.,n)),abs(n)*k);}`;

  // ---------- how a word stands at a moment ----------
  const out4 = x => 1 - (1 - x) ** 4, out3 = x => 1 - (1 - x) ** 3, soft = x => x * x * (3 - 2 * x), in3 = x => x * x * x;
  function pose(it, sc, s, delay, I, still, H) {
    const p = clamp((s - it.t0 - delay * it.dur * .55) / (it.dur * (1 - (delay ? .35 : 0)))), q = clamp((s - sc.leave) / sc.outFor), z = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, a: 1, lev: 2, lod: 0, wipe: 1, side: 0, thin: 0, push: 0, emb: 0 };
    if (still) { z.a = soft(p) * (1 - soft(q)); return z; } const u = out4(p), v = soft(p), n = 1 - u, m = 1 - v, d = it.dir;
    const move = it.move; if (move === 'silk') { z.lev = p >= 1 ? 2 : mix(-.3, 1.62, v * .55 + p * .45); z.y = n * it.h * .16; z.sx = 1 - n * .1 * I; z.lod = m * 1.2; z.push = m * .12; z.a = Math.min(1, p * 7); z.emb = soft(clamp(p * 5)) * (1 - soft(clamp((p - .5) * 2.4))); }
    else if (move === 'grow') { z.sx = z.sy = 1 - n * .42 * I; z.a = soft(Math.min(1, p * 2.4)); z.lod = m * 2.4; z.thin = n; }
    else if (move === 'stretch') { if (d > 0) { z.sx = 1 - n * .72; z.x = -n * it.w * .36; } else { z.sy = 1 - n * .8; z.y = n * it.h * .4; } z.a = Math.min(1, p * 9); z.thin = n; }
    else if (move === 'letters') { z.y = n * it.h * .7 * I; z.rx = -n * 1.25; z.a = soft(Math.min(1, p * 2.2)); }
    else if (move === 'blur') { z.lod = m * 5; z.a = soft(Math.min(1, p * 1.5)); z.z = -n * H * .16 * I; }
    else if (move === 'slide') { z.x = d * n * sc.F * .34 * I; z.a = Math.min(1, p * 5); }
    else if (move === 'near') { z.z = n * sc.F * .5 * I; z.a = soft(Math.min(1, p * 2)); z.lod = m * 3; }
    else if (move === 'far') { z.z = -n * sc.F * 1.5 * I; z.a = soft(Math.min(1, p * 2)); z.lod = m * 2; }
    else if (move === 'turn') { z.ry = d * n * 1.35; z.x = -d * n * it.w * .2; z.a = soft(Math.min(1, p * 2.4)); }
    else if (move === 'wipe') { z.wipe = p >= 1 ? 1 : soft(p) * .6 + p * .4; z.y = n * it.h * .06; z.side = 0; }
    else z.a = v;
    const run = clamp((s - it.t0) / Math.max(1, sc.leave - it.t0)); if (it.role === 'hero') { const k = 1 + .035 * run * I; z.sx *= k; z.sy *= k; } else if (it.role === 'weak') z.x += it.dir * run * it.size * .1 * I; else if (it.role === 'decor') { z.x -= it.dir * (run - .5) * it.size * .5 * I; z.a *= .5; }
    if (q > 0) { const o = sc.out, w = soft(q), e = in3(q); if (o === 'silk') { if (it.role !== 'decor') z.lev = Math.min(z.lev, mix(1.62, -.35, q * .6 + w * .4)); z.y -= e * it.h * .1; z.lod = Math.max(z.lod, w * 1.6); z.push = w * .12; z.emb = Math.max(z.emb, soft(clamp(q * 2.4)) * (1 - soft(clamp((q - .6) * 2.6)))); z.a *= 1 - clamp((q - .8) * 5); } else { z.a *= o === 'slide' || o === 'stretch' ? 1 - clamp((q - .55) * 2.3) : 1 - w; if (o === 'blur') { z.lod = Math.max(z.lod, w * 5); z.y -= e * it.size * .08; } else if (o === 'sink') { z.z -= e * sc.F * .6; z.lod = Math.max(z.lod, w * 3); } else if (o === 'pass') { z.z += e * sc.F * .55 * I; z.lod = Math.max(z.lod, w * 3); } else if (o === 'lift') { z.y -= e * it.size * .5; z.lod = Math.max(z.lod, w * 3); } else if (o === 'wipe') { z.wipe = Math.min(z.wipe, 1 - w); z.side = 1; z.a = 1; } else if (o === 'slide') z.x -= it.dir * e * sc.F * .3 * I; else if (o === 'stretch') z.sy *= 1 - e * .85; } }
    return z;
  }

  // ---------- one stage ----------
  function create(host, o = {}) {
    const el = document.createElement('div'); el.className = 'live-stage'; el.setAttribute('aria-hidden', 'true'); host.append(el);
    const can = document.createElement('canvas'), gl = can.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: o.power || 'default', failIfMajorPerformanceCaveat: false }); if (!gl) return plain(el, o); el.append(can);
    const programs = new Map(), texs = new Map(), unit = { TX: 0, SC: 1, IMG: 2, FORM: 3, WAS: 4 }; let W = 1, H = 1, D = 1, dead = false, lost = false, bytes = 0;
    function program(key, vs, fs) {
      if (programs.has(key)) return programs.get(key); const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const why = gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(p); if (!gl.isContextLost()) throw Error(`Live Lyrics shader ${key}: ${why}`); }
      const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } const it = { p, u }; programs.set(key, it); return it;
    }
    const use = pr => { gl.useProgram(pr.p); return pr.u; };
    let quad, boards = []; const art = { src: undefined, want: null, t: null, a: 1, busy: null }, pic = { src: null, img: null, form: null, ratio: 1.6, focus: [.5, .5], has: 0 };
    function setup() { programs.clear(); texs.clear(); bytes = 0; quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); boards = [board(), board()]; pic.src = null; art.src = undefined; art.want = null; pic.has = 0; pic.img = pixel(); pic.form = pixel(); }
    const bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
    function texture(filter = gl.LINEAR) { const t = gl.createTexture(); bind(unit.TX, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
    const pixel = () => { const t = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 10, 12, 255])); return t; };
    const board = () => ({ t: texture(), f: gl.createFramebuffer(), w: 0, h: 0 });
    function shape(b, w, h) { if (b.w === w && b.h === h) return; bind(unit.TX, b.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); b.w = w; b.h = h; }

    // ---------- type to textures ----------
    let frameNo = 0, drawnWith = 0; const LIMIT = 56e6;
    function raster(text, s, px, letters, weight = s.w) {
      px = Math.max(14, Math.min(900, Math.ceil(px / 8) * 8)); const key = `${id(s)}|${s.line ? 'o' : ''}|${letters ? 'l' : ''}|${px}|${weight}|${text}`; let tx = texs.get(key); if (tx) { tx.used = frameNo; return tx; }
      const parts = letters ? [...text] : [text], box = ink(text, s, weight), room = s.line ? .06 : letters ? .12 : .2; let cells = [], full = 0;
      const lay = () => { full = 0; cells = []; const gap = Math.ceil(px * room) + 2; let done = ''; for (const ch of parts) { const i = parts.length === 1 ? box : ink(ch, s, weight), from = parts.length === 1 ? 0 : ink(done + ch, s, weight).adv - i.adv; done += ch; const w = Math.max(1, Math.ceil((i.l + i.r) * px)) + gap * 2; cells.push({ at: full, w, from, i, gap, blank: !ch.trim() }); full += w; } return gap; };
      let gap = lay(); if (full > 3000) { px = Math.max(12, Math.floor(px * 3000 / full)); gap = lay(); } const h = Math.ceil((box.a + box.d) * px) + gap * 2; if (pad.width < full || pad.height < h) { pad.width = Math.max(pad.width, full); pad.height = Math.max(pad.height, h); }
      const c = document.createElement('canvas'); c.width = full; c.height = h; const g = c.getContext('2d', { willReadFrequently: true, alpha: false }); g.fillStyle = '#000'; g.fillRect(0, 0, full, h); g.fillStyle = g.strokeStyle = '#fff'; g.font = css(s, px, weight); g.textBaseline = 'alphabetic'; g.lineWidth = s.line ? Math.max(1.2, px * .008) : s.f === 'bodoni' ? Math.max(.9, px * .0085) : px * .005; g.lineJoin = 'round'; // display hairlines are too fine for a moving background
      const even = s.f === 'dm'; if (even) g.font = css(s, 200, weight); // this family draws small sizes wider than it was measured, so it is always drawn at the measured size and scaled
      cells.forEach((k, n) => { const x = k.at + gap + k.i.l * px, y = gap + box.a * px; if (even) { g.save(); g.translate(x, y); g.scale(px / 200, px / 200); g.lineWidth *= 200 / px; s.line ? g.strokeText(parts[n], 0, 0) : g.fillText(parts[n], 0, 0); g.restore(); } else if (s.line) g.strokeText(parts[n], x, y); else { g.fillText(parts[n], x, y); if (s.f === 'bodoni' || s.f === 'serif') g.strokeText(parts[n], x, y); } });
      const t = texture(gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); const center = (box.r - box.l) / 2, wide = box.l + box.r;
      tx = { t, w: full, h, px, used: frameNo, size: full * h * 1.34, ink: wide, cells: cells.map(k => ({ cell: [k.at / full, 0, k.w / full, 1], w: k.w / px, h: h / px, x: k.from + (k.i.r - k.i.l) / 2 - center, y: 0, from: (k.from - k.i.l + box.l - gap / px) / wide, of: k.w / px / wide })) };
      bytes += tx.size; texs.set(key, tx); if (bytes > LIMIT) for (const [k, x] of [...texs].sort((a, b) => a[1].used - b[1].used)) { if (bytes < LIMIT * .7 || x.used > frameNo - 30) break; gl.deleteTexture(x.t); bytes -= x.size; texs.delete(k); } return tx;
    }

    // ---------- state ----------
    let look = prefs.all(), song = { id: '', lines: [] }, next_ = song, plan = P.plan(song, look), scenes = new Map(), over = null, colors = null, aimed = null, inkNow = null, xf = 1, dip = 1, dipTo = 1, quiet = false, pending = null, vt = 40, speed = 0, est = 0, raw = -1, seen = 0, raf = 0, last = 0, on = false, step = 0, slowFor = 0, count = 0, odd = false, settle = 0, openings_ = [], cueNo = -9, fontsReady = false, cursor = { x: 0, y: 0, px: 0, py: 0 };
    const S = { e: 0, bass: 0, mid: 0, hi: 0, hit: 0 }, still = () => calmNow(look), weak = () => look.quality === 'low';
    const theme = () => plan.theme, back = () => over?.name || theme().back;
    const view = () => ({ w: W, h: H, safe: o.safe?.() || null });
    function goal() { // the colours everything moves towards
      const c = palette(theme(), song.colors, look.palette === 'artwork' || back() === 'album'); if (back() === 'album') { const a = (song.colors || theme().colors).map(rgb); c[0] = blend(a[0], [0, 0, 0], .18); c[1] = blend(a[1] || a[0], [0, 0, 0], .45); c[2] = blend(a[2] || a[0], [0, 0, 0], .25); c[3] = blend(a[0], [.02, .015, .025], .9); }
      if (theme().tint && look.palette !== 'artwork' && back() === theme().back && song.colors?.length) { const a = palette(theme(), song.colors, true); for (let i = 0; i < 4; i++) c[i] = blend(c[i], a[i], theme().tint); }
      const bg = back() === theme().back && !theme().light ? blend(c[3], c[1], .5) : back() === 'album' || !theme().light || back() !== theme().back ? blend(c[3], c[1], .5) : c[3], dark = light(bg) < .2, own = rgb(theme().ink), alt = [1, .97, .93]; c.push(readable(dark && theme().light ? alt : own, bg, 7), readable(dark && theme().light ? blend(c[2], alt, .4) : look.palette === 'artwork' ? c[2] : rgb(theme().accent), bg, 4.5)); return c;
    }
    async function fonts() { const t = theme().type, need = new Set(['hero', 'soft', 'small'].map(k => t[k].f)); if (look.type !== 'theme') need.add('bodoni').add('dm').add('serif').add('archivo'); const mine = plan; fontsReady = false; await Promise.all([...need].map(font)); if (dead) return; if (drawnWith !== arrived) { drawnWith = arrived; for (const x of texs.values()) gl.deleteTexture(x.t); texs.clear(); bytes = 0; sizes = new Map(); scenes.clear(); } if (mine !== plan) return; sizes = new Map(); scenes.clear(); fontsReady = true; wake(900); }
    function picture() { // which image the background needs
      const name = back(), src = over?.image || (name === 'cloth' ? files.silk : name === 'photo' || name === 'album' ? song.image : null); pic.focus = (over?.image ? over.focus : name === 'photo' ? song.focus : null) || [.5, .5]; if (!src) { pic.has = 0; pic.src = null; return Promise.resolve(); } if (pic.src === src) return pic.busy || Promise.resolve(); pic.src = src;
      return pic.busy = image(src).then(im => {
        if (dead || lost || pic.src !== src) return; const most = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 2048); let from = im; if (im.naturalWidth > most) { from = document.createElement('canvas'); from.width = most; from.height = Math.round(most * im.naturalHeight / im.naturalWidth); from.getContext('2d').drawImage(im, 0, 0, from.width, from.height); }
        const r = relief(im); if (pic.has) turn(); gl.deleteTexture(pic.img); gl.deleteTexture(pic.form); pic.img = texture(gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, from); gl.generateMipmap(gl.TEXTURE_2D); pic.form = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, r.w, r.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, r.px); pic.ratio = im.naturalWidth / im.naturalHeight; pic.has = 1; wake(1500);
      }).catch(() => { if (pic.src === src) { pic.has = 0; } });
    }
    const turn = () => { if (still() && !on) return; boards.reverse(); boards[0].w = 0; xf = 0; }; // the last picture fades into the next one
    function rebuild(now) { plan = P.plan(song, look); openings_ = openings(); scenes.clear(); cueNo = -9; aimed = goal(); if (!colors || now) colors = aimed.map(c => c.slice()); picture(); cover(); fonts(); }
    function change(fn, fade) { if (!on || still() || !fade) { fn(); rebuild(!on); redraw(); return; } const before = pending; pending = () => { before?.(); fn(); }; dipTo = 0; wake(2500); }
    function apply() { const f = pending; pending = null; if (!f) return; const was = back(), seed = plan.seed; f(); if (was !== back() || seed !== `${song.id || ''}|${song.title || ''}`) turn(); rebuild(false); dipTo = quiet ? 0 : 1; o.onlook?.(); }

    // ---------- the phrases ----------
    // Where there are no words: before the first line, in very long breaks, after the last line, and in songs without any. The song itself is shown then.
    function openings() { const c = plan.cues, out = []; if (!song.title) return out; if (!c.length) return [[-3, 1e7]]; /* there at once, also while the song still loads */ if (o.titles === false) return out; if (c[0].from > 3.2) out.push([.3, c[0].from - .75]); for (let i = 0; i < c.length; i++) { const a = c[i].to + 2.6, b = c[i + 1] ? c[i + 1].from - 1 : song.duration || 0; if (b - a > (c[i + 1] ? 9 : 5)) out.push([a, c[i + 1] ? b : 1e7]); } return out; }
    const withArt = () => o.cover !== false && !!song.image && art.src !== null;
    function wrap(text, st, most) { // balanced lines, and how wide each word is, for a size of 1
      const words = P.RTL.test(text) ? [text] : text.split(/\s+/).filter(Boolean), gap = .3, ws = words.map(w => measure(w, st).w), total = ws.reduce((a, b) => a + b + gap, -gap), out = [];
      for (let n = 1; n <= Math.min(most, words.length); n++) { const lines = [[]]; let run = 0; words.forEach((w, i) => { if (run && run + ws[i] / 2 > total / n && lines.length < n) { lines.push([]); run = 0; } lines[lines.length - 1].push(i); run += ws[i] + gap; }); const wide = lines.map(l => l.reduce((a, i) => a + ws[i] + gap, -gap)); out.push({ lines, wide, w: Math.max(...wide), words, ws, gap }); } return out;
    }
    function ambient(from, to, n) {
      const v = view(), room = v.safe?.w > 60 && v.safe.h > 40 ? v.safe : { x: 0, y: 0, w: W, h: H }, th = theme(), T = th.type, F = H * 1.5 + W * .25, w = room.w * Math.min(.92, room.fill || .9), h = room.h * .9, items = [], pic = withArt(), tall = w < h * 1.12, base = T.hero.up ? { ...T.hero, up: false, w: Math.min(T.hero.w, 620) } : T.hero, line = { ...T.small, up: false }, under = T.soft.it ? { ...T.soft, up: false } : line, scale = clamp(look.size, .6, 1.16);
      let side = !pic ? 0 : tall ? Math.min(w * .74, h * .52) : Math.min(h * (h < 260 ? .86 : .64), w * .36); const gap = tall ? Math.max(14, h * .045) : Math.max(16, w * .05), tw = tall || !pic ? w : w - side - gap, th0 = tall && pic ? h - side - gap : h, reason = o.reason === false ? '' : song.reason || '';
      const small = clamp(Math.min(tw, th0 * 1.8) * .036, 13, 21) * Math.min(1, scale), notes = reason && th0 > 90 ? wrap(reason, line, 3).find(x => x.w * small <= tw * .98) || wrap(reason, line, 4).pop() : null, nh = notes ? notes.lines.length * small * 1.35 + small * 1.5 : 0, name = song.title.trim(), cap = Math.min(th0 * .3, pic ? side * .36 : 1e9, tw * .24) * scale;
      let best = null; for (const x of wrap(name, base, th0 < 130 ? 2 : 4)) { const size = Math.min(cap, tw / x.w, Math.max(16, (th0 - nh) * .74) / (x.lines.length * 1.08 + .7)); if (!best || size > best.size * 1.05) best = { ...x, size }; }
      const z = best.size, lh = z * 1.08, a = song.artist ? wrap(song.artist, under, 1)[0] : null, as = a ? Math.min(Math.max(15, z * .44), tw / a.w) : 0, all = best.lines.length * lh + (a ? as * 1.5 : 0) + nh, mid = tall || !pic, full = pic ? tall ? side + gap + all : side : all, textW = Math.max(best.w * z, a ? a.w * as : 0, notes ? notes.w * small : 0);
      const left = mid ? 0 : -(side + gap + Math.min(textW, tw)) / 2 + side + gap; let y = tall && pic ? -full / 2 + side + gap : -all / 2, k = 0;
      const put = (x, st, size, more, step) => { x.lines.forEach((l, i) => { const whole = !more.slow, row = whole ? [l.map(j => x.words[j]).join(' ')] : l.map(j => x.words[j]); let at = mid ? -(whole ? measure(row[0], st).w : x.wide[i]) * size / 2 : left; for (const word of row) { const m = measure(word, st); items.push({ text: word, style: st, size, x: at + m.w * size / 2, y: y + size * .8 + (m.d - m.a) * size / 2, z: 0, rx: 0, ry: 0, rz: 0, w: m.w * size, h: (m.a + m.d) * size, role: 'strong', move: 'blur', t0: from + .25 + k * .1, dur: 1.5, dir: 1, n: k++, ...more }); at += (m.w + x.gap) * size; } y += size * step; }); };
      put(best, base, z, { move: th.moves.hero.silk ? 'silk' : 'blur', slow: true }, 1.08); if (a) { y += as * .25; put(a, under, as, { em: true }, 1.25); } if (notes) { y += small * 1.1; put(notes, line, small, { dim: .82, slow: true }, 1.35); }
      const cue = { n: -1 - n, from, to, kind: 'ambient', ground: th.grounds?.[0], was: th.grounds?.[0] }; return { cue, items, group: { rx: 0, ry: 0, rz: 0, z: 0 }, F, cam: { x: 0, y: 0, z: 0, spin: 0 }, cx: room.x + room.w / 2 - W / 2, cy: room.y + room.h / 2 - H / 2, start: from, leave: to - .7, gone: to, outFor: .7, out: th.out.silk ? 'silk' : 'blur', kind: 'ambient', ambient: true, art: pic ? { side, x: mid ? 0 : left - gap - side / 2, y: tall ? -full / 2 + side / 2 : 0, t0: from } : null, ink: cue.ground ? cue.ground[1] : th.ink, accent: cue.ground ? cue.ground[2] : th.accent };
    }
    function cover() { // the artwork of this song, or nothing
      const src = o.cover === false || o.titles === false && song.lines?.length ? null : song.image; if (!src || art.src === src || art.want === src) return art.busy || Promise.resolve(); art.want = src; if (art.src === null) art.src = undefined;
      return art.busy = image(src).then(im => { if (dead || lost || art.want !== src) return; const n = Math.min(1024, im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'), m = Math.min(im.naturalWidth, im.naturalHeight); c.width = c.height = Math.max(1, n); c.getContext('2d').drawImage(im, (im.naturalWidth - m) / 2, (im.naturalHeight - m) / 2, m, m, 0, 0, n, n); gl.deleteTexture(art.t); art.t = texture(gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); art.src = src; art.a = on && !still() ? 0 : 1; scenes.clear(); redraw(); wake(1200); }).catch(() => { if (art.want === src) { art.src = null; scenes.clear(); redraw(); } });
    }
    function drawArt(sc, s) {
      const a = sc.art; if (!a || !art.src || art.src !== song.image) return; const calm = still(), p = clamp((s - a.t0) / 1.5), q = clamp((s - sc.leave) / sc.outFor), al = soft(p) * (1 - soft(q)) * dip * art.a; if (al < .003) return; const big = 2.3, I = look.intensity, u = use(program('art', WORDV, ARTF)), k = a.side * (calm ? 1 : (1 + .014 * S.bass * I + .006 * S.hit * I) * mix(.94, 1, out4(p)) * (1 - .04 * in3(q))), ry = calm ? 0 : (.075 * Math.sin(vt * .21) + cursor.px * .07) * I, rx = calm ? 0 : (.04 * Math.sin(vt * .17 + 1) - cursor.py * .05) * I, y = a.y + (calm ? 0 : Math.sin(vt * .3) * a.side * .008);
      bind(unit.TX, art.t); gl.uniform1i(u.art, unit.TX); gl.uniform1i(u.sc, unit.SC); gl.uniform2f(u.px, 1 / can.width, 1 / can.height); gl.uniform2f(u.crop, 1, 1); gl.uniform4f(u.view, W, H, sc.F, 0); gl.uniform2f(u.mid, sc.cx, sc.cy); gl.uniform3fv(u.X, spin([k * big, 0, 0], rx, ry, 0)); gl.uniform3fv(u.Y, spin([0, k * big, 0], rx, ry, 0)); gl.uniform3f(u.O, a.x, y, 0); const light = theme().light || theme().flat, own = (song.colors || [])[0];
      gl.uniform3fv(u.halo, light ? [0, 0, 0] : own ? rgb(own) : colors[0]); gl.uniform3fv(u.edge, light ? colors[4] : blend(colors[2], [1, 1, 1], .3)); for (const [n, v] of [['al', al], ['big', big], ['dark', light ? .3 : .62], ['t', calm ? 3 : vt], ['e', calm ? .2 : S.e * Math.min(1.2, I)], ['bass', calm ? 0 : S.bass], ['lift', calm ? .5 : S.e]]) gl.uniform1f(u[n], v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const sceneOf = i => { let s = scenes.get(i); if (!s) { s = P.compose(plan, plan.cues[i], view(), measure, look); if (scenes.size > 8) scenes.delete(scenes.keys().next().value); scenes.set(i, s); } return s; };
    function showing(s) { const list = [], n = P.at(plan.cues, s + .5); for (let i = Math.max(0, n - 2); i <= n; i++) if (plan.cues[i]) { const c = sceneOf(i); if (s >= c.start && s < c.gone) list.push(c); } openings_.forEach(([a, b], i) => { if (s < a || s >= b) return; const key = 't' + i; let c = scenes.get(key); if (!c) scenes.set(key, c = ambient(a, b, i)); list.push(c); }); return list; }

    // ---------- drawing ----------
    const place = (it, sc, z, cell, unitW, s) => { // where a word (or one letter of it) stands: two edges and a middle, in space
      const k = it.size * unitW, lx = cell.x * k, w = cell.w * k * z.sx, h = cell.h * it.size * z.sy; let X, Y, M;
      if (it.arc) { const th = it.rz + lx / it.arc, R = it.arc, cy = it.y + Math.cos(it.rz) * R; X = spin([w, 0, 0], z.rx, z.ry, th); Y = spin([0, h, 0], z.rx, z.ry, th); M = [Math.sin(th) * (R - z.y) + z.x, cy - Math.cos(th) * (R - z.y), it.z + z.z]; }
      else if (it.ring) { const th = it.ry + lx / it.ring + z.x / it.ring + sc.cam.spin * (still() ? 0 : clamp((s - sc.start) / Math.max(2, sc.gone - sc.start)) * 1.7 - .85); X = spin([w, 0, 0], z.rx, th, 0); Y = spin([0, h, 0], z.rx, th, 0); M = [Math.sin(th) * it.ring, it.y + z.y, Math.cos(th) * it.ring - it.ring + z.z]; }
      else { const rx = it.rx, ry = it.ry + z.ry, rz = it.rz + z.rz; X = spin(spin([w, 0, 0], z.rx, 0, 0), rx, ry, rz); Y = spin(spin([0, h, 0], z.rx, 0, 0), rx, ry, rz); M = spin([lx * z.sx, 0, 0], rx, ry, rz); M = [M[0] + it.x + z.x, M[1] + it.y + z.y, M[2] + it.z + z.z]; }
      const g = sc.group; X = spin(X, g.rx, g.ry, g.rz); Y = spin(Y, g.rx, g.ry, g.rz); M = spin(M, g.rx, g.ry, g.rz); M[2] += g.z || 0; return [X, Y, M];
    };
    function camera(v, sc, s) { if (still()) return v; if (sc.ambient) { const k = look.intensity, ry = (cursor.px * .05 + .022 * Math.sin(vt * .13)) * k, rx = (.014 * Math.sin(vt * .11 + 2) - cursor.py * .03) * k; for (let i = 0; i < 3; i++) v[i] = spin(v[i], rx, ry, 0); return v; } const c = sc.cam, k = look.intensity, run = (s - sc.start) / Math.max(1.5, sc.gone - sc.start) - .5, ry = (c.x * run * 1.6 + cursor.px * .05) * k, rx = (c.y * run - cursor.py * .035) * k; for (let i = 0; i < 3; i++) v[i] = spin(v[i], rx, ry, 0); v[2][2] += c.z * run * sc.F * k; return v; }
    const onScreen = (m, F) => { const w = Math.max(.1, 1 - m[2] / F); return [m[0] / w, m[1] / w]; };
    function words(sc, s, u) {
      const calm = still(), I = look.intensity, th = theme(), flat = !!sc.cue.ground && back() === 'planes', dark = back() !== th.back; const c0 = flat ? rgb(sc.ink) : colors[4], ca = flat ? rgb(sc.accent) : colors[5]; gl.uniform4f(u.view, W, H, sc.F, 0); gl.uniform2f(u.mid, sc.cx, sc.cy); const beat = calm ? 0 : S.hit * .012 * I;
      const list = [...sc.items].sort((a, b) => (b.role === 'decor') - (a.role === 'decor') || a.z - b.z);
      for (const it of list) {
        if (s < it.t0) continue; const letters = (it.arc || it.ring || it.move === 'letters') && !calm && P.LATIN.test(it.text) || !!(it.arc || it.ring), live = it.role === 'hero' && /archivo|bodoni/.test(it.style.f) && !weak() && !letters, z0 = pose(it, sc, s, 0, I, calm, H); let wt = it.style.w; if (live && z0.thin > .02) wt = Math.round(mix(it.style.w, 300, z0.thin * .9) / 60) * 60;
        const moving = wt !== it.style.w, tx = raster(it.text, it.style, it.size * D * (moving ? .5 : 1.04), letters, wt), unitW = it.w / it.size / tx.ink; bind(unit.TX, tx.t); const n = tx.cells.length, decor = it.role === 'decor', warm = it.role === 'weak' || it.em || decor;
        const c = flat ? (it.role === 'weak' || it.em ? ca : c0) : warm ? ca : c0; gl.uniform3fv(u.c0, c); gl.uniform3fv(u.c1, flat || th.light ? c : blend(c, colors[2], it.role === 'hero' ? .3 : .12)); gl.uniform1f(u.metal, th.metal && it.role === 'hero' && !decor ? .92 : 0); gl.uniform1f(u.lit, decor ? .6 : th.lit * (dark ? .4 : 1));
        gl.uniform3fv(u.c2, flat || th.light ? ca : blend(colors[2], [1, 1, 1], warm ? .75 : .35)); let glow = 0, sung = 1; if (it.slow && !calm) { sung = clamp((vt * .055 % 1) * 2.4 - .5 - it.n * .12, -.3, 1.3) ; glow = .55 * soft(clamp((s - it.t0 - it.dur) / 2)); } else if (it.till && !calm) { sung = clamp((s - it.at) / Math.max(.12, it.till - it.at)); glow = clamp((s - it.at + .12) / .2) * (1 - soft(clamp((s - it.till) / .45))); } gl.uniform2f(u.sing, sung * 1.12, glow); gl.uniform1f(u.wait, it.slow ? 0 : 1); gl.uniform1f(u.elod, clamp(Math.log2(tx.px * .02), 1.2, 4));
        const sha = decor ? 0 : th.shadow * look.shadow * (dark && !th.shadow ? .6 : 1), passes = n > 1 && sha > .02 ? [2, 1] : [0];
        for (const pass of passes) { gl.uniform1f(u.part, pass); tx.cells.forEach((cell, j) => {
          const z = n > 1 ? pose(it, sc, s, n > 1 ? j / (n - 1) : 0, I, calm, H) : z0; if (z.a <= .003 || z.lev < -.3 || z.wipe <= 0) return; z.sx *= 1 + beat * (it.role === 'hero' ? 1 : 0); z.sy *= 1 + beat * (it.role === 'hero' ? 1 : 0);
          const v = camera(place(it, sc, z, cell, unitW, s), sc, s), [X, Y, M] = v; if (1 - (M[2] + Math.abs(X[2]) / 2 + Math.abs(Y[2]) / 2) / sc.F < .07) return; let mx = 0, my = 0;
          if (!calm && step < 2 && !weak() && (z.x || z.z || z.y || z.sx < .98)) { const b = pose(it, sc, s - .022, n > 1 ? j / (n - 1) : 0, I, calm, H), w = camera(place(it, sc, b, cell, unitW, s - .022), sc, s - .022), p = onScreen(M, sc.F), q = onScreen(w[2], sc.F), lx = Math.hypot(...X) || 1, ly = Math.hypot(...Y) || 1, dx = p[0] - q[0], dy = p[1] - q[1]; mx = clamp((dx * X[0] + dy * X[1]) / lx / lx * .9 + (X[0] - w[0][0]) / lx * .3, -.3, .3); my = clamp((dx * Y[0] + dy * Y[1]) / ly / ly * .9, -.3, .3); if (Math.abs(mx) + Math.abs(my) < .004) mx = my = 0; }
          let lev = z.lev; if (decor) lev = Math.min(lev, .78); const far = decor ? 1.2 : clamp(-M[2] / sc.F * 1.5, 0, 2) * (z.z < -1 ? 0 : 1);
          gl.uniform3fv(u.X, X); gl.uniform3fv(u.Y, Y); gl.uniform3fv(u.O, M); gl.uniform4fv(u.cell, cell.cell); gl.uniform4f(u.span, cell.from, cell.of, 0, 0); gl.uniform2f(u.mv, mx, my); gl.uniform2f(u.wipe, z.wipe, z.side); gl.uniform1f(u.al, z.a * dip * (it.dim || 1) * (decor ? th.light || flat ? .3 : .42 : 1)); gl.uniform1f(u.lev, lev); gl.uniform1f(u.lod, Math.max(z.lod + Math.log2(Math.max(1, tx.px / 260)) * (z.lod > .2 ? 1 : 0), far)); gl.uniform1f(u.push, z.push); gl.uniform1f(u.emb, calm ? 0 : z.emb * ({ cloth: 1, chrome: .8, album: .5, own: .5 }[back()] || .25));
          const off = .02 + .045 * soft(clamp((z.lev - .7) / .9)); gl.uniform2f(u.drop, off * .55 / (cell.w * unitW), off / cell.h); gl.uniform1f(u.sha, sha * (it.role === 'hero' ? .85 : 1)); gl.uniform1f(u.shl, clamp(Math.log2(tx.px * .06), 1, 5.4) + .4); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }); }
      }
    }
    function warm(s) { // the next phrase is prepared one word at a time, so nothing stutters when it arrives
      const n = P.at(plan.cues, s + .5) + 1; if (!plan.cues[n] || plan.cues[n].from - s > 5) return; const sc = sceneOf(n); for (const it of sc.items) { const l = !!(it.arc || it.ring || it.move === 'letters' && P.LATIN.test(it.text)), before = texs.size; raster(it.text, it.style, it.size * D * 1.04, l); if (texs.size !== before) return; }
    }
    function paint(s, dt) {
      frameNo++; const th = theme(), calm = still(), list = fontsReady && dip > 0 ? showing(s) : []; const cue = [...list].reverse().find(c => c.cue.n >= 0 || c.cue.ground) || null, sm = step > 2 ? .34 : step > 1 ? .42 : step ? .5 : weak() ? .4 : .62, flatBg = th.flat && back() === th.back, bw = Math.max(2, Math.round(W * D * (flatBg ? 1 : sm / Math.max(1, D * .75)))), bh = Math.max(2, Math.round(H * D * (flatBg ? 1 : sm / Math.max(1, D * .75))));
      shape(boards[0], bw, bh); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, boards[0].f); gl.viewport(0, 0, bw, bh); const name = back(), u = use(program('place-' + name, FLAT, AG.places.source(name))); bind(unit.IMG, pic.img); bind(unit.FORM, pic.form); const r = W / H, wide = pic.ratio;
      const seedN = P.hash(plan.seed || 'x') % 1000 / 100; for (const [k, v] of [['img', unit.IMG], ['form', unit.FORM]]) gl.uniform1i(u[k], v); gl.uniform2f(u.crop, Math.min(1, r / wide), Math.min(1, wide / r)); gl.uniform2f(u.at, pic.focus[0], pic.focus[1]); gl.uniform2f(u.par, calm ? 0 : cursor.px, calm ? 0 : cursor.py);
      for (const [k, v] of [['asp', r], ['t', vt], ['e', calm ? .35 : S.e], ['bass', calm ? 0 : S.bass * look.intensity], ['mid', S.mid], ['hi', S.hi], ['hit', calm ? 0 : S.hit * look.intensity], ['mot', calm ? 0 : look.motion], ['grade', over?.grade ?? 1], ['has', pic.has], ['seed', seedN]]) gl.uniform1f(u[k], v); ['A', 'B', 'C', 'D'].forEach((k, i) => gl.uniform3fv(u[k], colors[i]));
      if (th.flat) { const n = P.at(plan.cues, s), c = plan.cues[n], b = plan.cues[n - 1], g = th.grounds, first = [.2, .75, .3, .2]; gl.uniform4fv(u.q0, b ? b.shape : first); gl.uniform4fv(u.q1, c ? c.shape : first); gl.uniform1f(u.ck, c ? calm ? 1 : out3(clamp((s - c.from + .32) / Math.min(.75, (c.to - c.from) * .5))) : 1); if (g) { const now = c?.ground || g[0], was = c?.was || g[0]; gl.uniform3fv(u.G0, rgb(was[0])); gl.uniform3fv(u.G1, rgb(now[0])); gl.uniform3fv(u.S0, rgb(was[3])); gl.uniform3fv(u.S1, rgb(now[3])); } }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, can.width, can.height); let m = use(program('mix', FLAT, MIX)); bind(unit.SC, boards[0].t); bind(unit.WAS, boards[1].t); gl.uniform1i(m.now, unit.SC); gl.uniform1i(m.was, unit.WAS); gl.uniform1f(m.xf, soft(xf)); gl.uniform1f(m.bright, look.bright * (o.dim?.() ?? 1)); gl.uniform1f(m.cap, (th.light || th.flat) && back() === th.back ? 9 : .44); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (list.length) { const w = use(program('word', WORDV, WORDF)); gl.uniform1i(w.tx, unit.TX); gl.uniform1i(w.sc, unit.SC); gl.uniform2f(w.px, 1 / can.width, 1 / can.height); gl.uniform1f(w.t, vt); for (const sc of list) { if (sc.art) { drawArt(sc, s); gl.useProgram(program('word', WORDV, WORDF).p); } words(sc, s, w); } }
      if (look.grain > .01) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); m = use(program('grain', FLAT, GRAIN)); gl.uniform1f(m.k, look.grain * (th.light ? .13 : .16)); gl.uniform1f(m.t, calm ? 1 : Math.floor(vt * 14) % 97 + 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      const now = list.length ? list[list.length - 1].cue.n : -9; if (now !== cueNo) { cueNo = now; o.oncue?.(plan.cues[now] || null); } return list;
    }

    // ---------- time ----------
    function clock(now, dt) { const c = o.source(), r = c.time || 0; if (r !== raw) { raw = r; seen = now; } const go = c.playing && !c.waiting ? (c.rate || 1) : 0, to = raw + go * Math.min(1.1, (now - seen) / 1000); est += dt * go; if (Math.abs(to - est) > .32 || !go) est = to; else est += (to - est) * Math.min(1, dt * 5); return c; }
    // Loudness that is really heard where that is allowed; elsewhere a swell from the moments the words begin.
    function hear(c, s, dt) { let l = c.playing ? c.levels : null; if (!l) { const n = P.at(plan.cues, s), q = plan.cues[n]; let k = 0; if (q && c.playing) { let at = q.from; for (const w of q.tokens) if (w.time != null && w.time <= s) at = w.time; k = Math.exp(-Math.max(0, s - at) * 1.6); } l = { energy: c.playing ? .35 + .3 * k : 0, bass: .2 * k + (c.playing ? .15 : 0), mid: .3 * k, treble: .2, hit: 0 }; } const f = (k, v, a) => { S[k] += ((v || 0) - S[k]) * (1 - Math.exp(-dt / a)); }; f('e', l.energy, .5); f('bass', l.bass, .28); f('mid', l.mid, .4); f('hi', l.treble, .4); f('hit', l.hit, l.hit > S.hit ? .04 : .22); }
    const moving = now => speed > .004 || xf < 1 || dip !== dipTo || pending || settle > now;
    const wake = (ms = 0) => { settle = Math.max(settle, performance.now() + ms); if (on && !raf && !dead && !lost && !document.hidden) { last = performance.now(); count = slowFor = 0; raf = requestAnimationFrame(frame); } };
    function frame(now) {
      raf = 0; if (dead || lost || !on || document.hidden) return; const real = now - last; if (step > 2) { odd = !odd; if (odd) { raf = requestAnimationFrame(frame); return; } } last = now; const dt = Math.min(.1, real / 1000), c = clock(now, dt), ap = k => 1 - Math.exp(-dt / k), calm = still();
      speed += ((c.playing ? 1 : 0) - speed) * ap(c.playing ? .5 : .9); if (speed < .004 && !c.playing) speed = 0; if (!calm) vt += dt * speed * (.55 + .6 * S.e) * look.motion * 1.5; hear(c, est, dt); if (art.a < 1) { art.a = Math.min(1, art.a + dt / .9); settle = Math.max(settle, now + 60); } if (xf < 1) xf = Math.min(1, xf + dt / 2.2); if (dip !== dipTo) { dip = dipTo > dip ? Math.min(1, dip + dt / .45) : Math.max(0, dip - dt / .24); } if (!dip && pending) apply();
      if (aimed) { let far = 0; colors = colors.map((x, i) => x.map((v, j) => { const d = aimed[i][j] - v; far = Math.max(far, Math.abs(d)); return v + d * ap(.9); })); if (far > .004) settle = Math.max(settle, now + 60); } cursor.px += (cursor.x - cursor.px) * ap(.5); cursor.py += (cursor.y - cursor.py) * ap(.5);
      paint(est, dt); if (c.playing) warm(est); measureSpeed(real); if (moving(now)) raf = requestAnimationFrame(frame);
    }
    function measureSpeed(real) { // too slow for a while: fewer pixels, then no motion blur, then half the frames
      if (look.quality === 'high') return; count++; slowFor += Math.min(real, 100); if (count < 70) return; const ms = slowFor / count / (step > 2 ? 2 : 1); count = slowFor = 0; if (ms > 23 && step < 3) { step++; resize(); }
    }
    function redraw() { if (dead || lost) return; if (on && !document.hidden) wake(200); else if (!on && raw >= 0) paint(est, 0); }
    function resize() { const r = el.getBoundingClientRect(), w = Math.round(el.clientWidth || r.width), h = Math.round(el.clientHeight || r.height); if (!w || !h) return; const d = Math.min(devicePixelRatio || 1, weak() || step > 1 ? 1 : step ? 1.25 : 1.75, Math.sqrt(4.2e6 / (w * h))); if (w === W && h === H && d === D && can.width === Math.round(w * d)) return; W = w; H = h; D = d; can.width = Math.round(w * d); can.height = Math.round(h * d); scenes.clear(); wake(300); if (!raf && on) paint(est, 0); }
    const point = e => { if (e.pointerType === 'touch') return; const r = el.getBoundingClientRect(); cursor.x = clamp((e.clientX - r.left) / (r.width || 1), 0, 1) * 2 - 1; cursor.y = clamp((e.clientY - r.top) / (r.height || 1), 0, 1) * 2 - 1; };
    const seenAgain = () => { if (!document.hidden) wake(200); }, watch = new ResizeObserver(() => resize()); watch.observe(el); document.addEventListener('visibilitychange', seenAgain); addEventListener('pointermove', point, { passive: true }); const motion = () => { rebuild(false); redraw(); }; reduced.addEventListener?.('change', motion);
    can.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; }); can.addEventListener('webglcontextrestored', () => { lost = false; setup(); can.width = 0; resize(); rebuild(true); wake(500); });
    const off = prefs.on(next => { const was = look; if (JSON.stringify(was) === JSON.stringify(next)) return; const big = ['theme', 'type', 'anim'].some(k => was[k] !== next[k]); if (!big) { look = next; if (was.size !== next.size) scenes.clear(); aimed = goal(); if (was.quality !== next.quality) { step = 0; resize(); } redraw(); wake(400); } else change(() => { look = next; }, true); if (!pending) o.onlook?.(); });
    setup(); resize(); rebuild(true);
    const api = {
      el, get theme() { return look.theme; }, get running() { return !!raf; }, get cue() { return plan.cues[cueNo] || null; }, get plan() { return plan; }, get tone() { return back() === theme().back ? theme().tone : .16; }, get ground() { const g = back() === theme().back && theme().grounds && (plan.cues[Math.max(0, cueNo)]?.ground || theme().grounds[0]); return g ? light(rgb(g[0])) : null; }, /* how bright it is behind this phrase, where that changes with every phrase */ ready: () => Promise.all([picture(), cover(), fonts()]),
      song(next, now) { const s = { id: '', title: '', artist: '', lines: [], ...next }, was = next_, same = s.id === was.id, words = s.lines === was.lines || !s.lines?.length && !was.lines?.length; next_ = s; if (same && words && s.image === was.image && String(s.colors) === String(was.colors) && s.title === was.title && s.artist === was.artist && s.duration === was.duration && s.reason === was.reason) return; if (same && words && s.lines?.length && s.title === was.title && s.image === was.image && String(s.colors) === String(was.colors) && !pending) { song = s; openings_ = openings(); return; } change(() => { song = s; }, !now && !!was.id && !(same && words)); },
      back(name, opt) { const next = name ? { name, ...opt } : null; if (JSON.stringify(next) === JSON.stringify(over)) return; change(() => { over = next; }, true); }, refit() { scenes.clear(); redraw(); wake(100); },
      hush(want) { quiet = !!want; dipTo = quiet || pending ? 0 : 1; if (!on) dip = dipTo; redraw(); wake(100); }, /* only the background lives on, without words */
      start() { if (dead) return; on = true; resize(); wake(400); }, stop() { on = false; cancelAnimationFrame(raf); raf = 0; }, wake,
      still(time, t = 40) { vt = t; est = raw = time; if (pending) apply(); dip = dipTo = quiet ? 0 : 1; xf = 1; colors = aimed.map(c => c.slice()); paint(time, 0); gl.finish(); return showing(time); }, state: () => ({ on, step, running: !!raf, bytes, time: est, cue: cueNo, w: can.width, h: can.height, lost }), scenes: showing,
      destroy() { dead = true; on = false; cancelAnimationFrame(raf); off(); watch.disconnect(); reduced.removeEventListener?.('change', motion); document.removeEventListener('visibilitychange', seenAgain); removeEventListener('pointermove', point); gl.getExtension('WEBGL_lose_context')?.loseContext(); el.remove(); }
    };
    return api;
  }

  // Without a graphics card: the same phrases, set in plain text on the theme's colours.
  function plain(el, o) {
    let look = prefs.all(), song = { lines: [] }, plan = P.plan(song, look), at = -9, timer = 0; const p = document.createElement('p'); el.classList.add('plain'); el.append(p);
    const dress = () => { plan = P.plan(song, look); const t = plan.theme, c = palette(t, song.colors, look.palette === 'artwork').map(x => `rgb(${x.map(v => Math.round(v * 255)).join(' ')})`), s = t.type.hero.up ? t.type.soft : t.type.hero; font(s.f); el.style.background = `radial-gradient(90% 80% at 40% 40%,${c[1]},${c[3]})`; p.style.cssText = `color:${t.ink};font-family:"AG ${s.f}",${REST[s.f]};font-style:${s.it ? 'italic' : 'normal'}`; at = -9; };
    const show = () => { const s = o.source().time || 0, n = P.at(plan.cues, s), c = plan.cues[n], live = c && s < c.to ? n : -1; if (live === at) return; at = live; p.textContent = c && live >= 0 ? c.text : plan.cues.length ? '' : [song.title, song.artist, o.reason === false ? '' : song.reason].filter(Boolean).join('\n'); const r = o.safe?.(); p.style.inset = r ? `${r.y}px auto auto ${r.x}px` : ''; if (r) { p.style.width = r.w + 'px'; p.style.height = r.h + 'px'; } p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); }; const off = prefs.on(n => { look = n; dress(); show(); }); dress();
    return { el, plain: true, get theme() { return look.theme; }, running: false, tone: .1, ready: async () => {}, song(s) { song = { lines: [], ...s }; dress(); show(); }, back() {}, refit: show, hush(on) { p.style.visibility = on ? 'hidden' : ''; }, start() { clearInterval(timer); timer = setInterval(show, 120); show(); }, stop() { clearInterval(timer); }, wake() {}, still() { show(); return []; }, scenes: () => [], state: () => ({ plain: true }), destroy() { clearInterval(timer); off(); el.remove(); } };
  }
  AG.live = { create, prefs, themes, files, font, calm: () => calmNow(prefs.all()) };
})();
