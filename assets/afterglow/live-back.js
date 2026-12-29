// Live Lyrics, the places: one moving background for each theme, drawn on the graphics card.
// Each returns a colour and, in the fourth value, how near the surface is. Type uses that nearness to come out from behind folds, clouds and light.
(root => {
  const AG = root.AG = root.AG || {};
  const HEAD = `#version 300 es
precision highp float;in vec2 v;out vec4 o;
uniform sampler2D img,form;uniform vec2 crop,at,par;uniform float asp,t,e,bass,mid,hi,hit,mot,grade,has,seed,ck;uniform vec3 A,B,C,D,G0,G1,S0,S1;uniform vec4 q0,q1;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
float blob(vec2 d,float r){return exp(-dot(d,d)/(r*r));}
`, FOOT = `
void main(){vec2 p=v,q=(p-.5)*vec2(asp,1.);vec4 c=place(p,q+par*.02);o=vec4(c.rgb+(hash(gl_FragCoord.xy+t)-.5)/170.,clamp(c.a,0.,1.));}`;

  const PLACES = {
    // The real wallpaper as moving cloth. The silk travels, and every half minute a new length of it is drawn over the last one behind a soft rolling fold;
    // a height field of long waves runs through it, bends the folds and carries the light. At t = 40 (the first moment) it stands exactly as the wallpaper.
    cloth: `float new_;float wave(vec2 q){vec2 w=q+vec2(.30*sin(q.y*2.0+t*.047+1.),.20*sin(q.x*1.45-t*.055+.6));float b=dot(w,vec2(-2.6,6.2))-t*.16+1.2*sin(w.x*1.3+w.y*.9+t*.029);return .5+.36*sin(b+.6*sin(b+.8))+.14*sin(b*1.9+2.*sin(w.x*1.9-t*.04));}
vec4 length_(vec2 p,float n,float go,vec2 G,out vec2 g){float later=min(n,1.);vec2 u=(p-.5)*mix(1.-.27*go,.70-.04*go,later)+.5+par*.012*new_+go*vec2(.072,-.040)*(1.+.25*sin(p.yx*2.6+n))+later*(vec2(hash(vec2(n,2.7)),hash(vec2(n,8.1)))-.5)*.05;u=u*crop+(1.-crop)*at;
  vec3 f=texture(form,u).rgb;u+=((f.rg-.5)*.034*sin(t*.36+f.b*3.+u.x*4.)+vec2(sin(u.y*5.2+t*.23+f.b*1.5),cos(u.x*4.4-t*.19+f.b))*.0062)*new_*mot*(1.+bass*.5)-G*.0035*mot;
  f=texture(form,u).rgb;g=(f.rg-.5)*2.;vec3 c=texture(img,u,-.4).rgb;return vec4(c,f.b);}
vec4 place(vec2 p,vec2 q){new_=smoothstep(40.,47.,t);float grade_=grade*(.45+.55*new_);
  if(has<.5){float h=wave(q);return vec4(mix(D,mix(B,A,h*h),h*.8),h);}
  float z=.012,H=wave(q);vec2 G=vec2(wave(q+vec2(z,0.))-H,wave(q+vec2(0.,z))-H)/z;float old=new_*grade;G*=old;
  float a=max(0.,t-40.)/34.,n0=floor(a),x=a-n0;vec2 g0,g1,N=vec2(.36,.93);vec4 s0=length_(p,n0,x,G,g0),s1=length_(p,n0+1.,x-1.,G,g1);
  float al=dot(q,vec2(.93,-.36)),lie=mix(-1.30,1.30,clamp(x*1.05-.05,0.,1.))*(.36*asp*.5+.76)-dot(q,N)-.13*sin(al*1.9+n0*2.+t*.03)-.05*sin(al*4.3-t*.045)+(s1.a-.5)*.09,on=smoothstep(-.012,.030,lie);
  float under=exp(min(lie,0.)*9.)*(1.-on),roll=exp(-pow((lie-.055)/.05,2.))*on;
  vec3 c=mix(s0.rgb*(1.-.72*under),s1.rgb,on);float h=mix(s0.a,s1.a,on);vec2 g=mix(g0,g1,on)+N*clamp((lie-.055)/.05,-1.,1.)*roll*.16;c+=(A*.55*smoothstep(.0,.9,.5+.5*sin(al*2.7+n0))+B*.6)*roll*(1.-h)*.8;h=mix(h,max(h,.62),roll);float l=max(c.r,max(c.g,c.b));
  vec3 vv=mix(D*.55,B,smoothstep(.02,.42,l));vv=mix(vv,A,smoothstep(.34,.86,l));vv+=C*smoothstep(.8,1.05,l)*.1;c=mix(c,vv,grade_);
  vec2 lamp=vec2(.55*asp*sin(t*.11+seed),.3*sin(t*.083+1.3)-.12),d=lamp-q;float near=exp(-dot(d,d)/(.42+.16*bass));
  vec3 n=normalize(vec3(-g*3.4-G*.16,1.)),dir=normalize(vec3(d,.55));float slope=dot(n,dir)-dir.z,k=grade_*(.7+.5*e);
  c*=max(.12,1.+k*(slope*1.25+near*.5*(1.-.7*l)-.3));
  float run=dot(q,vec2(.94,-.34)),way=run+(h-.5)*.5+g.y*.16,s=mod(t*.05,1.)*3.6-1.8,s2=mod(t*.034+.5,1.)*3.6-1.8;
  float sheen=exp(-pow((way-s)/.26,2.))+.6*exp(-pow((way-s2)/.42,2.)),body=smoothstep(.14,.9,h),spec=pow(clamp(dot(n,normalize(dir+vec3(0,0,1))),0.,1.),20.);
  vec2 along=normalize(vec2(-g.y,g.x)+vec2(.5,-.18));float thread=noise(vec2(dot(q,along)*9.,dot(q,vec2(-along.y,along.x))*170.))-.5; // the fibres catch the light
  c+=mix(A,C,.55)*body*(sheen*.17+spec*near*.12)*k*(.35+l)*(1.+.5*thread*old);c*=1.+.10*(H-.5)*old;
  c+=vec3(.002,.004,.014)*old*(1.-smoothstep(.0,.3,l));c*=(1.-.42*grade_*smoothstep(.25,1.05,length(q*vec2(.8,1.))))*(1.+.06*hit*body);return vec4(c,h);}`,
    // Polished liquid metal: a heavy, slow surface that mirrors a dark photo studio with a few lamps.
    chrome: `float pool(vec2 q){vec2 w=rot(-.38)*q;w+=vec2(.30*sin(w.y*2.3+t*.034+seed),.15*sin(w.x*1.6-t*.029));w+=vec2(.09*sin(w.y*5.3-t*.037),.06*sin(w.x*3.4+t*.031+seed));return sin(w.y*4.6+.9*sin(w.x*1.1+t*.019)-t*.043)*.46+sin(w.y*8.7-w.x*1.3+t*.031)*.16*(.5+.5*sin(w.x*1.7+1.))+sin(w.x*1.9+t*.025)*.22;}
vec4 place(vec2 p,vec2 q){float z=.008,h=pool(q),dx=(pool(q+vec2(z,0.))-h)/z,dy=(pool(q+vec2(0.,z))-h)/z;vec3 n=normalize(vec3(-dx*.42,-dy*.42,1.)),r=reflect(normalize(vec3(q*.35,-1.)),n);
  float s=.018+.03*(1.-n.z),up=-r.y+.10*r.x,ac=r.x;
  float key=smoothstep(.16-s,.16+s,up)*exp(-(up-.16)*2.6),rim=smoothstep(.72-s*2.,.72+s*2.,up)*exp(-(up-.72)*5.)*.7,low=smoothstep(-.20+s,-.20-s,up)*exp((up+.20)*4.5)*.40,side=smoothstep(.56-s,.56+s,abs(ac))*exp(-(abs(ac)-.56)*5.)*.42;
  float hh=clamp(.5+.62*h,0.,1.),fres=pow(1.-max(n.z,0.),2.),v=.045+.06*fres+max(max(key,rim),max(low,side))*(.84+.20*e)*(1.+.06*hit);v*=.62+.5*hh+.06*bass*hh;
  float dark=1.-.55*smoothstep(.25,1.1,length((q-vec2(.10*sin(t*.05),0.))*vec2(.72,1.)));
  vec3 c=mix(D,B,smoothstep(.02,.32,v));c=mix(c,A,smoothstep(.26,.86,v));c+=C*smoothstep(.75,1.1,v)*.22;return vec4(c*dark*.8,hh);}`,
    // Night clouds in front of the moon: silver where they are thin, blue black where they are thick.
    moon: `float veil(vec2 q){return fbm(q*vec2(1.15,1.9)+vec2(t*.016+seed,-t*.003)+.35*vec2(sin(q.y*2.+t*.02),0.));}
vec4 place(vec2 p,vec2 q){float sd=sin(seed*5.)>0.?1.:-1.;vec2 m=vec2(sd*.27*asp,-.21+.012*sin(t*.03))-par*.012,d=m-q;float big=clamp(asp*.62+.22,.5,1.),r=length(d)/big,w=veil(q),w2=veil(q+d/(length(d)+.10)*.10),fine=fbm(q*vec2(3.1,5.4)+vec2(t*.034,seed)+w*1.6);
  float thick=smoothstep(.36,.66,w*.8+fine*.24),edge=clamp((w-w2)*6.+.16,0.,1.),glow=exp(-r*2.1)*.75+exp(-r*r*16.)*.5;glow*=1.+.12*bass+.05*hit;
  vec3 c=mix(D*1.6,B*.62,smoothstep(.7,-.6,q.y)*.55+.25*exp(-r*1.4));c+=A*glow*.30*(1.-.45*thick);
  float disc=smoothstep(.146,.126,r),sea=fbm((q-m)*8.+3.);c=mix(c,mix(C,A,.7)*(.84-.14*smoothstep(.38,.66,sea))*(1.-.22*r*r/.02),disc*(1.-.60*thick));
  vec3 cloud=mix(D*1.35,B*.75,.28+.5*fine);cloud+=A*edge*glow*.88;c=mix(c,cloud,thick*.82);c+=A*.045*smoothstep(.45,.8,fine)*exp(-r*1.2);
  c*=(.94+.14*e)*(1.-.45*smoothstep(.35,1.15,length(q*vec2(.72,1.))));return vec4(c,clamp(thick*.75+fine*.3,0.,1.));}`,
    // Sun at the waterline. Clouds are near, the sky is far.
    sunset: `vec4 place(vec2 p,vec2 q){float hz=.2,y=q.y-hz,sd=sin(seed*3.)>0.?1.:-1.;vec2 sun=vec2(sd*(.2*asp),hz-.062+.01*sin(t*.05));float up=clamp(-y/.7,0.,1.);
  vec3 sky=mix(mix(A,B,smoothstep(0.,.42,up)),D,smoothstep(.26,.95,up))*(.86-.2*up);float r=length(q-sun);
  sky+=A*exp(-r*r/.1)*(.3+.12*e)+A*exp(-abs(y)*9.)*.12;
  float n=fbm(vec2(q.x*1.3+t*.012+seed,q.y*6.8-t*.004)),m=fbm(vec2(q.x*2.9-t*.017,q.y*13.+4.)),cl=smoothstep(.4,.74,n*.72+m*.36)*smoothstep(-.02,-.14,y);
  vec3 ball=mix(vec3(1.,.5,.17),vec3(.93,.2,.07),smoothstep(-.075,.06,q.y-sun.y));sky=mix(sky,ball,smoothstep(.092,.086,r));
  float rim=smoothstep(.36,.5,n)*(1.-smoothstep(.5,.72,n));vec3 cc=mix(mix(B,D,.62),A*1.1,rim*exp(-r*1.5)*.95);sky=mix(sky,cc,cl*(r<.1?.55:.86));
  vec3 c=sky;float h=.15+.85*cl;
  if(y>0.){float k=y/.3,d=.05/(k*.3+.05),x=(q.x-sun.x)*d*22.,row=d*30.;float w=noise(vec2(x*.8+t*.35,row*3.2-t*.9))*.65+noise(vec2(x*2.3-t*.5,row*7.-t*1.7))*.35;float wide=.05+.17*k,path=exp(-pow((q.x-sun.x)/wide,2.)),glint=smoothstep(.5,.66,w);
    c=mix(mix(A,B,.66)*.8,D*1.1,smoothstep(0.,.8,k));c+=mix(A,C,.35)*path*glint*(.95-.5*k)*(.8+.35*e)*(1.+.06*hit);c+=A*.1*smoothstep(.55,.8,w)*(1.-.8*k);h=.2+.4*w*(1.-k*.6);}
  c=mix(c,A*.95,exp(-y*y/.00006)*.35);c*=.8-.34*smoothstep(.35,1.1,length(q*vec2(.7,1.)));return vec4(c,h);}`,
    // Light through slow fog, from a window high on one side.
    beams: `vec4 place(vec2 p,vec2 q){float sd=sin(seed)>0.?1.:-1.;vec2 s=vec2(sd*.62*asp,-.86),d=q-s;float a=atan(d.x*sd*-1.,d.y),r=length(d);
  float w=0.;w+=smoothstep(.3,1.,sin(a*13.+t*.06+seed)*.5+.5)*.6;w+=smoothstep(.4,1.,sin(a*23.-t*.09+2.)*.5+.5)*.34;w+=.25*noise(vec2(a*40.+t*.05,1.));w*=.62+.38*noise(vec2(a*19.-t*.07,r*1.3-t*.05));w*=smoothstep(1.35,.45,abs(a-.52)*1.9);
  float fog=fbm(q*1.7+vec2(t*.03,-t*.014)+seed),fg=fbm(q*3.4+vec2(-t*.05,t*.02)+fog*1.4);float beam=w*exp(-r*.78)*(.5+1.15*fog)*(1.15+.7*e);
  vec3 c=mix(D,B,.26+.55*fog*smoothstep(1.1,-.3,q.y));beam*=1.+.06*hit;c+=A*beam*.76*(1.+.1*bass);c+=C*pow(beam,2.2)*.2;c+=A*.13*smoothstep(.52,.9,fg)*smoothstep(-.15,.55,q.y);
  c*=1.-.45*smoothstep(.3,1.15,length(q*vec2(.72,1.)));return vec4(c,clamp(fog*.62+beam*.8,0.,1.));}`,
    // Large petals, close to the lens and out of focus, with morning light coming through them.
    petals: `float petal(vec2 q,vec2 c,float a,float s,float soft,out vec2 l){l=rot(a)*(q-c)/s;l.x+=.16*l.y*l.y;float y=l.y*.5+.5,w=.60*pow(max(y,0.),.62)*sqrt(max(0.,1.-pow(y,5.)))+.0001,nick=.13*exp(-l.x*l.x*90.);float d=max(abs(l.x)-w,l.y-(1.-nick));return smoothstep(soft,-soft,d);}
vec4 place(vec2 p,vec2 q){vec3 c=mix(C,D,smoothstep(-.7,.7,q.y+.4*sin(q.x*1.2+t*.05)));float h=.12;vec2 sun=vec2(-.34*asp,-.52);c=mix(c,vec3(1.,.985,.955),.7*blob(q-sun,.7));
  for(int i=0;i<7;i++){float f=float(i),r=hash(vec2(f,3.7)),r2=hash(vec2(f,9.1)),far=1.-f/6.;vec2 a0=vec2((fract(f*.618+.18)-.5)*1.30*asp,(fract(f*.382+r*.3)-.5)*1.25);if(i==6)a0=vec2(-.40*asp,.40);a0+=vec2(sin(t*.047+f*2.),cos(t*.039+f*1.7))*.075+par*(.006+.022*(1.-far));
    float s=.27+.17*(1.-far)+.05*r2,an=(i==6?-1.05:f*2.4+r)+.22*sin(t*.043+f),soft=.05+.13*far+.05*r;vec2 l,l2;float sh=petal(q-vec2(.018,.04),a0,an,s*1.05,soft*2.2,l2),m=petal(q,a0,an,s,soft,l);
    float root=smoothstep(.5,-1.,l.y),vein=noise(vec2(atan(l.x,l.y+1.35)*26.,f*7.))*.5+noise(vec2(atan(l.x,l.y+1.35)*55.,f*3.))*.3,cup=smoothstep(.0,.6,abs(l.x));
    vec3 pc=mix(mix(C,A,.52),A,.35*r2+.25*cup);pc=mix(pc,B,root*.7);pc*=1.-.05*vein*smoothstep(1.,.0,l.y);pc=mix(pc,vec3(1.,.97,.95),.34*exp(-dot(q-sun,q-sun)*.9)*(1.-root));
    c=mix(c,c*mix(vec3(1.),B,.42),sh*.46);c=mix(c,pc,m*(.96-.38*far));h=mix(h,.25+.1*f,m);}
  c=mix(c,C,.12+.06*e);c*=1.+.02*hit;return vec4(min(c,vec3(1.)),h);}`,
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
