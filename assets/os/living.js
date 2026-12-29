// The living desktop: light that moves over the real wallpaper while music plays, the visual modes, and the music video as wallpaper.
// One WebGL2 layer between #wall and the desktop draws the wallpaper again and lights it: the brightness of the picture is read as height, so light follows the folds of the silk.
// At strength 0 it is the untouched wallpaper, so everything arrives and leaves by moving one number. Without WebGL2 a few soft gradients take its place.
(() => {
  const { $, scr, root, calm, gentle, isPhone } = JOS, M = JOS.music, wallEl = $('#wall'), body = document.body, net = navigator.connection || {};
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), make = (tag, cls) => Object.assign(document.createElement(tag), { className: cls || '' }), still = () => calm() || gentle();
  const hex = c => { const m = /^#?([\da-f]{6})$/i.exec(c || ''), n = m ? parseInt(m[1], 16) : 0xF29B7C; return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = c => `rgb(${c.map(v => Math.round(clamp(v) * 255)).join(' ')})`;

  // ---------- scenes ----------
  // form: how deep the folds look. key: colour of the moving light, lit: its strength. duo: shadows and lights are pulled to lo and hi. glow: three soft colours at the edges.
  // tone: how bright the result is behind text (null: as bright as the wallpaper). dark: icon labels turn white.
  const BASE = { form: .3, move: 1, lit: .5, key: [1, .93, .86], lo: [0, 0, 0], hi: [1, 1, 1], duo: 0, sat: 1, expo: 1, soft: 0, vig: .12, glow: 0, a: [0, 0, 0], b: [0, 0, 0], c: [0, 0, 0] };
  const SCENES = {
    gentle: () => ({ key: mix([1, .95, .9], hex(M.track.tint), .3), glow: .12, a: hex(M.track.tint), b: hex(M.track.tint), c: hex((M.track.colors || [])[1] || M.track.tint) }),
    silk: () => ({ form: 1, lit: 1, key: [1, .74, .66], expo: .74, vig: .42, glow: .06, a: [.7, .05, .08], b: [.5, .02, .05], c: [.5, .04, .07] }),
    midnight: () => ({ form: .6, lit: 1.25, key: [.58, .76, 1], lo: [.003, .006, .016], hi: [.25, .42, .68], duo: .9, sat: .5, expo: .92, vig: .6, glow: .1, a: [.2, .36, .62], b: [.05, .12, .26], c: [.08, .18, .36] }),
    golden: () => ({ form: .6, lit: 1, key: [1, .74, .5], lo: [.075, .02, .014], hi: [1, .72, .5], duo: .62, sat: .95, expo: 1.06, vig: .46, glow: .42, a: [1, .6, .36], b: [.72, .24, .16], c: [.42, .14, .05] }),
    cherry: () => ({ form: .7, lit: 1.2, key: [1, .46, .48], lo: [.035, 0, .012], hi: [.74, .13, .21], duo: .74, sat: .8, expo: .78, vig: .62, glow: .2, a: [.6, .04, .13], b: [.3, 0, .07], c: [.45, .03, .09] }),
    dream: () => ({ form: .15, lit: .7, key: [.92, .92, 1], lo: [.105, .105, .165], hi: [.8, .8, .92], duo: .6, sat: .5, expo: 1.12, soft: .82, vig: .34, glow: .34, a: [.72, .72, .9], b: [.72, .5, .56], c: [.24, .3, .5] }),
    aura: () => { const c = (M.track.colors || []).map(hex), a = c[0] || hex(M.track.tint), b = c[1] || a, d = c[2] || b; return { form: .12, lit: .5, key: mix([1, 1, 1], a, .4), lo: mix(d, [0, 0, 0], .8), hi: mix(b, a, .3), duo: .82, sat: .7, expo: .4, soft: .9, vig: .2, glow: .86, a, b, c: mix(d, b, .35) }; },
    cinema: () => ({ form: .1, lit: .25, expo: .92, soft: .4, vig: .4 })
  };
  const TONE = { silk: .07, midnight: .04, cherry: .05, aura: .09, cinema: .22 };
  const scene = () => { const s = M.get('scene') || M.track && M.track.effect; return SCENES[s] || s === 'original' ? s : 'gentle'; };

  // ---------- the lit wallpaper ----------
  const VS = '#version 300 es\nin vec2 q;out vec2 p;void main(){p=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0,1);}';
  const FS = `#version 300 es
precision highp float;in vec2 p;out vec4 o;uniform sampler2D img,form,low;uniform vec2 crop,at,par,asp;uniform float k,t,e,bass,mid,dim;
uniform float uform,umove,ulit,uduo,usat,uexpo,usoft,uvig,uglow;uniform vec3 ukey,ulo,uhi,ua,ub,uc;
float hash(vec2 v){return fract(sin(dot(v,vec2(12.99,78.23)))*43758.55);}
float pool(vec2 c,float r){vec2 d=(p-c)*asp;return exp(-dot(d,d)/(r*r));}
void main(){
  vec2 u=p*crop+(1.-crop)*at;float m=k*umove;
  u=(u-.5)*(1.-.016*m)+.5;
  vec3 f=texture(form,u).rgb;float h=f.b;
  u+=par*m*(h-.2);
  u+=(f.rg-.5)*.012*m*sin(t*.31+h*3.+u.x*4.)+vec2(sin(u.y*4.+t*.17),cos(u.x*3.4-t*.13))*.0019*m;
  f=texture(form,u).rgb;h=f.b;vec2 g=(f.rg-.5)*2.;
  vec3 soft=texture(low,u).rgb,c=mix(texture(img,u,-.6).rgb,soft,usoft*k);
  // colour
  float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.+(usat-1.)*k);
  float x=max(l,max(c.r,max(c.g,c.b))*.72);c=mix(c,mix(ulo,uhi,smoothstep(0.,.95,x)),uduo*k);c*=1.+(uexpo-1.)*k;
  // a wide lamp drifts over the picture; slopes that face it warm up, the others fall back
  vec2 lamp=vec2(.5+.44*sin(t*.105),.42+.3*sin(t*.077+1.3));vec2 d=(lamp-p)*asp;float near=exp(-dot(d,d)/(.34+.16*bass));
  vec3 n=normalize(vec3(-g*3.2*uform,1.)),dir=normalize(vec3(d,.5));float slope=dot(n,dir)-dir.z,pw=ulit*k*(.55+.75*e);
  c*=max(.1,1.+pw*(slope*1.15*uform+near*.42*(1.-.8*l)-.13));
  // a sheen glides along the folds and bends over them
  float run=dot(p*asp,vec2(.94,-.34)),way=run+(h-.5)*.5*uform+g.y*.16*uform;
  float s1=mod(t*.052,1.)*3.4-1.1,s2=mod(t*.037+.55,1.)*3.4-1.1;
  float sheen=exp(-pow((way-s1)/.24,2.))+.7*exp(-pow((way-s2)/.4,2.)),spec=pow(clamp(dot(n,normalize(dir+vec3(0,0,1))),0.,1.),22.);
  float body=smoothstep(.12,.9,h);
  c+=ukey*body*(sheen*(.1+.2*body)+spec*near*.09*uform)*pw*mix(vec3(1),c*2.4+.12,.8)*(1.-.85*min(c,1.));
  c+=max(c.r-.8,0.)*vec3(0,.3,.27)*k; // strong light on red turns to satin instead of flat red
  c=mix(c,min(c,.84)+.16*(1.-exp(-max(c-.84,0.)/.16)),k);
  // colour at the edges, breathing slowly
  float br=uglow*k*(.6+.45*e+.1*sin(t*.21));
  vec3 gl=ua*pool(vec2(.08+.1*sin(t*.071),.16+.1*sin(t*.09)),.5+.08*bass)+ub*pool(vec2(.98+.05*sin(t*.063+2.),.34+.18*sin(t*.058)),.48+.08*mid)+uc*pool(vec2(.52+.24*sin(t*.049+4.),1.1),.52+.08*bass);
  c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(gl*br,0.,1.));
  vec2 v=(p-vec2(.5,.47))*vec2(1.04,1.);c*=1.-uvig*k*smoothstep(.2,.82,length(v))*(1.-.12*e);
  c=mix(c,vec3(.031,.023,.031),dim);
  o=vec4(c+(hash(gl_FragCoord.xy)-.5)/200.*k,1.);
}`;
  const NAMES = ['crop', 'at', 'par', 'asp', 'k', 't', 'e', 'bass', 'mid', 'dim', ...Object.keys(BASE).map(n => 'u' + n)];
  const load = src => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = src; });
  // Two small maps of the picture: soft colour, and the slope and height of its folds.
  function maps(im) {
    const grab = (w, h) => { const c = make('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
    const blur = (a, w, h, r) => { // three box passes come close to a gaussian
      let s = a; for (let n = 0; n < 3; n++) for (const across of [true, false]) { const d = new Float32Array(s.length), L = across ? w : h, R = across ? h : w, st = across ? 1 : w, sr = across ? w : 1; for (let j = 0; j < R; j++) { let sum = 0; const at = i => s[clamp(i, 0, L - 1) * st + j * sr]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < L; i++) { d[i * st + j * sr] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } } s = d; } return s;
    };
    const w = 480, h = Math.round(480 * im.naturalHeight / im.naturalWidth), px = grab(w, h), n = w * h, up = new Float32Array(n); let top = .01;
    for (let i = 0; i < n; i++) { up[i] = Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) / 255 * .75 + (px[i * 4] * .3 + px[i * 4 + 1] * .55 + px[i * 4 + 2] * .15) / 255 * .25; }
    const near = blur(up, w, h, 3), far = blur(up, w, h, 9), ht = near.map((v, i) => v * .6 + far[i] * .4); for (const v of ht) top = Math.max(top, v);
    const form = new Uint8Array(n * 4), at = (x, y) => ht[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; form[i] = clamp(.5 + (at(x + 2, y) - at(x - 2, y)) / top * 2.6) * 255; form[i + 1] = clamp(.5 + (at(x, y + 2) - at(x, y - 2)) / top * 2.6) * 255; form[i + 2] = ht[y * w + x] / top * 255; form[i + 3] = 255; }
    const lw = 128, lh = Math.round(128 * h / w), lp = grab(lw, lh), low = new Uint8Array(lw * lh * 4).fill(255); for (let c = 0; c < 3; c++) { const a = new Float32Array(lw * lh); for (let i = 0; i < a.length; i++) a[i] = lp[i * 4 + c]; blur(a, lw, lh, 3).forEach((v, i) => { low[i * 4 + c] = v; }); }
    let mean = 0; for (const v of far) mean += v / n; return { mean, form: { w, h, px: form }, low: { w: lw, h: lh, px: low } };
  }
  async function view(src, focus) {
    const im = await load(src), c = make('canvas', 'lv-pic'), gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); if (!gl) throw Error('no webgl2');
    const kill = () => { const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext(); c.remove(); };
    try {
      const prog = gl.createProgram(); for (const [type, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const sh = gl.createShader(type); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh)); gl.attachShader(prog, sh); }
      gl.bindAttribLocation(prog, 0, 'q'); gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const U = {}; NAMES.forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
      const tex = (unit, name, fill, mip) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); fill(); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1i(gl.getUniformLocation(prog, name), unit); };
      const most = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), isPhone() ? 1600 : 2560), big = im.naturalWidth > most ? await createImageBitmap(im, { resizeWidth: most, resizeHeight: Math.round(most * im.naturalHeight / im.naturalWidth), resizeQuality: 'high' }) : im, m = maps(im), raw = x => () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, x.w, x.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, x.px);
      tex(0, 'img', () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, big), true); tex(1, 'form', raw(m.form)); tex(2, 'low', raw(m.low)); big.close && big.close();
      const at = (focus || '50% 50%').split(' ').map(v => parseFloat(v) / 100), ratio = im.naturalWidth / im.naturalHeight; let W = 0, H = 0;
      const v = {
        el: c, src, mean: m.mean, lost: false, kill,
        size(q) { const d = Math.min(devicePixelRatio || 1, isPhone() ? 1.25 : 1.5) * q, w = scr.clientWidth, h = scr.clientHeight; W = c.width = Math.round(w * d); H = c.height = Math.round(h * d); gl.viewport(0, 0, W, H); },
        draw(s, P) {
          const r = W / H; gl.uniform2f(U.crop, Math.min(1, r / ratio), Math.min(1, ratio / r)); gl.uniform2f(U.at, at[0], at[1]); gl.uniform2f(U.par, s.px, s.py); gl.uniform2f(U.asp, Math.max(.7, r), 1);
          for (const n of ['k', 't', 'e', 'bass', 'mid', 'dim']) gl.uniform1f(U[n], s[n]); for (const n in P) P[n].length ? gl.uniform3fv(U['u' + n], P[n]) : gl.uniform1f(U['u' + n], P[n]); gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      };
      c.addEventListener('webglcontextlost', () => { v.lost = true; v.onlost && v.onlost(); }); return v;
    } catch (e) { kill(); throw e; }
  }

  // ---------- the layer ----------
  const weak = () => isPhone() || net.saveData || (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2, slow = () => net.saveData || /2g/.test(net.effectiveType || '');
  let el = null, pic = null, busy = null, plain = false, film = null, grain = null, raf = 0, last = 0, k = 0, to = 0, rate = 3, P = null, step = 0, skip = 0, slowFor = 0, count = 0, covered = false, settle = 0, revive = 0;
  const S = { k: 0, t: 20, e: 0, bass: 0, mid: 0, dim: 0, px: 0, py: 0 }, aim = { x: 0, y: 0 };
  const front = () => body.classList.contains('full') && !scr.classList.contains('locked');
  const seen = () => !document.hidden && !covered;
  const amount = () => clamp(M.get('amount')), liveOn = () => !!JOS.live && JOS.live.tone != null; // then Live Lyrics decides how dark the desktop is

  function wants() { // the numbers of the scene at the chosen strength
    const id = scene(), s = { ...BASE, ...(SCENES[id] ? SCENES[id]() : {}) }, a = amount(), g = id === 'gentle' ? a : .55 + .45 * a; if (id === 'gentle' && picture().silk) { s.form = 1; s.lit = .8; s.expo = .84; s.glow = .05; s.key = mix([1, .74, .66], hex(M.track.tint), .18); s.vig = .3; }
    if (!picture().silk) s.form = Math.min(s.form, .16); // only cloth has folds; on a photo this would leave stains
    if (pic && TONE[id]) { s.expo *= clamp(.34 / pic.mean, .3, 1); s.lit *= clamp(.5 / pic.mean, .45, 1); } // a dark scene stays dark over a bright picture
    s.lit *= a; s.glow *= .4 + .6 * a; s.move = still() ? 0 : a; for (const n of ['duo', 'soft', 'vig']) s[n] *= g; s.sat = 1 + (s.sat - 1) * g; s.expo = 1 + (s.expo - 1) * g; return s;
  }
  function picture() { // what is being lit: the visitor's wallpaper, the silk, or the artwork
    const id = scene(), w = id === 'silk' ? JOS.walls.find(x => x.id === 'silk') || JOS.wall : JOS.wall; if (id === 'cinema' && M.track && M.track.cover) return { src: M.track.cover, focus: `50% ${M.track.focus || '50%'}` };
    return { src: w.src, focus: w.focus, silk: w.id === 'silk' };
  }
  function mount() {
    el = make('div', 'lv'); el.setAttribute('aria-hidden', 'true'); wallEl.after(el); P = null; k = 0; S.k = 0; step = weak() ? 1 : 0; plain = false; scr.addEventListener('pointermove', point, { passive: true }); addEventListener('resize', fit);
  }
  function unmount() {
    if (!el) return; cancelAnimationFrame(raf); raf = 0; clearTimeout(revive); revive = 0; pic && pic.kill(); pic = null; busy = null; dropFilm(); el.remove(); el = grain = null; k = 0; if (!liveOn()) scr.classList.remove('lv-dark'); scr.removeEventListener('pointermove', point); removeEventListener('resize', fit); tell();
  }
  const point = e => { if (e.pointerType === 'touch') return; const r = scr.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width - .5; aim.y = (e.clientY - r.top) / r.height - .5; };
  const fit = () => { if (pic) { pic.size(step > 1 ? .7 : 1); redraw(); } };
  const tell = () => JOS.lyrics && JOS.lyrics.dress && JOS.lyrics.dress();

  async function show() { // the right picture on the layer; a new one fades in over the old one
    const w = picture(); if (plain || busy === w.src || pic && pic.src === w.src && !pic.lost) return; busy = w.src;
    try {
      const v = await view(w.src, w.focus); if (!el || busy !== w.src) return v.kill(); busy = null; const old = pic; pic = v; P ||= wants();
      v.onlost = () => { if (pic !== v || !el) return; v.el.remove(); pic = null; revive = setTimeout(() => { revive = 0; if (el) show(); }, 1500); }; // the graphics driver restarted: the plain wallpaper is underneath meanwhile
      v.size(step > 1 ? .7 : 1); S.k = ease(k); v.draw(S, P); old ? old.el.after(v.el) : el.prepend(v.el); if (!still() || old) v.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: old ? 1100 : 500, easing: 'ease-in-out' }); if (old) setTimeout(old.kill, 1150); go();
    } catch (e) { if (!el || busy !== w.src) return; busy = null; if (scene() === 'cinema' && !w.silk && w.src !== JOS.wall.src) return; plain = true; simple(); }
  }
  function simple() { // without WebGL2: the same light, painted with gradients
    if (!el || !plain) return; let s = $('.lv-css', el); if (!s) { s = make('div', 'lv-css'); s.innerHTML = '<i></i><i></i><i></i><i></i>'; el.prepend(s); }
    const w = wants(), id = scene(), im = picture(); s.classList.toggle('still', still()); s.style.backgroundImage = id === 'silk' || id === 'cinema' ? `url("${im.src}")` : 'none'; s.style.backgroundPosition = im.focus || '50% 50%';
    const set = { veil: css(mix(w.lo, w.hi, .3)), veila: (w.duo * .62).toFixed(2), shade: (1 - w.expo).toFixed(2), key: css(w.key), keya: (w.lit * .34).toFixed(2), a: css(w.a), b: css(w.b), glow: (w.glow * .6).toFixed(2), vig: w.vig.toFixed(2) }; for (const n in set) s.style.setProperty('--' + n, set[n]);
  }

  // ---------- the music video as wallpaper ----------
  const eye = make('canvas'); eye.width = 16; eye.height = 9;
  function takeFilm() {
    const t = M.track, ok = t && t.video && front() && !covered && (M.get('quality') === 'high' || !slow()); if (scene() !== 'cinema' || !el || to !== 1) return;
    if (!film) { film = { el: make('div', 'lv-film'), dim: make('i', 'lv-dim'), edge: make('i', 'lv-edge') }; el.append(film.el, film.dim, film.edge); film.timer = setInterval(watch, 500); }
    // The Afterglow window may be showing the video. It is not taken away from there; the artwork stands in until it is given back.
    if (ok && !film.back && ![...document.querySelectorAll('.mvid')].some(v => !film.el.contains(v))) film.back = M.screen(film.el); else if (!ok) giveBack();
    look();
  }
  function giveBack() { if (film && film.back) { const b = film.back; film.back = null; b(); film.on = false; film.el.classList.remove('live'); stopLow(); } }
  function dropFilm() { if (!film) return; giveBack(); clearInterval(film.timer); film.el.remove(); film.dim.remove(); film.edge.remove(); film = null; }
  function look() { if (!film) return; const b = clamp(M.get('blur'), 0, 24); film.el.style.setProperty('--fit', M.get('fit') === 'contain' ? 'contain' : 'cover'); film.el.style.filter = b ? `blur(${b}px)` : ''; film.el.style.inset = b && M.get('fit') !== 'contain' ? -b * 2 + 'px' : '0'; film.edge.hidden = !M.get('edges'); }
  function watch() { // bright pictures are dimmed a little more, so labels and lyrics stay readable
    if (!film || document.hidden) return; const v = M.picture, on = !!(film.back && v && film.el.contains(v) && v.classList.contains('on') && !v.classList.contains('out') && v.readyState > 1); if (on !== film.on) { film.on = on; film.since = performance.now(); film.el.classList.toggle('live', on); go(); }
    let lit = .3; if (on) try { const g = eye.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0, 16, 9); const d = g.getImageData(0, 0, 16, 9).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15; lit = s / 144 / 255; } catch (e) { }
    film.lit = film.lit == null ? lit : film.lit + (lit - film.lit) * .3; film.dim.style.opacity = clamp(M.get('dim') + (film.lit - .3) * .7, 0, .85).toFixed(3); const want = M.get('quality') === 'low' || M.get('quality') === 'auto' && step > 1; if (on && want && !film.low) startLow(); else if (film.low && (!want || !on)) stopLow();
  }
  // Low quality: a small copy at 24 frames a second, so the glass above it is blurred far less often.
  function startLow() { const c = film.low = make('canvas', 'lv-low'), g = c.getContext('2d', { alpha: false }); film.el.append(c); film.el.classList.add('small'); let was = 0; const f = now => { if (!film || film.low !== c) return; film.loop = requestAnimationFrame(f); if (now - was < 40) return; was = now; const v = M.picture; if (!v || v.readyState < 2) return; const w = Math.min(640, v.videoWidth), h = Math.round(w * v.videoHeight / v.videoWidth); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.drawImage(v, 0, 0, w, h); }; film.loop = requestAnimationFrame(f); }
  function stopLow() { if (!film || !film.low) return; cancelAnimationFrame(film.loop); film.low.remove(); film.low = null; film.el.classList.remove('small'); }

  // Film grain: one small tile of noise that jumps to another place a few times a second.
  function grit() {
    const on = !!el && M.get('grain'); if (!on) { grain && grain.remove(); grain = null; return; } if (grain) return; const c = make('canvas'), n = 180, g = c.getContext('2d'), d = g.createImageData(c.width = n, c.height = n); for (let i = 0; i < n * n; i++) { const v = Math.random(); d.data.set([v > .5 ? 255 : 0, v > .5 ? 250 : 0, v > .5 ? 240 : 0, Math.abs(v - .5) * 62], i * 4); }
    g.putImageData(d, 0, 0); grain = make('i', 'lv-grain'); grain.style.backgroundImage = `url(${c.toDataURL()})`; el.append(grain);
  }

  // ---------- time ----------
  const ease = v => v * v * (3 - 2 * v);
  const moving = () => k !== to || settle > performance.now() || (pic && k > 0 && !still() && !(film && film.on && performance.now() - film.since > 1600));
  const go = () => { if (raf || !el || !seen() || !moving()) return; last = performance.now(); count = slowFor = 0; raf = requestAnimationFrame(frame); };
  const redraw = () => { settle = performance.now() + 2600; go(); };
  function frame(now) {
    raf = 0; if (!el) return; const real = now - last; skip = step ? skip ^ 1 : 0; if (skip) { raf = requestAnimationFrame(frame); return; } last = now; const dt = Math.min(.1, real / 1000), ap = s => 1 - Math.exp(-dt / s);
    if (k !== to) { k = to > k ? Math.min(to, k + dt / rate) : Math.max(to, k - dt / rate); for (const x of [film && film.el, film && film.edge, grain, $('.lv-css', el)]) if (x) x.style.setProperty('--k', ease(k).toFixed(3)); if (film) film.dim.style.setProperty('--k', ease(k).toFixed(3)); if (!k) return unmount(); }
    // Loudness is followed over more than a second: the light swells with the music and never beats.
    const L = still() ? { energy: .4, bass: .35, mid: .4 } : M.levels(); S.e += (L.energy - S.e) * ap(1.3); S.bass += (L.bass - S.bass) * ap(1.6); S.mid += (L.mid - S.mid) * ap(1.6); if (!still()) S.t += dt * (.75 + S.e * .6);
    S.px += (-aim.x * .009 - S.px) * ap(.9); S.py += (-aim.y * .009 - S.py) * ap(.9); S.dim += ((root.classList.contains('dark') && front() && scene() !== 'cinema' ? .3 : 0) - S.dim) * (S.k ? ap(.25) : 1); S.k = ease(k);
    if (pic && !pic.lost) { const w = wants(), a = ap(.7); P ||= w; for (const n in w) P[n] = w[n].length ? mix(P[n], w[n], a) : P[n] + (w[n] - P[n]) * a; pic.draw(S, P); }
    // Too slow for too long: half the frames first, then fewer pixels, then the plain light.
    if (k === 1) { count++; slowFor += Math.min(real, 120); } if (count === 50) { const ms = slowFor / count / (step ? 2 : 1); count = slowFor = 0; if (ms > 25 && pic) { step++; if (step === 2) pic.size(.7); if (step > 2) { pic.kill(); pic = null; plain = true; simple(); } } }
    if (moving() && seen()) raf = requestAnimationFrame(frame);
  }

  function cover() { // nothing to draw when windows hide the wallpaper, except perhaps the strip behind the dock
    const wins = JOS.wm ? JOS.wm.visible() : []; let open = 0; if (wins.length) { const d = scr.getBoundingClientRect(), rs = wins.map(w => w.getBoundingClientRect()); for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) { const x = d.left + d.width * (i + .5) / 10, y = d.top + d.height * (j + .5) / 7; if (!rs.some(r => x > r.left && x < r.right && y > r.top && y < r.bottom)) open++; } } else open = 70;
    const now = open < 11; if (now === covered) return; covered = now; clearTimeout(cover.t); if (covered) cover.t = setTimeout(() => covered && giveBack(), 3000); else takeFilm(); go();
  }
  function update() {
    const want = M.on && M.lively && scene() !== 'original', play = want && M.playing && front();
    if (!play && !el) return; if (!el) mount();
    to = play ? 1 : 0; rate = play ? 2.4 : !want || !front() ? .7 : 3; if (still()) rate = Math.min(rate, .8); cover();
    if (!play && !seen()) return unmount(); // nobody can see it leave
    if (play) { const id = scene(); show(); simple(); grit(); id === 'cinema' ? takeFilm() : dropFilm(); if (!liveOn() && scr.classList.contains('lv-dark') !== !!TONE[id]) { scr.classList.toggle('lv-dark', !!TONE[id]); JOS.emit('look'); } }
    redraw(); tell();
  }
  const again = () => { clearTimeout(again.t); again.t = setTimeout(update, 30); };
  ['music', 'musicset', 'look', 'musicscreen'].forEach(n => JOS.on(n, again)); JOS.on('wins', () => el && setTimeout(cover, 380)); JOS.on('musictime', () => el && cover());
  const flags = new MutationObserver(again); flags.observe(body, { attributes: true, attributeFilter: ['class'] }); flags.observe(scr, { attributes: true, attributeFilter: ['class'] }); document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); });
  // tone: brightness behind the text while a scene decides it, else null
  JOS.living = { get dark() { return !!(el && to && TONE[scene()]); }, get tone() { return el && to ? TONE[scene()] ?? null : null; }, get state() { return { on: !!el, k, scene: scene(), step, plain, covered, film: !!(film && film.on), running: !!raf }; } };
  update();
})();
