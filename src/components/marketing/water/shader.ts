// Fragment shader for the hero water cluster: raymarched water spheres bonded by
// liquid strands, with two-sided refraction, thickness-based blue absorption,
// studio reflections and caustics on a reflective water surface.
export const WATER_FRAG = `precision highp float;
uniform vec2 R;uniform float T;uniform float Z;
const int ND=16;
vec3 b0,b1,b2,b3,b4,b5,e1,e2,e3,e4;
vec3 dp[ND];float dr[ND];
const vec3 PV=vec3(.2,0.,.1);
const float PY=-1.46;
const vec3 LD=vec3(-.32,.92,.22);
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 rY(vec3 p,float a){float c=cos(a),s=sin(a);p-=PV;return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)+PV;}
void setup(float t){
 float ang=.5*sin(t*.23),bob=.06*sin(t*.5);
 b0=rY(vec3(-.82+.16*sin(t*.7),-.15+.12*sin(t*.9)+bob,.05+.15*cos(t*.6)),ang);
 b1=rY(vec3(.5+.14*cos(t*.6),.02+.14*sin(t*.8+1.)+bob,-.5+.12*sin(t*.5)),ang);
 b2=rY(vec3(.18+.2*sin(t*.5+2.),.98+.16*cos(t*.7)+bob,-.05+.15*sin(t*.8)),ang);
 b3=rY(vec3(1.6+.22*sin(t*.55+1.),.2+.2*sin(t*.75)+bob,.12+.2*cos(t*.65)),ang);
 b4=rY(vec3(.2+.16*cos(t*.65+3.),-.88+.07*sin(t*.8)+bob,.66+.12*sin(t*.7)),ang);
 b5=rY(vec3(-1.55+.25*cos(t*.5),-1.05+.08*sin(t)+bob,.9+.2*sin(t*.6)),ang);
 e1=b0+rY(vec3(-1.+.15*sin(t*.9),1.12+.1*cos(t),.2),ang)-PV;
 e2=b2+rY(vec3(.36+.12*sin(t*.8),.8+.08*sin(t*1.2),.05),ang)-PV;
 e3=b3+rY(vec3(.58,-.6+.1*sin(t),.3),ang)-PV;
 e4=b2+rY(vec3(-.62,.62+.1*cos(t*1.1),.2),ang)-PV;
 for(int i=0;i<ND;i++){float f=float(i);
  float a=h1(f+1.)*6.283+t*(.06+.08*h1(f+7.));
  float rad=1.15+1.05*h1(f+3.);
  float y=mod(h1(f+5.)*3.3+t*(.12+.1*h1(f+9.)),3.3)-1.25;
  dp[i]=vec3(cos(a)*rad*1.1+.15,y+.12*sin(t*1.3+f),sin(a)*rad*.5+.25);
  dr[i]=(.024+.07*pow(h1(f+11.),2.2))*smoothstep(-1.25,-1.,y)*(1.-smoothstep(1.55,2.05,y));}
}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float seg(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h*h*(3.-2.*h));}
float curl(vec3 p,vec3 a,vec3 b,vec3 bend,float re,float rm){vec3 m1=mix(a,b,.33)+bend,m2=mix(a,b,.66)+bend*.8;return min(min(seg(p,a,m1,re,rm),seg(p,m1,m2,rm,rm*.9)),seg(p,m2,b,rm*.9,re));}
float balls(vec3 p){
 float d=length(p-b0)-.82;
 d=smin(d,length(p-b1)-.76,.1);
 d=smin(d,length(p-b2)-.5,.1);
 d=smin(d,length(p-b3)-.46,.08);
 d=smin(d,length(p-b4)-.52,.11);
 d=smin(d,length(p-b5)-.27,.05);
 d=min(d,length(p-e1)-.1);d=min(d,length(p-e2)-.075);d=min(d,length(p-e3)-.06);d=min(d,length(p-e4)-.05);
 return d;}
float strands(vec3 p){float tt=T*.7;float br=.022+.008*sin(T*1.3);
 float d=curl(p,b0,b4,vec3(.25*sin(tt),.1,.2*cos(tt*.8)),.07,br);
 d=min(d,curl(p,b1,b3,vec3(.05,.24*sin(tt*.7+1.),.14),.07,br));
 d=min(d,curl(p,b0,e1,vec3(.25*sin(tt*.6),.05,.12*cos(tt)),.06,.014));
 d=min(d,curl(p,b2,e2,vec3(-.18+.1*sin(tt),.02,0.),.045,.012));
 d=min(d,curl(p,b3,e3,vec3(.12,.12*cos(tt*.7),0.),.045,.011));
 d=min(d,curl(p,b4,b5,vec3(-.1,-.16*sin(tt*.5),.05),.055,br*.85));
 d=min(d,curl(p,b2,e4,vec3(.05,.14*sin(tt*.8),0.),.04,.01));
 return d;}
float drops(vec3 p){float d=1e3;for(int i=0;i<ND;i++)d=min(d,length(p-dp[i])-dr[i]);return d;}
float map(vec3 p){float bb=length(p-vec3(.15,0.,.15))-3.3;if(bb>.4)return bb;
 return min(smin(balls(p),strands(p),.07),drops(p));}
vec3 nrm(vec3 p){vec2 e=vec2(.0009,-.0009);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 sky(vec3 d){
 vec3 c=mix(vec3(.78,.86,.95),vec3(1.02),smoothstep(-.02,.3,d.y));
 vec2 a=vec2(atan(d.x,d.z),d.y);
 c+=2.4*smoothstep(.05,0.,length(max(abs(a-vec2(-.55,.62))-vec2(.34,.1),0.))-.04);
 c+=1.2*smoothstep(.05,0.,length(max(abs(a-vec2(1.25,.32))-vec2(.09,.25),0.))-.03);
 c+=.5*smoothstep(.08,0.,length(max(abs(a-vec2(2.6,.4))-vec2(.3,.08),0.))-.03);
 return c;}
vec3 waterFar(vec3 d){return mix(vec3(.30,.55,.92),vec3(.80,.89,.99),smoothstep(-.02,-.6,d.y));}
float caust(vec3 q){
 float c=0.,s=0.;vec3 L=normalize(LD);
 vec3 cs[6];float rs[6];cs[0]=b0;rs[0]=.82;cs[1]=b1;rs[1]=.76;cs[2]=b2;rs[2]=.5;cs[3]=b3;rs[3]=.46;cs[4]=b4;rs[4]=.52;cs[5]=b5;rs[5]=.27;
 for(int i=0;i<6;i++){vec3 cc=cs[i];vec3 pr=cc-L*(cc.y-PY)/L.y;vec2 dd=(q.xz-pr.xz)/rs[i];float r2=dot(dd,dd);
  float h=clamp((cc.y-rs[i]-PY)/1.6,0.,1.);
  c+=exp(-r2*9.)*(1.6-h)*.9+exp(-pow(sqrt(r2)-.55,2.)*60.)*.25;
  s=max(s,exp(-r2*1.4)*(1.-h*.6));}
 return c-s*1.6;}
vec3 water(vec3 q,vec3 rd,vec3 n){
 float d=length(q.xz-vec2(.2,.3));
 vec3 body=mix(vec3(.70,.84,.985),vec3(.93,.965,1.),smoothstep(2.5,8.,d+abs(q.z)*.3));
 float k=caust(q);
 body+=vec3(.55,.78,1.)*max(k,0.)*.55;body*=1.+min(k,0.)*.09;
 return body;}
vec3 bgTrace(vec3 o,vec3 d){
 if(d.y<-.001){float t=(PY-o.y)/d.y;vec3 q=o+d*t;vec3 w=water(q,d,vec3(0,1,0));return mix(w,vec3(.16,.40,.82),smoothstep(4.,12.,t)*.9);}
 return sky(d);}
float march(vec3 ro,vec3 rd,float tmax,int steps,out bool hit){float t=0.;hit=false;for(int i=0;i<110;i++){if(i>=steps)break;float d=map(ro+rd*t);if(d<.0006*(1.+t*.25)){hit=true;break;}t+=d;if(t>tmax)break;}return t;}
vec3 shade(vec3 p,vec3 rd,bool full){
 vec3 n=nrm(p);float c=max(dot(n,-rd),0.);
 float sb=strands(p),bl=balls(p),dd=drops(p);
 float F=.02+.98*pow(1.-c,5.);
 vec3 rf=reflect(rd,n);vec3 refl=bgTrace(p,rf);
 vec3 r1=refract(rd,n,1./1.333);
 float th=.3;vec3 pe=p;vec3 ne=-n;
 if(full){float t=.02;for(int i=0;i<28;i++){float d=-map(p+r1*t);if(d<.001)break;t+=max(d,.01);if(t>2.4)break;}
  th=t;pe=p+r1*t;ne=-nrm(pe);}
 else th=1.-c;
 vec3 r2=refract(r1,ne,1.333);if(dot(r2,r2)<.01)r2=reflect(r1,ne);
 vec3 tr;tr.r=bgTrace(pe,normalize(r2+ne*.004)).r;tr.g=bgTrace(pe,r2).g;tr.b=bgTrace(pe,normalize(r2-ne*.004)).b;
 float isStrand=(sb<bl-.003&&sb<dd)?1.:0.;
 vec3 absorb=mix(vec3(1.25,.62,.16),vec3(.5,.24,.06),isStrand);
 tr*=exp(-absorb*th*.85);
 tr+=vec3(.25,.5,.95)*.10*(1.-isStrand);
 vec3 col=mix(tr,refl,F);
 float sp=pow(max(dot(rf,normalize(vec3(-.5,.72,.48))),0.),900.)*6.+pow(max(dot(rf,normalize(vec3(.78,.32,.55))),0.),300.)*1.2;
 col+=sp;
 col+=vec3(.6,.82,1.)*pow(max(dot(n,normalize(vec3(.25,-.9,.4))),0.),6.)*.35*(1.-F);
 return col;}
vec3 render(vec2 uv){
 vec3 ro=vec3(0.,1.0,6.6),ta=vec3(-.15,-.22,0.);
 vec3 fw=normalize(ta-ro),ri=normalize(cross(fw,vec3(0,1,0))),up=cross(ri,fw);
 vec3 rd=normalize(uv.x*ri+uv.y*up+2.1*fw);
 float tp=rd.y<0.?(PY-ro.y)/rd.y:1e9;
 bool hit;float t=march(ro,rd,min(tp,14.),100,hit);
 if(hit)return shade(ro+rd*t,rd,true);
 if(tp<1e8){
  vec3 q=ro+rd*tp;vec2 w=q.xz;float tt=T;
  vec3 n=vec3(.006*sin(w.x*2.4+tt*.9)+.004*sin(w.x*5.5-tt*1.2+w.y*2.),1.,.012*sin(w.y*3.1+tt*.8)+.006*sin(w.y*7.+w.x*2.5+tt));
  vec2 c0=w-vec2(.2,.35);float rr=length(c0);n.xz+=.014*sin(rr*8.-tt*1.6)*exp(-rr*.5)*c0/max(rr,.001);
  n=normalize(n);vec3 r=reflect(rd,n);
  bool h2;float t2=march(q+r*.02,r,8.,64,h2);
  vec3 refl=h2?shade(q+r*(t2+.02),r,false):sky(r);
  float F=.03+.97*pow(1.-max(dot(n,-rd),0.),5.);
  vec3 col=mix(water(q,rd,n),refl,.18+.55*F);
  col=mix(col,vec3(1.),smoothstep(6.,10.5,tp));
  return col;}
 return vec3(1.);}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)/Z;
 setup(T);
 vec3 col=render(uv);
 float k=1.5;col=(1.-exp(-col*k))/(1.-exp(-k));
 col=mix(col,vec3(1.),smoothstep(.3,.5,abs(uv.x*Z-.02))+smoothstep(-.3,-.48,uv.y*Z));
 col+=(fract(sin(dot(gl_FragCoord.xy+fract(T)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.008;
 col.b=max(col.b,max(col.r,col.g));
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;

export const WATER_VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
