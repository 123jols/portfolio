// Live Lyrics, the places: one moving background for each theme, drawn on the graphics card.
// Each returns a colour and, in the fourth value, how near the surface is. Type uses that nearness to come out from behind folds, clouds and light.
(root => {
  const AG = root.AG = root.AG || {};
  const HEAD = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D img,form;uniform vec2 crop,at,par;uniform float asp,t,e,bass,mid,hi,mot,grade,has,seed,ck;uniform vec3 A,B,C,D,G0,G1,S0,S1;uniform vec4 q0,q1;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
float blob(vec2 d,float r){return exp(-dot(d,d)/(r*r));}
`, FOOT = `
void main(){vec2 p=v,q=(p-.5)*vec2(asp,1.);vec4 c=place(p,q+par*.02);o=vec4(c.rgb+(hash(gl_FragCoord.xy+t)-.5)/170.,clamp(c.a,0.,1.));}`;

  const PLACES = {
    // The real wallpaper: brightness is read as height, so light and movement follow its folds.
    cloth: `vec4 place(vec2 p,vec2 q){
  vec2 u=(p-.5)*(.95-.018*sin(t*.06))+.5+par*.012;u=u*crop+(1.-crop)*at;
  if(has<.5){float h=.5+.5*sin(q.y*5.+sin(q.x*2.+t*.1)*1.4+q.x*2.);return vec4(mix(D,mix(B,A,h*h),h*.8),h);}
  vec3 f=texture(form,u).rgb;float swell=mot*(1.+bass*.5);
  u+=((f.rg-.5)*.034*sin(t*.36+f.b*3.+u.x*4.)+vec2(sin(u.y*5.2+t*.23+f.b*1.5),cos(u.x*4.4-t*.19+f.b))*.0062)*swell;
  f=texture(form,u).rgb;float h=f.b;vec2 g=(f.rg-.5)*2.;vec3 c=texture(img,u,-.4).rgb;float l=max(c.r,max(c.g,c.b));
  vec3 vv=mix(D*.55,B,smoothstep(.02,.42,l));vv=mix(vv,A,smoothstep(.34,.86,l));vv+=C*smoothstep(.8,1.05,l)*.1;c=mix(c,vv,grade);
  vec2 lamp=vec2(.55*asp*sin(t*.11+seed),.3*sin(t*.083+1.3)-.12),d=lamp-q;float near=exp(-dot(d,d)/(.42+.16*bass));
  vec3 n=normalize(vec3(-g*3.4,1.)),dir=normalize(vec3(d,.55));float slope=dot(n,dir)-dir.z,k=grade*(.7+.5*e);
  c*=max(.12,1.+k*(slope*1.25+near*.5*(1.-.7*l)-.3));
  float run=dot(q,vec2(.94,-.34)),way=run+(h-.5)*.5+g.y*.16,s=mod(t*.05,1.)*3.6-1.8,s2=mod(t*.034+.5,1.)*3.6-1.8;
  float sheen=exp(-pow((way-s)/.26,2.))+.6*exp(-pow((way-s2)/.42,2.)),body=smoothstep(.14,.9,h),spec=pow(clamp(dot(n,normalize(dir+vec3(0,0,1))),0.,1.),20.);
  c+=mix(A,C,.55)*body*(sheen*.17+spec*near*.12)*k*(.35+l);c*=1.-.42*grade*smoothstep(.25,1.05,length(q*vec2(.8,1.)));return vec4(c,h);}`,
    // Liquid metal: long folds that mirror a dark studio.
    chrome: `float fold(vec2 q){q=rot(.42)*q*vec2(1.5,2.3);float a=q.y*2.1+.6*sin(q.x*1.15+t*.09+seed)+.28*sin(q.x*2.6-t*.06+q.y*1.7);return sin(a*1.9+.8*sin(a*.8+q.x*.9-t*.05))*(.84+.16*sin(q.x*1.9+t*.07));}
vec4 place(vec2 p,vec2 q){float z=.01,h=fold(q),dx=(fold(q+vec2(z,0.))-h)/z,dy=(fold(q+vec2(0.,z))-h)/z;vec3 n=normalize(vec3(-dx*.22,-dy*.16,1.));
  float m=n.y*.8+n.x*.42+.05*sin(t*.12),up=smoothstep(.1,.5,m)-.85*smoothstep(.5,.62,m)+.5*smoothstep(.66,.86,m),dn=.42*(smoothstep(.34,.58,-m)-smoothstep(.62,.84,-m)),r=max(0.,up)+max(0.,dn);
  vec2 d=q-vec2(.5*asp*sin(t*.08+seed),-.2);float lamp=.42+1.*exp(-dot(d,d)/.5);r*=lamp*(.74+.4*e);float hh=.5+.5*h;
  vec3 c=mix(D,B,.12+.3*hh*lamp);c=mix(c,A,clamp(r*.92,0.,1.));c+=C*pow(clamp(r,0.,1.),4.)*.3;c*=1.-.5*smoothstep(.3,1.1,length(q*vec2(.75,1.)));return vec4(c*.78,hh);}`,
    // Sun at the waterline. Clouds are near, the sky is far.
    sunset: `vec4 place(vec2 p,vec2 q){float hz=.2,y=q.y-hz,sd=sin(seed*3.)>0.?1.:-1.;vec2 sun=vec2(sd*(.2*asp),hz-.062+.01*sin(t*.05));float up=clamp(-y/.7,0.,1.);
  vec3 sky=mix(mix(A,B,smoothstep(0.,.42,up)),D,smoothstep(.26,.95,up))*(.86-.2*up);float r=length(q-sun);
  sky+=A*exp(-r*r/.1)*(.3+.12*e)+A*exp(-abs(y)*9.)*.12;
  float n=fbm(vec2(q.x*1.3+t*.012+seed,q.y*6.8-t*.004)),m=fbm(vec2(q.x*2.9-t*.017,q.y*13.+4.)),cl=smoothstep(.4,.74,n*.72+m*.36)*smoothstep(-.02,-.14,y);
  vec3 ball=mix(vec3(1.,.5,.17),vec3(.93,.2,.07),smoothstep(-.075,.06,q.y-sun.y));sky=mix(sky,ball,smoothstep(.092,.086,r));
  float rim=smoothstep(.36,.5,n)*(1.-smoothstep(.5,.72,n));vec3 cc=mix(mix(B,D,.62),A*1.1,rim*exp(-r*1.5)*.95);sky=mix(sky,cc,cl*(r<.1?.55:.86));
  vec3 c=sky;float h=.15+.85*cl;
  if(y>0.){float k=y/.3,d=.05/(k*.3+.05),x=(q.x-sun.x)*d*22.,row=d*30.;float w=noise(vec2(x*.8+t*.35,row*3.2-t*.9))*.65+noise(vec2(x*2.3-t*.5,row*7.-t*1.7))*.35;float wide=.05+.17*k,path=exp(-pow((q.x-sun.x)/wide,2.)),glint=smoothstep(.5,.66,w);
    c=mix(mix(A,B,.66)*.8,D*1.1,smoothstep(0.,.8,k));c+=mix(A,C,.35)*path*glint*(.95-.5*k)*(.8+.35*e);c+=A*.1*smoothstep(.55,.8,w)*(1.-.8*k);h=.2+.4*w*(1.-k*.6);}
  c=mix(c,A*.95,exp(-y*y/.00006)*.35);c*=.8-.34*smoothstep(.35,1.1,length(q*vec2(.7,1.)));return vec4(c,h);}`,
    // Light through slow fog, from a window high on one side.
    beams: `vec4 place(vec2 p,vec2 q){float sd=sin(seed)>0.?1.:-1.;vec2 s=vec2(sd*.62*asp,-.86),d=q-s;float a=atan(d.x*sd*-1.,d.y),r=length(d);
  float w=0.;w+=smoothstep(.3,1.,sin(a*13.+t*.06+seed)*.5+.5)*.6;w+=smoothstep(.4,1.,sin(a*23.-t*.09+2.)*.5+.5)*.34;w+=.25*noise(vec2(a*40.+t*.05,1.));w*=smoothstep(1.35,.45,abs(a-.52)*1.9);
  float fog=fbm(q*1.7+vec2(t*.03,-t*.014)+seed),fg=fbm(q*3.4+vec2(-t*.05,t*.02)+fog*1.4);float beam=w*exp(-r*.78)*(.5+1.15*fog)*(1.15+.7*e);
  vec3 c=mix(D,B,.26+.55*fog*smoothstep(1.1,-.3,q.y));c+=A*beam*1.02;c+=C*pow(beam,2.2)*.42;c+=A*.13*smoothstep(.52,.9,fg)*smoothstep(-.15,.55,q.y);
  c*=1.-.45*smoothstep(.3,1.15,length(q*vec2(.72,1.)));return vec4(c,clamp(fog*.62+beam*.8,0.,1.));}`,
    // A few very large petals, lit from behind and out of focus.
    petals: `float petal(vec2 q,vec2 c,float a,float s,out float edge){q=rot(a)*(q-c)/s;float w=.52*sqrt(max(0.,1.-q.y*q.y))*(1.-.34*q.y)+.0001;float x=abs(q.x)/w,notch=smoothstep(.16,.0,abs(q.x))*smoothstep(-.74,-1.,q.y)*.5;float d=max(x,abs(q.y)*1.02+notch);edge=d;return smoothstep(1.03,.9,d);}
vec4 place(vec2 p,vec2 q){vec3 c=mix(C,D,smoothstep(-.6,.6,q.y+.4*sin(q.x*1.3+t*.05)));c=mix(c,A,.4*blob(q-vec2(.5*asp,-.4),.6));float h=.15,ed;
  for(int i=0;i<6;i++){float f=float(i),r=hash(vec2(f,3.7)),r2=hash(vec2(f,9.1));vec2 at0=vec2((fract(r+f*.31)-.5)*1.25*asp,(fract(r2+f*.47)-.5)*1.15);at0+=vec2(sin(t*.05+f*2.),cos(t*.042+f*1.7))*.07;
    float s=.36+.32*r,m=petal(q+par*.02*f,at0,f*1.2+.24*sin(t*.045+f),s,ed);vec2 l=rot(f*1.2)*(q-at0)/s;vec3 pc=mix(mix(C,A,.62),B,clamp(.3+.55*l.y+.2*r,0.,1.));pc=mix(pc,C,.5*smoothstep(.25,1.,ed)*(1.-smoothstep(.96,1.03,ed)));pc*=1.-.05*sin(l.x*16.+l.y*2.)*smoothstep(1.,.2,abs(l.y));
    float sh=petal(q-vec2(.02,.035),at0,f*1.2+.24*sin(t*.045+f),s*1.05,ed);c=mix(c,c*mix(vec3(1),B,.32),sh*.42);c=mix(c,pc,m*(.62+.2*r));h=mix(h,.3+.1*f,m);}
  c=mix(c,C,.2+.07*e);c+=.06*blob(q-vec2(-.4*asp,-.45),.7);return vec4(c,h);}`,
    // The cover of the song (or smoke), as a hard black and white print with window shadows.
    photo: `vec4 place(vec2 p,vec2 q){float l,h;float left=sin(seed*7.)>0.?1.:0.;
  if(has>.5){vec2 u=(p-.5)*(.9-.03*sin(t*.05))+.5+par*.014;u=u*crop+(1.-crop)*at;vec3 f=texture(form,u).rgb;u+=(f.rg-.5)*.012*sin(t*.3+f.b*3.)*mot;l=lum(texture(img,u).rgb);l=smoothstep(.05,.95,l);l=mix(l,l*l*(3.-2.*l),.7);h=f.b;}
  else{float n=fbm(q*1.5+vec2(t*.03,-t*.05)+seed),m=fbm(q*2.3+n*2.2-vec2(0.,t*.06));l=smoothstep(.34,.92,m)*.8*smoothstep(1.2,.1,length(q-vec2(.4*asp*(left*2.-1.),.05)));h=m;}
  vec2 w=rot(-.3)*(q+vec2(.03*sin(t*.07),.02*t*.02));float slat=smoothstep(.2,.42,abs(fract(w.y*3.4+t*.012)-.5)),win=smoothstep(.62,.3,abs(w.x*.8+.16*sin(t*.05)));
  l*=.46+.8*slat*win+.12*e;vec3 c=mix(D,B,smoothstep(0.,.5,l));c=mix(c,A,smoothstep(.4,1.,l));c*=.74*(1.-.5*smoothstep(.35,1.1,length(q*vec2(.7,1.))));return vec4(c,h);}`,
    // Any picture in its own colours, just dark enough for the words, breathing slowly.
    own: `vec4 place(vec2 p,vec2 q){vec2 u=(p-.5)*(.955-.02*sin(t*.045))+.5+par*.012;u=u*crop+(1.-crop)*at;vec3 f=texture(form,u).rgb;u+=(f.rg-.5)*.014*sin(t*.28+f.b*3.)*mot;vec3 c=texture(img,u).rgb;
  float all=lum(textureLod(img,vec2(.5),9.).rgb);c*=min(.74,.2/max(all,.05));c=mix(c,D,.16)*(.9+.16*e)*(1.-.42*smoothstep(.3,1.1,length(q*vec2(.7,1.))));return vec4(c,f.b);}`,
    // Flat colour that is pushed aside by the next phrase.
    planes: `float shape(vec2 q,vec4 k){float a=(k.x-.5)*2.4;vec2 c=vec2((k.y-.5)*asp*.9,(k.z-.5)*.8),r=rot(a)*(q-c);if(k.w<.34)return length(q-c)-.36-.1*k.x;if(k.w<.67)return abs(r.y)-.15-.08*k.y;return max(-r.y,length(r)-.52);}
vec4 place(vec2 p,vec2 q){float a=(q1.x-.5)*1.8,far=.5*asp+.75,x=dot(q,vec2(cos(a),sin(a)))*(q1.y<.5?1.:-1.),curve=.13*(1.-ck)*cos(dot(q,vec2(-sin(a),cos(a)))*2.6),edge=mix(-far,far+.2,ck)+curve,m=smoothstep(.004,-.004,x-edge);if(ck>.999)m=1.;
  float drift=sin(t*.16)*.03,s0=shape(q+drift+ck*vec2(.25,.1),q0),s1=shape((q-drift)/(.55+.45*ck)+.012*bass,q1);vec3 c0=mix(G0,S0,smoothstep(.004,-.004,s0)),c1=mix(G1,S1,smoothstep(.004,-.004,s1));vec3 c=mix(c0,c1,m);
  c*=1.-.028*noise(q*vec2(3.,2.)+t*.05);return vec4(c,.2);}`,
    // A long hall with slits of light, seen from inside.
    hall: `vec4 place(vec2 p,vec2 q){q=rot(.05*sin(t*.05))*(q-vec2(.05*sin(t*.07+seed),.03*cos(t*.06)))-par*.05;float ax=abs(q.x)/(asp*.5),ay=abs(q.y)/.5,r=max(ax,ay)+.0001,z=1./r,side=ax>ay?1.:0.,u=side>.5?q.y/(abs(q.x)+.0001):q.x/(abs(q.y)+.0001);
  float go=z*.62-t*.16,slit=abs(fract(go)-.5),w=smoothstep(.2,.02,slit)*exp(-z*.13),id=floor(go);float on=.35+.65*hash(vec2(id,seed));w*=side>.5?on:on*.3;
  float floor_=(side<.5&&q.y>0.)?1.:0.,refl=floor_*smoothstep(.34,.0,slit)*.3*on*exp(-z*.16);float fog=exp(-r*2.6);vec3 c=mix(D,B,.18+.3*fog+.12*noise(vec2(u*3.,go*3.)));
  c+=mix(A,C,.3)*(w*(.62+.24*e)+refl*1.3)*(1.-fog);c+=mix(A,C,.4)*fog*fog*(.52+.26*e);c+=A*.09*exp(-abs(q.y)*7.)*fog;c*=1.-.35*smoothstep(.6,1.3,r);return vec4(c*.92,clamp(1.-z*.2,0.,1.));}`,
    // Paper on a wall in the morning.
    paper: `vec4 place(vec2 p,vec2 q){vec3 c=mix(A,D,.5+.5*sin(q.x*.8+seed));vec2 w=rot(-.42)*(q+vec2(.05*sin(t*.04),.02*cos(t*.05)));w.x+=.05*w.y;float s=.05+.05*smoothstep(-.4,.6,q.y);
  float pane=smoothstep(.0,s,abs(fract(w.x*1.25+.1)-.5)-.07)*smoothstep(.0,s,abs(fract(w.y*1.5+.34)-.5)-.06);float room=smoothstep(.95,.35,abs(w.x-.12))*smoothstep(.8,.3,abs(w.y+.04));
  float leaf=smoothstep(.42,.62,fbm(rot(.5)*q*vec2(2.2,4.6)+vec2(t*.05+.12*sin(t*.3),t*.02)+seed));float light=room*mix(pane,pane*(.35+.65*leaf),.8);
  c=mix(c*mix(vec3(1.),B*1.06,.62),mix(c,C,.75),light*(.86+.1*e));c*=.985+.03*(noise(q*260.)-.5);return vec4(c,.2);}`,
    // Printed shapes that take new places with each phrase.
    shapes: `vec3 put(vec3 c,vec3 ink,float d){return mix(c,mix(c*ink,ink,.9),smoothstep(.0035,-.0035,d));}
vec4 place(vec2 p,vec2 q){float k=ck;vec4 z=mix(q0,q1,k);vec3 c=D;vec2 a=vec2((z.x-.5)*asp*.86,(z.y-.5)*.7),b=vec2((z.z-.5)*asp*.9,(z.w-.5)*.8);float br=.012*bass;
  vec2 r=rot((z.y-.5)*3.1+.05*sin(t*.12))*(q-b);c=put(c,B,max(abs(r.x)-.2-.22*z.x,abs(r.y)-.05));c=put(c,B,max(abs(r.x+.1)-.2-.22*z.x,abs(r.y-.13)-.018));
  c=put(c,A,length(q-a)-.31-br-.05*z.w);vec2 h=rot(z.x*4.+.04*sin(t*.1))*(q-vec2(-a.x*.8,a.y*-.7+.12));c=put(c,C,max(-h.y,length(h)-.2-.06*z.z));
  c*=.965+.05*noise(q*190.)*noise(q*7.);return vec4(c,.2);}`,
    // Colours of the cover, moving like ink in water, with the cover itself far out of focus.
    album: `vec4 place(vec2 p,vec2 q){vec2 w=q;w+=.22*vec2(sin(q.y*2.1+t*.11+seed),cos(q.x*1.7-t*.09));w+=.11*vec2(sin(q.y*4.3-t*.14),cos(q.x*3.9+t*.12));float n=fbm(w*1.4+seed);
  vec3 c=mix(D,B,.5+.4*n);c=mix(c,A,blob(w-vec2(-.42*asp+.1*sin(t*.07),-.2),.52+.08*bass)*.9);c=mix(c,C,blob(w-vec2(.4*asp,.26+.1*cos(t*.06)),.46+.06*mid)*.72);c=mix(c,B,blob(w-vec2(.1*asp,-.5),.4)*.6);
  if(has>.5){vec2 u=(p-.5)*.8+.5+(w-q)*.16;u=u*crop+(1.-crop)*at;vec3 i=texture(img,u,5.2).rgb*.6+texture(img,u+.04,6.2).rgb*.4;c=mix(c,i,.42);}
  c=max(vec3(0.),mix(vec3(lum(c)),c,1.42));c*=.84+.16*e;c=mix(c,D,.14+.42*smoothstep(.3,1.1,length(q*vec2(.7,1.))));return vec4(c,smoothstep(.2,.8,n));}`
  };
  AG.places = { source: name => HEAD + (PLACES[name] || PLACES.album) + FOOT, names: Object.keys(PLACES) };
  if (typeof module !== 'undefined') module.exports = AG.places;
})(typeof window !== 'undefined' ? window : globalThis);
