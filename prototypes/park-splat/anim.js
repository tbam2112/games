/* Splat in the park: animation engine. Everything is a pure function of time, so any frame can be drawn on its own.
   Anim.flight(...)  birds cross the upright screen and drop on squares
   Anim.scene(...)   "day ruined" scene for one thing                                                       */
window.Anim=(()=>{
const TAU=Math.PI*2,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,seg=(t,a,b)=>cl((t-a)/(b-a));
const io=x=>x*x*(3-2*x),out=x=>1-(1-x)**3,inn=x=>x*x*x,back=x=>1+2.7*(x-1)**3+1.7*(x-1)**2;
const S=(t,a,b)=>io(seg(t,a,b)),rng=n=>{let s=n*9301+49297;return()=>(s=(s*9301+49297)%233280)/233280};
const tone=(h,k)=>{const n=parseInt(h.slice(1),16),f=v=>Math.round(k<0?v*(1+k):v+(255-v)*k);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
const fill=(c,f)=>{c.fillStyle=f;c.fill()},ell=(c,x,y,a,b,f,r=0)=>{c.beginPath();c.ellipse(x,y,Math.abs(a),Math.abs(b),r,0,TAU);fill(c,f)};
const line=(c,p,w,s)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.lineWidth=w;c.strokeStyle=s;c.lineCap=c.lineJoin='round';c.stroke()};
const rr=(c,x,y,w,h,r,f)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(f)fill(c,f)};
const at=(c,x,y,r,s,f)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(...(Array.isArray(s)?s:[s,s]));f();c.restore()};
const grad=(c,x0,y0,x1,y1,...k)=>{const g=c.createLinearGradient(x0,y0,x1,y1);k.forEach((v,i)=>g.addColorStop(i/(k.length-1),v));return g};

/* ================= droppings ================= */
/* a gloopy patch: r is its half width, drip 0-1 lets it run downhill */
function goo(c,x,y,r,drip=1,seed=1,flat=1){const q=rng(seed),n=11,pt=[];for(let i=0;i<n;i++){const a=i/n*TAU,k=r*(.78+q()*.42);pt.push([Math.cos(a)*k,Math.sin(a)*k*.62*flat])}
 const runs=[-.55,-.08,.42].map((k,i)=>[k*r,(.55+q()*.95)*r*drip,r*(.15+q()*.07)]);
 const shape=(dx,dy)=>{c.beginPath();for(let i=0;i<n;i++){const a=pt[i],b=pt[(i+1)%n],m=[(a[0]+b[0])/2+dx,(a[1]+b[1])/2+dy];i?0:c.moveTo((pt[n-1][0]+a[0])/2+dx,(pt[n-1][1]+a[1])/2+dy);c.quadraticCurveTo(a[0]+dx,a[1]+dy,...m)}c.closePath();for(const[u,l,w]of runs){c.moveTo(u-w+dx,dy);c.lineTo(u-w*.8+dx,l+r*.25+dy);c.arc(u+dx,l+r*.25+dy,w,Math.PI,0,true);c.lineTo(u+w+dx,dy)}};
 at(c,x,y,0,1,()=>{shape(r*.05,r*.12);fill(c,'#1d2a1840');shape(0,0);fill(c,'#fbf9ec');c.save();shape(0,0);c.clip();ell(c,-r*.1,r*.62,r*1.1,r*.42,'#d9d6c066');ell(c,-r*.3,-r*.34,r*.42,r*.1,'#fff');c.restore();
 c.beginPath();c.moveTo(-r*.42,-r*.05);c.bezierCurveTo(-r*.3,-r*.42,r*.28,-r*.34,r*.36,-r*.06);c.bezierCurveTo(r*.4,r*.2,r*.02,r*.05,-r*.06,r*.3);c.bezierCurveTo(-r*.2,r*.32,-r*.5,r*.2,-r*.42,-r*.05);fill(c,'#6d5f3c');ell(c,-r*.05,-r*.14,r*.16,r*.06,'#93855a',-.2)})}
/* one falling dropping, stretched by its speed */
function drop(c,x,y,r,v){const l=r*(1.5+v*2.4);c.beginPath();c.moveTo(x,y-l);c.bezierCurveTo(x+r*.35,y-l*.45,x+r,y-r*.5,x+r*.92,y+r*.15);c.bezierCurveTo(x+r*.75,y+r*1.1,x-r*.75,y+r*1.1,x-r*.92,y+r*.15);c.bezierCurveTo(x-r,y-r*.5,x-r*.35,y-l*.45,x,y-l);fill(c,'#fbf9ec');ell(c,x+r*.3,y+r*.28,r*.42,r*.36,'#d3cfb4');ell(c,x-r*.12,y+r*.1,r*.36,r*.3,'#6d5f3c');for(const[k,m]of[[1.5,.24],[2.3,.15]])ell(c,x+Math.sin(k*9)*r*.4,y-l*k*.75,r*m,r*m*1.6,'#fbf9ec')}

/* ================= birds: side on, facing right, about 100 units long ================= */
/* wing: ph drives a beat with the tip trailing the wrist; amp 0 is a flat glide; fold 0-1 tucks it in */
function wing(c,x,y,L,ph,amp,fold,col,far){const b=far?-.2:.16,u=Math.sin(ph)*amp-b,tip=Math.sin(ph-.85)*amp-b*.8,k=1-fold*.72,sh=Math.cos(ph)*amp;
 const f=[x+13,y-1],r=[x-24,y+3],w=[x+9+L*.12*k-fold*20,y-u*L*.55*k],p=[w[0]-L*(.34+.2*Math.abs(tip)+fold*.35)-4,w[1]-(tip*L*.62)*k+(fold*8)],n=7;
 const tr=q=>{const a=1-q,m=[w[0]-L*.5*k-10,w[1]+ (r[1]-w[1])*.25+L*.1];return[a*a*p[0]+2*a*q*m[0]+q*q*r[0],a*a*p[1]+2*a*q*m[1]+q*q*r[1]]};
 const path=()=>{c.beginPath();c.moveTo(...f);c.quadraticCurveTo(x+17+sh*3,(f[1]+w[1])/2,...w);c.quadraticCurveTo(w[0]-L*.1,w[1]-tip*L*.36*k,...p);let l=p;for(let i=1;i<=n;i++){const e=tr(i/n),dx=e[0]-l[0],dy=e[1]-l[1];c.quadraticCurveTo(l[0]+dx*.35-dy*.3-3,l[1]+dy*.35+dx*.12+2,...e);l=e}c.closePath()};
 path();fill(c,far?col[3]:col[0]);c.save();path();c.clip();
 /* flight feathers */for(let i=0;i<=n;i++){const e=tr(i/n),s=i<4?w:[mix(w[0],f[0],(i-3)/5),mix(w[1],f[1],(i-3)/5)];line(c,[mix(s[0],e[0],.45),mix(s[1],e[1],.45),e[0],e[1]],1.3,far?'#0002':col[1])}
 /* dark tips and pale coverts */c.beginPath();c.moveTo(...p);c.lineTo(...tr(.16));c.lineTo(...tr(.38));c.lineTo(mix(p[0],w[0],.35),mix(p[1],w[1],.35));c.closePath();fill(c,far?'#0002':col[1]);
 if(!far){line(c,[f[0],f[1]+1,w[0]-2,w[1]+3,mix(w[0],p[0],.4),mix(w[1],p[1],.4)+2],L*.13,col[2]);if(col[4])for(const q of[.38,.62])line(c,[mix(w[0],tr(.35)[0],q+.1),mix(w[1],tr(.35)[1],q+.1),mix(f[0],r[0],q+.12),mix(f[1],r[1],q+.12)],3.4,col[4])}
 c.restore()}
const tail=(c,x,y,l,w,col,spread=1)=>{for(let i=-2;i<=2;i++){const a=i*.13*spread;line(c,[x,y,x-Math.cos(a)*l,y+Math.sin(a)*l+2],w,i%2?col[1]:col[0])}};
const BIRD={
robin(c,o){const W=['#5a4d44','#3b322c','#75655a','#3f362f'];wing(c,2,-7,48,o.ph,o.amp,o.fold,W,1);tail(c,-30,2,30,6,['#3b322c','#4a3f38'],.5);
 const body=()=>{c.beginPath();c.moveTo(41,-15);c.bezierCurveTo(37,-31,15,-31,7,-18);c.bezierCurveTo(-8,-18,-26,-9,-36,0);c.bezierCurveTo(-30,14,-6,21,12,17);c.bezierCurveTo(31,12,43,0,41,-15)};
 body();fill(c,grad(c,0,-30,0,20,'#6d5e53','#54473e'));c.save();body();c.clip();ell(c,22,7,25,20,grad(c,0,-14,0,22,'#f47a35','#cf4a1c'),-.35);ell(c,-22,14,18,9,'#efe6da',-.2);ell(c,27,-21,18,13,'#332b27');ell(c,30,-10,5,2,'#f3ece2',.3);c.restore();
 line(c,[-12,16,-22,19],2.5,'#c98a35');ell(c,31,-19,5.4,5.4,'#f6f1e6');ell(c,31.6,-19,3.8,3.8,'#17110d');ell(c,33,-20.4,1.2,1.2,'#fff');
 c.beginPath();c.moveTo(39,-21);c.quadraticCurveTo(48,-19,53,-13);c.quadraticCurveTo(45,-12,40,-13);fill(c,'#f2b233');line(c,[41,-15.5,50,-14],1,'#a56f12');
 wing(c,1,-7,48,o.ph,o.amp,o.fold,W)},
goose(c,o){const W=['#94785a','#4c3c2d','#b39a7b','#5f4c39'],n=o.neck||0;wing(c,-4,-6,84,o.ph,o.amp,o.fold,W,1);tail(c,-42,-1,20,7,['#211c18','#3a322b'],.8);
 const body=()=>{c.beginPath();c.moveTo(34,-9);c.bezierCurveTo(20,-20,-14,-18,-46,-3);c.bezierCurveTo(-34,13,-2,20,18,13);c.bezierCurveTo(30,8,38,2,34,-9)};
 body();fill(c,grad(c,0,-18,0,18,'#a08364','#d9c6a8'));c.save();body();c.clip();ell(c,-42,9,17,13,'#fbf7ee');for(let i=0;i<5;i++)line(c,[-22+i*11,2,-26+i*11,12],2.6,'#a88c6c66');c.restore();line(c,[-30,9,-44,12],3.5,'#2a2420');
 /* neck, scarf, flying helmet and goggles */const hx=67,hy=-19+n;c.beginPath();c.moveTo(26,-8);c.bezierCurveTo(42,-8,48,-14+n,hx-7,hy+1);c.lineWidth=13;c.lineCap='round';c.strokeStyle='#1f1a17';c.stroke();c.beginPath();c.moveTo(30,-11);c.bezierCurveTo(42,-12,50,-19+n,hx-6,hy-3);c.lineWidth=3;c.strokeStyle='#4a4039';c.stroke();
 for(const[k,d]of[[0,0],[1,1.1]]){c.beginPath();c.moveTo(31,-9);for(let i=1;i<=7;i++)c.lineTo(31-i*6.4,-13-k*3-i*.9+Math.sin(o.t*17-i*.95+d)*i*.95);c.lineWidth=6.5-k;c.strokeStyle=k?'#ff6a4d':'#c9321d';c.lineJoin='round';c.stroke()}
 at(c,34,-8,.5,1,()=>rr(c,-4.5,-9,10,18,5,'#e8452f'));
 ell(c,hx,hy,12,10.5,'#1f1a17');c.beginPath();c.ellipse(hx-1,hy+4.6,6.5,4,.35,0,TAU);fill(c,'#fbf7ee');
 c.beginPath();c.moveTo(hx-12.5,hy+3);c.bezierCurveTo(hx-15,hy-15,hx+8,hy-17,hx+11,hy-3);c.quadraticCurveTo(hx,hy-6,hx-6,hy+7);c.closePath();fill(c,grad(c,hx,hy-14,hx,hy+6,'#a5672f','#6f3f18'));line(c,[hx-7,hy+5,hx-5,hy+10],2.6,'#6f3f18');
 line(c,[hx-13,hy-2,hx+5,hy-3],3.4,'#3c2412');ell(c,hx+6,hy-2.4,7.4,7,'#d8a13a');ell(c,hx+6.4,hy-2.2,5.4,5.1,grad(c,hx,hy-8,hx+8,hy+4,'#d8f6ff','#4fb4d4'));ell(c,hx+7.8,hy-1.4,2,2.4,'#14212a');line(c,[hx+3.4,hy-5,hx+5.8,hy-6],1.5,'#fff');
 c.beginPath();c.moveTo(hx+10.5,hy-1);c.quadraticCurveTo(hx+20,hy,hx+23,hy+5);c.quadraticCurveTo(hx+15,hy+7,hx+9,hy+6);fill(c,'#2b2622');
 wing(c,-5,-6,84,o.ph,o.amp,o.fold,W)},
pigeon(c,o){const W=o.pale?['#c9ccd2','#8b909b','#e0e2e6','#9da2ac','#6e747f']:['#8d9ab1','#4a5468','#b0bacb','#5f6b80','#3a4254'];wing(c,0,-8,62,o.ph,o.amp,o.fold,W,1);tail(c,-32,1,25,8,['#5b667a','#3c4456'],o.flare?1.9:.7);
 const body=()=>{c.beginPath();c.moveTo(42,-20);c.bezierCurveTo(38,-33,22,-32,18,-20);c.bezierCurveTo(6,-19,-22,-11,-38,0);c.bezierCurveTo(-28,15,-2,20,14,15);c.bezierCurveTo(32,9,37,-6,42,-20)};
 body();fill(c,grad(c,0,-30,0,18,o.pale?'#d9dbe0':'#8b98b0',o.pale?'#b4b9c3':'#a7b2c6'));c.save();body();c.clip();ell(c,29,-4,14,13,grad(c,20,-16,38,10,'#2f9d82','#8a5fb0'),-.5);ell(c,30,-24,14,11,o.pale?'#a3a8b3':'#5f6c84');c.restore();
 for(const k of[0,6])line(c,o.flare?[k,14,k+7,25]:[-10+k,14,-21+k,18],2.6,'#e07a72');ell(c,33,-24,4.4,4.4,'#ff9a3d');ell(c,33.6,-24,2.2,2.2,'#17110d');ell(c,34.3,-25,.9,.9,'#fff');
 ell(c,41.5,-23.5,3.2,2.4,'#f7f3ee',.4);c.beginPath();c.moveTo(41,-23);c.quadraticCurveTo(49,-22,51,-16);c.quadraticCurveTo(45,-17,41,-18);fill(c,'#4c4a52');
 wing(c,-1,-8,62,o.ph,o.amp,o.fold,W)}};
const shadow=(c,x,y,s,ph,k,a)=>at(c,x,y,0,[s,s*.8],()=>{const w=k*(.72+.28*Math.abs(Math.cos(ph)));c.globalAlpha=a;c.beginPath();c.ellipse(0,0,38,9,0,0,TAU);c.moveTo(14,0);c.quadraticCurveTo(4,-w*.7,-20,-w);c.quadraticCurveTo(-16,-w*.3,-14,0);c.quadraticCurveTo(-16,w*.3,-20,w);c.quadraticCurveTo(4,w*.7,14,0);fill(c,'#0c2414');c.globalAlpha=1});

/* ================= flight plans: where each bird is at time t (seconds) ================= */
function plan(kind,W,H,tg,o){const q=rng(o.seed||7),mx=tg.reduce((a,p)=>a+p.x,0)/tg.length,low=H*(o.onUp?.25:.4),birds=[],drops=[];let dur;
 const turn=(f,t)=>{const a=f(t-.03),b=f(t+.03);return Math.atan2(b[1]-a[1],Math.abs(b[0]-a[0])+.001)};
 const cross=(f,x,a,b)=>{for(let t=a;t<b;t+=.01)if(f(t)[0]>=x)return t;return b};
 if(kind=='robin'){dur=2.3;const v=W*.72,td=1.1,u=W*.0021,xy=t=>{const d=t-td,x=mx+d*v*(1+.12*d),k=Math.abs(d)/1.1;return[x,low-(low-H*.07)*io(cl(k))+Math.sin(t*10.5)*H*.012]};
  birds.push(t=>{const[x,y]=xy(t),cy=(t*1.75)%1,burst=S(cy,0,.1)*(1-S(cy,.62,.76));return{x,y,s:u*mix(.75,1,S(t,0,1)),r:turn(xy,t)*.8-.04,ph:t*TAU*8.5,amp:.25+burst*.75,fold:(1-burst)*.75,t}});drops.push({t:cross(t=>[xy(t)[0]],tg[0].x-W*.02,.2,2),b:0,k:0})}
 else if(kind=='geese'){dur=4.1;const td=2.05,v=W*.6,u=W*.00215,base=t=>{const d=t-td,x=mx+(d<0?v*(.1*d+.3*td*((1+d/td)**3-1)):d*v*(1+.1*d)),y=d<0?mix(low,H*.1,io(cl(-d/1.25)))-H*.02*Math.sin(t*2):low-H*.95*Math.max(0,d-.16)**1.9;return[x,y]};
  [[0,0],[-.92,-.4],[-.92,.4]].forEach(([i,j],n)=>{const lag=n*.05,near=t=>mix(.17,1,io(cl((t-lag)/1.85))),xy=t=>{const[x,y]=base(t-lag),k=near(t);return[x+i*u*100*k,y+j*u*100*k+Math.sin(t*3.1+n*2)*H*.006]};
   birds.push(t=>{const[x,y]=xy(t),dive=S(t,.85+lag,1.15+lag)*(1-S(t,td+.02,td+.32)),climb=S(t,td+.1,td+.4);return{x,y,s:u*near(t),r:cl(turn(xy,t),-.95,.6)*.92,ph:t*TAU*(climb?2.9:2.3)+n*.7,amp:mix(.85,.1,dive)+climb*.15,fold:dive*.42,neck:climb*3,a:seg(t,0,.35),t:t+n}});
   if(tg[n])drops.push({t:cross(xy,tg[n].x-W*.03,1.2,dur-.5),b:n,k:n})})}
 else{dur=3.7;const N=10,u=W*.00142;for(let n=0;n<N;n++){const m=n<tg.length?{x:tg[n].x,y:low*(.86+q()*.2)}:{x:mx+(q()-.5)*W*.62,y:low*(.45+q()*.85)},ar=.95+q()*.4,go=n<tg.length?1.72+n*.08:1.5+q()*.34,sx=-W*(.1+q()*.22),sy=m.y+(q()-.6)*H*.28,ph=q()*6,z=.82+q()*.36;
   let a=n/N*TAU+q()*.5;const ex=o.burst===false?m.x+W*1.15:m.x+Math.cos(a)*W*1.05,ey=o.burst===false?m.y-H*.22+q()*H*.1:m.y-Math.abs(Math.sin(a))*H*1.0-H*.12,z2=o.burst===false?z:z*(.55+q()*1.5),D=o.burst===false?1.9:1.15+q()*.55,dir=ex<m.x?-1:1;
   const xy=t=>{if(t<go){const e=out(cl(t/ar)),hv=S(t,ar-.3,ar);return[mix(sx,m.x,e)+Math.sin(t*5+ph)*W*.006*hv,mix(sy,m.y,io(cl(t/ar)))-Math.sin(cl(t/ar)*Math.PI)*H*.07+Math.sin(t*7+ph)*H*.011]}const e=cl((t-go)/D)**1.7;return[mix(m.x,ex,e),mix(m.y,ey,e)-Math.sin(e*Math.PI)*H*.05*(dir)]};
   birds.push(t=>{const[x,y]=xy(t),flare=S(t,ar-.4,ar-.1)*(1-S(t,go,go+.14)),off=S(t,go,go+.16);return{x,y,s:u*mix(z,z2,seg(t,go,go+D)**1.4),d:dir<0?mix(1,-1,off):1,r:mix(cl(turn(xy,t),-.8,.5)*.8,-.62,flare),ph:t*TAU*(6.2+flare*3+off*1.8)+ph,amp:.95,fold:0,flare:flare>.5,pale:n%5==3,t}});
   if(n<tg.length)drops.push({t:Math.max(ar+.12,1.4+n*.12),b:n,k:n})}}
 return{dur,birds,drops,kind}}
const KIND={robin:'robin',geese:'goose',pigeons:'pigeon'};
/* draws one frame of a flight; returns nothing, tells land(k) once per dropping */
function flightFrame(up,fl,P,tg,o,t,st){const W=o.W,H=o.H,uy=Math.max(W*.0125,4),put=(c,b)=>{const p=b(t);if(p.a===0)return;c.globalAlpha=p.a??1;at(c,p.x,p.y,p.r*(p.d<0?-1:1),[p.s*(p.d??1),p.s],()=>BIRD[KIND[P.kind]](c,p));c.globalAlpha=1};
 if(!o.onUp){const my=tg.reduce((a,p)=>a+p.y,0)/tg.length;P.birds.forEach((b,i)=>{const p=b(t);shadow(fl,p.x+W*.03,my+(P.kind=='geese'?[0,-1,1][i]*W*.085:P.kind=='pigeons'?((i*37)%11-5)*W*.022:0)-(o.fy||0)*S(t,P.dur-1.5,P.dur)*.5,p.s*.95,p.ph,{robin:34,geese:62,pigeons:42}[P.kind],.2*(p.a??1))})}
 const order=P.birds.map((b,i)=>i).sort((a,b)=>P.birds[a](t).s-P.birds[b](t).s);order.forEach(i=>put(up,P.birds[i]));
 for(const d of P.drops){const g=tg[d.k],p=P.birds[d.b](d.t),e=t-d.t;if(e<0)continue;const x0=p.x-p.s*18,y0=p.y+p.s*14,T1=o.onUp?.5:.4,T2=o.onUp?0:.16+.26*g.y/o.FH;
  if(e<T1){const k=e/T1,y=mix(y0,o.onUp?g.y:H+uy*2,k**1.75);drop(up,mix(x0,g.x,Math.min(1,k*1.3)),y,uy*mix(.7,1,k),k)}else if(e<T1+T2)drop(fl,g.x,mix(-uy*2,g.y,((e-T1)/T2)**.92),uy*1.25,1);
  const L=e-T1-T2;if(L>=0){if(st&&!st[d.k]){st[d.k]=1;o.land?.(d.k)}const c=o.onUp?up:fl,z=o.cell||W*.09;if(L<.5){const k=L/.5,qq=rng(d.k*13+5);c.globalAlpha=1-k*k;c.beginPath();c.ellipse(g.x,g.y,z*mix(.2,1.05,out(k)),z*mix(.14,.75,out(k)),0,0,TAU);c.lineWidth=z*.09*(1-k);c.strokeStyle='#fff';c.stroke();for(let i=0;i<11;i++){const a=qq()*TAU,v=(.55+qq()*.95)*z,h=(.35+qq()*.7)*z;ell(c,g.x+Math.cos(a)*v*out(k),g.y+Math.sin(a)*v*.6*out(k)-Math.sin(k*Math.PI)*h,z*.075*(1-k*.6),z*.075*(1-k*.6),'#fbf9ec')}c.globalAlpha=1}}}
 if(P.kind=='pigeons'&&t>1.6){const qf=rng(3),k=t-1.6;for(let i=0;i<7;i++){const x=tg[0].x+(qf()-.5)*W*.3,y=H*.22+qf()*H*.12,sw=Math.sin(k*3.4+i);up.globalAlpha=cl(2.1-k)*.9;at(up,x+sw*W*.022,y+k*H*.12,sw*.8,W*.0016,()=>{up.beginPath();up.moveTo(-9,0);up.quadraticCurveTo(0,-6,10,0);up.quadraticCurveTo(0,4,-9,0);fill(up,i%2?'#c3cbd8':'#8d9ab1')})}up.globalAlpha=1}}

/* ================= people ================= */
/* two-bone limb: from a to b, bending to one side */
function limb(c,a,b,l1,l2,side,w,c1,c2){let dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),m=(l1+l2)*.995;if(d>m){dx*=m/d;dy*=m/d;d=m;b=[a[0]+dx,a[1]+dy]}const h=Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d||1),-1,1)),an=Math.atan2(dy,dx)+h*side,k=[a[0]+Math.cos(an)*l1,a[1]+Math.sin(an)*l1];line(c,[...k,...b],w*.86,c2);c.beginPath();c.moveTo(...a);c.lineTo(...k);c.lineWidth=w;c.strokeStyle=c1;c.lineCap='round';c.stroke();return[b,k]}
const hands=(c,p,skin)=>{ell(c,p[0],p[1],8.2,8.2,skin);ell(c,p[0]+4,p[1]-5,3.6,5,skin,.5)};
function person(c,o){const{x,y=0,s=1.5,dir=1,skin,hair,top,legs='#3a4a6b',shoe='#3a2a22',style='short',walk=null,t=0}=o,sk2=tone(skin,-.14),top2=tone(top,-.17),leg2=tone(legs,-.2);let hip=o.hip??-98,fa=o.fa||[13,0],fb=o.fb||[-9,0],ha=o.ha||[-8,3],hb=o.hb||[21,3],lean=o.lean||0;
 if(walk!=null){const f=w=>[Math.cos(w)*27,-Math.max(0,-Math.sin(w))*17];fa=f(walk);fb=f(walk+Math.PI);hip+=2-Math.abs(Math.sin(walk))*5;ha=o.ha||[-6-Math.cos(walk)*22,-8+Math.abs(Math.cos(walk))*-4];hb=o.hb||[16+Math.cos(walk)*22,-8];lean+=.05}
 if(!o.noShadow)ell(c,x,y+3*s,46*s,9*s,'#12301c38');
 c.save();c.translate(x,y);c.scale(s*dir,s);
 const foot=(p,col)=>at(c,p[0],p[1]-4,p[1]<-3?.3:0,1,()=>{c.beginPath();c.moveTo(-9,-7);c.quadraticCurveTo(4,-10,17,0);c.quadraticCurveTo(20,5,14,5);c.lineTo(-9,5);c.quadraticCurveTo(-13,-1,-9,-7);fill(c,col);line(c,[-9,5,15,5],2.6,'#fff9')});
 const leg=(h,p,a,b)=>{const[e]=limb(c,h,[p[0],p[1]-9],47,46,-1,o.skirt?14:21,o.skirt?skin:a,o.skirt?skin:b);foot([e[0],e[1]+9],shoe)};
 leg([8,hip],fb,leg2,leg2);if(!o.legsOver)leg([-7,hip],fa,legs,tone(legs,-.06));
 c.save();c.translate(0,hip);c.rotate(lean);
 const arm=(sh,h,far)=>{const[e]=limb(c,sh,h,36,34,1,17,far?top2:tone(top,.06),o.sleeve?(far?top2:tone(top,.06)):(far?sk2:skin));if(o.hold&&!far)o.hold(c,e);if(o.holdB&&far)o.holdB(c,e);hands(c,e,far?sk2:skin);return e};
 if(o.long)rr(c,-28,-126,46,72,22,tone(hair,-.12));
 arm([19,-64],hb,1);
 const torso=()=>{c.beginPath();c.moveTo(-19,-76);c.bezierCurveTo(-33,-74,-31,-40,-25,-2);if(o.skirt){c.lineTo(-37,32);c.quadraticCurveTo(2,42,38,32);c.lineTo(25,-2)}else{c.quadraticCurveTo(-24,9,-14,10);c.lineTo(16,10);c.quadraticCurveTo(25,8,25,-2)}c.bezierCurveTo(30,-34,34,-70,20,-76);c.quadraticCurveTo(1,-82,-19,-76)};
 torso();fill(c,top);c.save();torso();c.clip();c.beginPath();c.moveTo(-50,-90);c.lineTo(-14,-90);c.bezierCurveTo(-18,-50,-20,-20,-6,45);c.lineTo(-50,45);fill(c,'#0000001c');if(o.stripe)for(let i=0;i<5;i++)line(c,[-40,-64+i*17,40,-62+i*17],6,o.stripe);if(o.apron){rr(c,-6,-60,38,110,8,o.apron);line(c,[-2,-60,-10,-82],4,o.apron);line(c,[24,-60,18,-82],4,o.apron);rr(c,3,-24,20,16,4,'#0001')}c.restore();
 /* neck and head */rr(c,-4,-90,17,20,7,sk2);
 c.save();c.translate(6,-108);c.rotate(o.tilt||0);const m=o.face||{},tk=m.talk?Math.abs(Math.sin(t*13))*.8+.2:0,lx=(m.look?.[0]||0)*4,ly=(m.look?.[1]||0)*4;
 if(style=='bun')ell(c,-20,-30,14,14,tone(hair,-.08));if(o.long){c.beginPath();c.moveTo(-34,-6);c.bezierCurveTo(-42,34,-34,46,-22,50);c.lineTo(-8,34);c.lineTo(-10,-20);fill(c,hair)}
 c.beginPath();c.moveTo(-31,-4);c.bezierCurveTo(-32,-44,32,-46,33,-6);c.bezierCurveTo(34,14,26,34,8,35);c.bezierCurveTo(-14,35,-30,20,-31,-4);fill(c,skin);
 c.save();c.clip();ell(c,-26,8,18,44,'#0000000f');ell(c,24,14,8,5.5,'#ff5a3c2e');ell(c,-4,14,8,5.5,'#ff5a3c2e');c.restore();
 ell(c,-23,3,7.5,9.5,skin);ell(c,-23,4,3.6,5.4,sk2);
 const lid=m.lid??.12,wd=m.wide?1.28:1,ink='#20140f';for(const[ex,ew]of[[2,7.6],[23,6.6]]){c.save();c.beginPath();c.ellipse(ex,-3,ew*wd,9*wd,0,0,TAU);fill(c,'#fff');c.clip();ell(c,ex+1.5+lx,-2+ly,m.wide?2.7:4.1,m.wide?2.7:4.6,ink);ell(c,ex+2.8+lx,-4+ly,1.3,1.3,'#fff');const bl=m.blink?1:lid;c.fillStyle=sk2;c.fillRect(ex-14,-3-9*wd-1,28,18*wd*bl+1);c.restore();if(m.blink||lid>.25){const yy=-3-9*wd+18*wd*(m.blink?.72:lid);line(c,[ex-ew*wd,yy,ex+ew*wd,yy],2.4,ink)}}
 const br=m.brow||0,by=-17-(m.wide?7:0)+(m.browY||0);line(c,[-6,by-br*5,9,by+br*4],4.4,tone(hair,-.25));line(c,[17,by+br*4,30,by-br*5],4.4,tone(hair,-.25));
 c.beginPath();c.moveTo(13,-1);c.quadraticCurveTo(23,8,12,10);c.lineWidth=3;c.strokeStyle=tone(skin,-.28);c.stroke();
 const mo=m.mouth||'flat';c.lineWidth=3.4;c.strokeStyle=ink;if(m.talk){c.beginPath();c.moveTo(3,20);c.quadraticCurveTo(12,17,21,20);c.quadraticCurveTo(20,20+13*tk,12,20+13*tk);c.quadraticCurveTo(4,20+13*tk,3,20);fill(c,'#5b1a16');if(tk>.55)ell(c,12,18+12*tk,5,2.6,'#e8756a')}else if(mo=='open'){ell(c,13,22,7,8.5,'#5b1a16');ell(c,13,27,4.6,2.8,'#e8756a')}else if(mo=='grit'){rr(c,2,17,22,8.5,4,'#fff');c.stroke();line(c,[9.5,18,9.5,25],1.4,ink);line(c,[16.5,18,16.5,25],1.4,ink)}else{c.beginPath();c.moveTo(4,mo=='smile'?18:mo=='frown'?24:21);c.quadraticCurveTo(13,mo=='smile'?27:mo=='frown'?15:21,22,mo=='smile'?17:mo=='frown'?23:20);c.stroke()}
 if(o.stache){c.beginPath();c.moveTo(13,12);c.bezierCurveTo(2,10,-4,16,-7,21);c.bezierCurveTo(2,24,10,21,13,17);c.bezierCurveTo(17,21,25,23,32,19);c.bezierCurveTo(28,14,22,10,13,12);fill(c,hair)}
 if(o.specs){c.lineWidth=2.6;c.strokeStyle='#7a4bb0';for(const[a,b]of[[2,11.5],[24,10.5]]){c.beginPath();c.ellipse(a,-2,b,11.5,0,0,TAU);c.stroke()}line(c,[-9,-3,-23,-4],2.4,'#7a4bb0')}
 /* hair and hats */const cap=()=>{c.beginPath();c.moveTo(-33,2);c.bezierCurveTo(-42,-52,30,-56,35,-14);c.bezierCurveTo(26,-25,8,-26,-10,-20);c.bezierCurveTo(-20,-16,-22,-8,-25,3);c.closePath()};
 if(style!='bald'){cap();fill(c,hair);c.save();cap();c.clip();c.beginPath();c.ellipse(4,-32,24,7,-.12,0,TAU);fill(c,'#ffffff26');c.restore();if(style=='curl')for(const[a,b,r]of[[-30,-14,11],[-25,-30,12],[-9,-40,12],[9,-41,12],[25,-33,11],[34,-19,8]])ell(c,a,b,r,r,hair);if(style=='tuft'){c.beginPath();c.moveTo(6,-40);c.quadraticCurveTo(20,-56,36,-42);c.quadraticCurveTo(30,-26,10,-28);fill(c,hair)}}else{c.beginPath();c.moveTo(-32,4);c.quadraticCurveTo(-36,-16,-26,-20);c.lineTo(-22,-2);fill(c,hair)}
 if(o.hat=='cap'){c.beginPath();c.moveTo(-33,-12);c.bezierCurveTo(-34,-54,30,-56,33,-18);c.quadraticCurveTo(2,-26,-33,-12);fill(c,o.hatc);c.beginPath();c.moveTo(10,-23);c.quadraticCurveTo(44,-26,56,-14);c.quadraticCurveTo(36,-13,14,-16);fill(c,tone(o.hatc,-.25));ell(c,0,-46,4,3,tone(o.hatc,-.25))}
 if(o.hat=='sun'){ell(c,2,-20,56,11,tone(o.hatc,-.1),-.06);c.beginPath();c.moveTo(-28,-22);c.bezierCurveTo(-26,-60,30,-60,31,-24);c.quadraticCurveTo(2,-14,-28,-22);fill(c,o.hatc);line(c,[-27,-25,4,-21,30,-27],6,'#ef4f37')}
 if(o.hat=='paper'){c.beginPath();c.moveTo(-31,-16);c.lineTo(-24,-50);c.quadraticCurveTo(4,-60,30,-50);c.lineTo(34,-20);c.quadraticCurveTo(2,-28,-31,-16);fill(c,'#fff');line(c,[-30,-21,2,-31,33,-25],6,'#ef4f37')}
 if(o.goo)goo(c,-6,o.hat=='sun'?-47:-40,25,o.goo*.5,3,.8);c.restore();
 if(o.gooS)goo(c,-14,-66,15,o.gooS,5);
 c.restore();
 if(o.legsOver)leg([-7,hip],fa,legs,tone(legs,-.06));
 c.save();c.translate(0,hip);c.rotate(lean);arm([-13,-64],ha);c.restore();
 c.restore()}

/* ================= props ================= */
function wheel(c,x,y,r,a,col='#2b2622'){ell(c,x,y,r,r,col);ell(c,x,y,r*.74,r*.74,'#d8d3c4');for(let i=0;i<5;i++)line(c,[x,y,x+Math.cos(a+i*TAU/5)*r*.78,y+Math.sin(a+i*TAU/5)*r*.78],r*.1,col);ell(c,x,y,r*.2,r*.2,'#ef4f37')}
function basket(c,x,y,s){at(c,x,y,0,s,()=>{ell(c,0,2,62,9,'#12301c38');c.beginPath();c.moveTo(-40,-52);c.bezierCurveTo(-36,-112,36,-112,40,-52);c.lineWidth=9;c.strokeStyle='#7d4a1c';c.stroke();c.beginPath();c.moveTo(-54,-54);c.lineTo(54,-54);c.lineTo(44,-4);c.quadraticCurveTo(0,6,-44,-4);fill(c,'#b9762f');c.save();c.clip();for(let j=0;j<5;j++)for(let i=0;i<9;i++)if((i+j)%2)rr(c,-56+i*13,-54+j*12,12,10,3,'#d79a52');c.fillStyle='#0000001f';c.fillRect(-60,-60,34,70);c.restore();rr(c,-59,-64,118,14,7,'#8a5520');c.beginPath();c.moveTo(-22,-62);c.lineTo(34,-62);c.lineTo(22,-28);c.lineTo(6,-44);c.lineTo(-8,-26);fill(c,'#fff');line(c,[-10,-56,-4,-40],4,'#ef8b7b');line(c,[14,-56,17,-40],4,'#ef8b7b')})}
function melon(c,x,y,s){at(c,x,y,0,s,()=>{for(const[r,f]of[[44,'#2f7d43'],[38,'#e9f5c9'],[34,'#f0584a']]){c.beginPath();c.arc(0,-30,r,0,Math.PI);c.closePath();fill(c,f)}for(const[a,b]of[[-16,-20],[0,-12],[16,-20],[-4,-25]])ell(c,a,b,2,3.2,'#1d1512')})}
/* gingham cloth on the ground: g 0 lies flat, 1 is gathered into a bundle at (bx,by) */
function cloth(c,q,g,b){const p=q.map(([x,y],i)=>[mix(x,b[0]+[-34,34,44,-44][i],g),mix(y,b[1]+[-38,-38,34,34][i],g)-Math.sin(g*Math.PI)*[60,60,10,10][i]]),n=10,P=(u,v)=>[mix(mix(p[0][0],p[1][0],u),mix(p[3][0],p[2][0],u),v),mix(mix(p[0][1],p[1][1],u),mix(p[3][1],p[2][1],u),v)+Math.sin(u*9+v*5)*4*g];c.save();if(g>.6){c.beginPath();c.ellipse(b[0],b[1],mix(90,48,seg(g,.6,1)),mix(70,42,seg(g,.6,1)),0,0,TAU);c.clip()}for(let i=0;i<n;i++)for(let j=0;j<n;j++){c.beginPath();c.moveTo(...P(i/n,j/n));c.lineTo(...P((i+1.04)/n,j/n));c.lineTo(...P((i+1.04)/n,(j+1.04)/n));c.lineTo(...P(i/n,(j+1.04)/n));fill(c,i%2?j%2?'#e23f2a':'#f39a8c':j%2?'#f39a8c':'#fff6ee')}c.restore()}
function brolly(c,x,y,s,open,cols=['#ef4f37','#fff'],h=190){at(c,x,y,0,s,()=>{line(c,[0,0,0,-h],8,'#b9b4a6');const w=mix(17,150,open),d=mix(118,62,open),n=6;for(let i=0;i<n;i++){const a=-w+i*2*w/n,b=-w+(i+1)*2*w/n;c.beginPath();c.moveTo(0,-h-8);c.quadraticCurveTo(a*.75,-h-8+d*.12,a,-h+d);c.quadraticCurveTo((a+b)/2,-h+d+16*open+4,b,-h+d);c.quadraticCurveTo(b*.75,-h-8+d*.12,0,-h-8);fill(c,cols[i%2])}c.beginPath();c.moveTo(0,-h-8);c.quadraticCurveTo(-w*.75,-h-8+d*.12,-w,-h+d);c.lineTo(-w*.35,-h+d+6);c.closePath();fill(c,'#00000014');ell(c,0,-h-10,6,6,'#ffcf33')})}
function hotdog(c,x,y,s,r=0){at(c,x,y,r,s,()=>{rr(c,-30,-6,60,20,10,'#d98f3e');rr(c,-35,-12,70,16,8,'#b83a24');rr(c,-30,-1,60,14,7,'#f0b968');line(c,[-22,-6,-11,-10,0,-5,11,-10,22,-6],3.4,'#ffcf33')})}
function dog(c,o){const{x,y,s=1.4,dir=1,walk=null,t=0,shake=0}=o;ell(c,x,y+3,66*s,8*s,'#12301c38');c.save();c.translate(x,y);c.scale(s*dir,s);const A='#cf934c',B='#a86d2e',D='#7d4a1c',f=w=>walk==null?[0,0]:[Math.cos(w)*14,-Math.max(0,-Math.sin(w))*10],w=walk||0,bob=walk==null?0:-Math.abs(Math.sin(w))*4,tw=Math.sin(t*34)*shake;
 const lg=(hx,p,col)=>{limb(c,[hx,-38+bob],[hx+p[0],p[1]-3],20,20,hx<0?1:-1,12,col,col);ell(c,hx+p[0]+3,p[1]-4,9,5,tone('#cf934c',col==B?-.1:.25))};lg(-30,f(w+Math.PI),B);lg(28,f(w),B);
 c.save();c.translate(0,bob);c.beginPath();c.moveTo(-40,-52);c.quadraticCurveTo(-66,-60,-66+Math.sin(t*(o.wag||9))*9,-90);c.lineWidth=11;c.lineCap='round';c.strokeStyle=A;c.stroke();
 at(c,0,-46,tw*.1,[1,1+tw*.05],()=>{c.beginPath();c.moveTo(-44,-8);c.bezierCurveTo(-40,-26,30,-26,42,-14);c.bezierCurveTo(52,4,34,20,10,14);c.bezierCurveTo(-10,10,-44,22,-46,4);c.closePath();fill(c,grad(c,0,-24,0,18,'#dba25c','#c08340'));ell(c,-12,-15,20,9,D,-.05);if(o.goo)goo(c,-6,-19,18,o.goo*.7,9)});c.restore();
 lg(-40,f(w),A);lg(38,f(w+Math.PI),A);
 at(c,48,-74+bob,(o.head||0)+tw*.34,1,()=>{limb(c,[-6,22],[0,2],12,12,1,26,A,A);line(c,[-15,17,12,20],7,'#ef4f37');ell(c,0,26,4.5,4.5,'#ffcf33');c.beginPath();c.moveTo(-20,-8);c.bezierCurveTo(-18,-32,22,-30,24,-10);c.bezierCurveTo(42,-10,48,2,40,8);c.bezierCurveTo(24,16,-18,20,-20,-8);fill(c,'#dba25c');c.beginPath();c.ellipse(32,3,14,8,.1,0,TAU);fill(c,'#f3dfbd');ell(c,43,-3,5.5,4.5,'#20140f');
  if(o.tongue){at(c,27,9,.2+Math.sin(t*11)*.12,1,()=>rr(c,-5,0,11,18,5.5,'#ef7f86'))}line(c,[20,9,30,12,40,8],2.4,'#20140f');
  if(o.happy){c.beginPath();c.arc(12,-10,5,Math.PI,0);c.lineWidth=3;c.strokeStyle='#20140f';c.stroke()}else{ell(c,12,-10,5.4,6.2,'#fff');ell(c,13.5+(o.look||0)*2,-9.5,3.4,4,'#20140f');ell(c,14.6+(o.look||0)*2,-11,1.1,1.1,'#fff')}
  const fl=tw*1.5-(walk==null?0:Math.sin(w*2)*.16);at(c,-8,-18,fl+.18,1,()=>{c.beginPath();c.moveTo(-8,-4);c.bezierCurveTo(-26,4,-26,34,-10,34);c.bezierCurveTo(4,32,8,6,6,-4);fill(c,D)});if(o.gooH)goo(c,4,-25,15,o.gooH*.8,4,.8)});c.restore()}
function pram(c,o){const{x,y,s=1.45,roll=0,hood=0}=o;ell(c,x,y+3,72*s,9*s,'#12301c38');at(c,x,y,o.tip||0,s,()=>{line(c,[-34,-54,-78,-104],6,'#4a4f58');line(c,[-86,-104,-70,-104],9,'#20242b');line(c,[-34,-20,28,-56],6,'#8d9296');line(c,[36,-20,-24,-56],6,'#8d9296');
 /* baby */const b=o.baby||{};if(hood<.9)at(c,6,-88+(b.up||0),b.r||0,1,()=>{ell(c,-3,-2,27,27,'#fff6d6');ell(c,2,0,22,22,'#f3c5a5');line(c,[2,-21,8,-27,3,-29],3,'#a3521c');for(const a of[-3,12]){if(b.happy){c.beginPath();c.arc(a,-1,4,Math.PI,0);c.lineWidth=2.8;c.strokeStyle='#20140f';c.stroke()}else{ell(c,a,-2,2.8,3.6,'#20140f')}}ell(c,-9,7,4.5,3,'#ff5a3c44');ell(c,17,7,4.5,3,'#ff5a3c44');if(b.happy){c.beginPath();c.moveTo(-2,6);c.quadraticCurveTo(5,20,12,6);c.closePath();fill(c,'#5b1a16');rr(c,3,6,4,3.5,1,'#fff')}else ell(c,5,10,2.6,3.2,'#5b1a16');if(b.point){limb(c,[14,24],[40,-6+Math.sin(o.t*16)*6],20,18,-1,9,'#ffcf33','#f3c5a5');}});
 c.beginPath();c.moveTo(-50,-74);c.lineTo(52,-74);c.bezierCurveTo(56,-42,30,-34,0,-34);c.bezierCurveTo(-34,-34,-52,-46,-50,-74);fill(c,grad(c,0,-74,0,-34,'#3f82e0','#2458ad'));rr(c,-54,-80,110,11,5,'#17407f');
 at(c,-6,-78,mix(-.75,.42,hood),1,()=>{for(let i=0;i<4;i++){const a=-Math.PI+i*.5,b=a+.52;c.beginPath();c.moveTo(0,0);c.arc(0,0,62,a,b);c.closePath();fill(c,i%2?'#3f82e0':'#2458ad')}goo(c,-28,-44,21,o.goo??1,6,.8)});goo(c,30,-62,14,.7,3);
 wheel(c,-36,-16,18,roll);wheel(c,38,-16,18,roll)})}
function bench(c,x,y,s,part){at(c,x,y,0,s,()=>{if(part!='front'){for(const a of[-196,196])line(c,[a,-4,a,-140],11,'#2d3436');for(let i=0;i<3;i++){rr(c,-216,-142+i*25,432,18,6,i%2?'#b56d33':'#a86029');rr(c,-216,-142+i*25,432,5,3,'#d48c4d')}}else{for(const a of[-190,190])line(c,[a,-58,a*1.03,0],11,'#2d3436');rr(c,-222,-70,444,17,6,'#b56d33');rr(c,-222,-70,444,5,3,'#d99554');rr(c,-222,-53,444,9,4,'#7d4a1c')}})}
function flies(c,x,y,t,n=3){for(let i=0;i<n;i++){const a=t*(4+i)+i*2.1,px=x+Math.cos(a)*(44+i*12),py=y+Math.sin(a*1.35)*20;ell(c,px-3,py-4,4,2.2,'#ffffffaa',Math.sin(t*50));ell(c,px+3,py-4,4,2.2,'#ffffffaa',-Math.sin(t*50));ell(c,px,py,3.4,3,'#20140f')}}
function bubble(c,text,x,y,k,tx,ty){if(k<=0)return;c.font='800 42px Grandstander,sans-serif';const ls=text.split('\n'),w=Math.max(...ls.map(l=>c.measureText(l).width))+54,h=ls.length*46+34;x=cl(x,w/2+34,966-w/2);y=Math.max(y,h/2+82);const z=back(cl(k));at(c,tx,ty,0,z,()=>{const X=x-tx,Y=y-ty;c.beginPath();const bx=cl(0,X-w/2+46,X+w/2-46);c.moveTo(bx-17,Y+h/2-6);c.lineTo(0,-6);c.lineTo(bx+17,Y+h/2-6);fill(c,'#fff');rr(c,X-w/2,Y-h/2,w,h,28,'#fff');c.fillStyle='#17361f';c.textAlign='center';c.textBaseline='middle';ls.forEach((l,i)=>c.fillText(l,X,Y+(i-(ls.length-1)/2)*46+3))})}

/* ================= painted park backdrop, drawn once ================= */
let bgc;function backdrop(){if(bgc)return bgc;const v=document.createElement('canvas');v.width=1400;v.height=1300;const c=v.getContext('2d');c.translate(200,500);const q=rng(11);
 c.fillStyle=grad(c,0,-500,0,430,'#4fb0ea','#8fd3f3','#e9f6e4');c.fillRect(-200,-500,1400,1000);const g=c.createRadialGradient(850,70,10,850,70,380);g.addColorStop(0,'#fff6c8');g.addColorStop(.14,'#ffedaacc');g.addColorStop(1,'#ffedaa00');c.fillStyle=g;c.fillRect(-200,-500,1400,1000);
 for(const[x,y,s]of[[170,95,1],[560,40,.7],[1010,190,.8]])at(c,x,y,0,s,()=>{for(const[a,b,r]of[[-70,8,34],[-30,-14,46],[22,-24,54],[72,0,38]])ell(c,a,b,r,r*.8,'#ffffffd9');rr(c,-104,6,212,34,17,'#ffffffd9')});
 const tree=(x,y,s,a,b,l)=>at(c,x,y,0,s,()=>{c.beginPath();c.moveTo(-11,4);c.quadraticCurveTo(-5,-50,-9,-110);c.lineTo(9,-110);c.quadraticCurveTo(6,-50,14,4);fill(c,'#6a4a30');for(const[p,q2,r]of[[-42,-112,42],[42,-114,42],[0,-104,46],[-24,-156,44],[28,-158,42],[0,-190,38]])ell(c,p,q2,r,r*.92,a);for(const[p,q2,r]of[[-28,-124,32],[36,-128,32],[-10,-166,34],[26,-172,28],[4,-198,24]])ell(c,p+6,q2-5,r,r*.88,b);for(const[p,q2,r]of[[30,-140,17],[8,-180,19],[32,-184,13],[-14,-136,15]])ell(c,p+8,q2-8,r,r*.75,l)});
 c.beginPath();c.moveTo(-200,340);for(let x=-200;x<=1200;x+=70)c.quadraticCurveTo(x+35,300-q()*70,x+70,330-q()*18);c.lineTo(1200,520);c.lineTo(-200,520);fill(c,'#8cc7a6');
 for(let i=0;i<13;i++)tree(-170+i*112+q()*30,398+q()*10,.72+q()*.3,'#5ea57a','#74b98a','#93cd9f');
 c.beginPath();c.moveTo(-200,400);c.bezierCurveTo(150,372,420,414,700,392);c.bezierCurveTo(900,376,1100,404,1200,390);c.lineTo(1200,800);c.lineTo(-200,800);fill(c,grad(c,0,380,0,760,'#8fd067','#63b04f','#4a9544'));
 c.beginPath();c.moveTo(640,394);c.bezierCurveTo(700,440,360,450,330,500);c.bezierCurveTo(300,560,820,540,1230,640);c.lineTo(1230,560);c.bezierCurveTo(900,498,560,512,560,480);c.bezierCurveTo(580,446,760,430,690,392);fill(c,'#efdca9');
 tree(-10,470,1.55,'#2f7d43','#46994d','#77bd58');tree(1010,456,1.4,'#2f7d43','#46994d','#77bd58');tree(890,424,.95,'#3a8a49','#52a556','#86c866');
 for(let i=0;i<110;i++){const x=-200+q()*1400,y=520+q()*240,s=.5+(y-500)/260;line(c,[x-5*s,y-9*s,x,y,x+1,y-12*s,x+1,y,x+7*s,y-8*s],2*s,i%3?'#3c853d88':'#a4dc7499')}
 for(let i=0;i<22;i++){const x=-180+q()*1360,y=520+q()*230;for(let k=0;k<5;k++)ell(c,x+Math.cos(k*1.256)*4.5,y+Math.sin(k*1.256)*4,3,3,i%2?'#fff':'#ffd84d');ell(c,x,y,2.6,2.6,i%2?'#ffcf33':'#ef8b37')}
 return bgc=v}

/* ================= "day ruined" scenes. 1000 x 720, feet on y 640 ================= */
const M={hugo:{skin:'#eebd97',hair:'#4b2a17',top:'#2f6fd0',legs:'#5a4a3c',style:'tuft'},nia:{skin:'#8d5a3a',hair:'#1d1512',top:'#f7b92b',legs:'#7c3f63',style:'curl',shoe:'#fff'},
 gran:{skin:'#f0cbb0',hair:'#dcdcdf',top:'#d9472f',legs:'#8a7a8f',style:'bun',specs:1,skirt:1,sleeve:1},joe:{skin:'#d39a70',hair:'#5a3218',top:'#efe6cd',legs:'#3f5270',hat:'cap',hatc:'#2f6fd0'},ada:{skin:'#a86f48',hair:'#241713',top:'#7a4bb0',legs:'#2d3150',long:1,sleeve:1},
 vendor:{skin:'#e2ab84',hair:'#3a241a',top:'#f4f1ea',stripe:'#ef4f3799',apron:'#fff',legs:'#33415c',style:'bald',stache:1,hat:'paper'},walker:{skin:'#eebd97',hair:'#a3521c',top:'#17a2a2',legs:'#3b3f63',style:'tuft',shoe:'#ef4f37'},parent:{skin:'#e8b48e',hair:'#33201a',top:'#f07fa8',legs:'#3f5270',long:1,hat:'sun',hatc:'#fbeec4'}};
const FIRST={robin:'One robin did this?',geese:'Were those geese\nwearing goggles?',pigeons:'I hate pigeons.'};
const blink=t=>(t%2.3)<.11,G=640;
const SCENE={
picnic:{dur:7.2,name:'picnic',draw(c,t,b){const up=S(t,2.5,3.1),up2=S(t,2.75,3.35),ga=S(t,3.0,4.0),go=Math.max(0,t-4.25),w=go*9.2,dx=go*250,bun=[mix(500,392+dx,S(t,3.7,4.2)),mix(590,520,S(t,3.5,4.1))];
 goo(c,300,672,26,.2,2);goo(c,742,664,24,.2,8);
 if(ga<1)cloth(c,[[300,560],[720,560],[800,668],[210,668]],ga,bun);
 if(ga<.12){goo(c,420,640,30,.35,4);goo(c,610,592,24,.3,9);goo(c,690,646,22,.3,12)}
 const sit=(P,u,x,o)=>person(c,{...P,x,y:mix(610,G,u),hip:mix(-34,-98,u),fa:[mix(46,13,u),mix(8,0,u)],fb:[mix(30,-9,u),0],t,...o});
 const say1=t>.9&&t<2.4,say2=t>4.3&&t<6.4,wipe=S(t,1.3,1.6)*(1-S(t,2.1,2.35));
 const lift=S(t,3.2,3.6);
 sit(M.nia,up2,680+dx*1.02,{dir:t>4.2?1:-1,goo:1,gooS:.8,walk:go?w+1:null,face:{lid:.45,brow:.9,look:[t<1?0:.6,t<.9?-1:.4],mouth:'frown',talk:say2,blink:blink(t+1)},ha:go?null:[mix(26,8,lift),mix(-24,-6,lift)],hold:lift>.5?(c,e)=>at(c,e[0],e[1]+66,0,.72,()=>basket(c,0,0,1)):null});
 if(lift<=.5)basket(c,mix(590,650,lift),mix(622,600,lift),1.05);if(lift<=.5)goo(c,mix(596,656,lift),mix(556,534,lift),26,.6,6);
 if(ga<.3)melon(c,470,628-ga*40,1.05);if(ga<.3)goo(c,470,590-ga*40,22,.6,7);
 sit(M.hugo,up,330+dx,{dir:1,goo:1-wipe*.35,gooS:1,walk:go?w:null,tilt:wipe*.12,face:{lid:t<.9?.05:.42,wide:t<.9,brow:t<.9?-.5:.7,look:[t<.9?.4:.8,t<.9?-1:0],mouth:'frown',talk:say1,blink:blink(t)},ha:wipe>.02?[mix(18,16,wipe),mix(-20,-150,wipe)]:ga>.05?[mix(30,34,ga),mix(-10,-34,ga)]:go?null:[22,-18],hb:ga>.05?[mix(40,46,ga),mix(-14,-32,ga)]:null,hold:ga>=1?(c,e)=>{at(c,e[0]+10,e[1]+4,0,.72,()=>{cloth(c,[[-60,-40],[60,-40],[60,40],[-60,40]],1,[0,0]);goo(c,-8,-12,20,.6,4)})}:null});
 flies(c,480,520,t,ga<.5?3:0);
 bubble(c,FIRST[b],400,150,S(t,.85,1.1)*(1-S(t,2.35,2.5)),350,300);bubble(c,"Let's just go home.",620,120,S(t,4.25,4.5)*(1-S(t,6.4,6.6)),690+dx*.8,215)}},
bench:{dur:7.4,name:'bench',draw(c,t,b){const g1=Math.max(0,t-3.5),g2=Math.max(0,t-4.0),g3=Math.max(0,t-4.4),B=G-22;bench(c,500,B,1.5,'back');goo(c,250,B-196,30,.8,3);goo(c,620,B-190,26,.9,7);
 const seat=(P,x,y0,gt,dir,o)=>{const u=S(t,y0,y0+.5),d=gt*235*(P===M.ada?1:-1);return person(c,{...P,x:x+d,y:G-10*(1-u),s:1.42,hip:mix(-74,-98,u),fa:[mix(40,13,u),0],fb:[mix(28,-9,u),0],legsOver:u<.5,noShadow:u<.3,dir,walk:gt?gt*9:null,t,...o})};
 const front=()=>{bench(c,500,B,1.5,'front');goo(c,380,B-92,24,.8,5);goo(c,760,B-92,20,.7,2)};
 front();const op=back(S(t,3.0,3.4)),shut=t<1.0;
 seat(M.ada,690,3.9,g3,1,{goo:1,gooS:1,face:{lid:.5,brow:.8,look:[t<2?-.6:.4,0],mouth:'frown',blink:blink(t+.7),talk:t>4.7&&t<6.5},ha:g3?null:[30,-16],hb:[36,-24]});
 seat(M.joe,500,3.5,g2,t>3.75?-1:1,{goo:1,face:{lid:shut?.05:.4,wide:shut,brow:shut?-.5:.8,look:[0,t<1?-1:.8],mouth:shut?'open':'grit',blink:blink(t+.3)},ha:g2?null:[34,-44],hb:g2?null:[52,-46],hold:t<3.6?(c,e)=>at(c,e[0]+10,e[1]-10,-.1+Math.sin(t*30)*.02*S(t,1,1.4),1,()=>{rr(c,-32,-26,64,50,3,'#f4efe2');line(c,[0,-26,0,24],2,'#c9c2ae');for(let i=0;i<5;i++){line(c,[-27,-16+i*8,-6,-16+i*8],2.4,'#8b8675');line(c,[6,-16+i*8,27,-16+i*8],2.4,'#8b8675')}goo(c,2,-6,17,1,3)}):null});
 seat(M.gran,310,3.0,g1,-1,{goo:1,gooS:.7,face:{lid:.35,brow:1,look:[.3,t<.9?-1:0],mouth:'frown',talk:t>.9&&t<2.5,blink:blink(t)},ha:t>2.9?[44,-62]:[t>.9&&t<2.5?34:26,t>.9&&t<2.5?-86+Math.sin(t*14)*10:-16],hold:t>2.9?(c,e)=>brolly(c,e[0],e[1]+24,.66,cl(op),['#7a4bb0','#c9a6ea'],240):null});
 flies(c,520,330,t);
 bubble(c,FIRST[b],420,110,S(t,.85,1.1)*(1-S(t,2.5,2.65)),320,265);bubble(c,"This park's a mess.\nI'm going home.",560,110,S(t,4.65,4.9)*(1-S(t,6.6,6.8)),740,250)}},
cart:{dur:7.4,name:'hot dog cart',draw(c,t,b){const cl0=1-S(t,3.2,3.9),go=Math.max(0,t-4.9),dx=go*go*60+go*150,x=560+dx,w=go*8.5,flip=seg(t,4.1,4.5),toss=seg(t,2.4,3.1),wob=go?Math.sin(go*20)*2:0;
 const talk=(t>.95&&t<2.3)||(t>4.4&&t<6.4);
 person(c,{...M.vendor,x:330+dx,y:G,s:1.6,dir:1,goo:1,gooS:.9,walk:go?w:null,lean:go?.16:0,t,face:{lid:t<.9?.05:.45,wide:t<.9,brow:t<.9?-.4:.9,look:[.7,t<2.4&&t>.9?.8:0],mouth:t<.9?'open':'frown',talk,blink:blink(t)},ha:go?[38,2]:toss>0?[mix(44,34,toss),mix(-58,-100,Math.sin(toss*Math.PI))]:t>3.1?[56,-60]:[44,-58],hb:go?[46,2]:t>3.1&&t<4?[72,-96+S(t,3.2,3.9)*40]:[30,-10],hold:toss==0?(c,e)=>{hotdog(c,e[0]+8,e[1]-10,.62,-.12);goo(c,e[0]+8,e[1]-17,11,.7,4)}:null});
 if(toss>0&&toss<1){const hx=mix(412,120,toss),hy=mix(400,G,toss)-Math.sin(toss*Math.PI)*220;hotdog(c,hx,hy,1,-toss*9);goo(c,hx,hy-8,15,.5,4)}if(toss>=1){hotdog(c,120,G+4,1,.2);goo(c,120,G-6,16,.4,4)}
 at(c,x+20,G+wob,0,1,()=>{ell(c,0,4,190,14,'#12301c38');brolly(c,40,-150,1.45,cl0,['#ef4f37','#fff'],mix(215,190,cl0));if(cl0>.5){goo(c,-60,-398+(1-cl0)*40,36,1,2);goo(c,110,-392+(1-cl0)*40,30,.9,8)}else goo(c,42,-370,17,1.2,2);
  line(c,[-150,-112,-196,-140],10,'#8d9296');line(c,[-204,-140,-184,-140],13,'#2b2622');rr(c,-150,-164,310,126,16,grad(c,0,-164,0,-38,'#e23f2a','#b52d1b'));rr(c,-160,-178,330,24,10,'#d8dce0');rr(c,-160,-178,330,8,5,'#f6f8fa');rr(c,-138,-144,18,94,6,'#ffffff1f');
  for(const a of[-108,-60])hotdog(c,a,-184,.62);rr(c,86,-206,17,30,5,'#ffcf33');rr(c,110,-206,17,30,5,'#c8321d');goo(c,-92,-172,26,.9,3);goo(c,126,-118,24,1,6);
  at(c,10,-100,0,[1,Math.abs(Math.cos(flip*Math.PI))||.02],()=>{const o=flip<.5;rr(c,-80,-32,160,64,10,'#fff6d6');rr(c,-74,-26,148,52,7,o?'#2f7d43':'#17361f');c.fillStyle='#fff6d6';c.font='800 34px Grandstander,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(o?'OPEN':'CLOSED',0,3)});
  wheel(c,-88,-30,36,dx/36);wheel(c,102,-30,36,dx/36)});flies(c,x-60,390,t);
 bubble(c,FIRST[b],330,95,S(t,.9,1.15)*(1-S(t,2.3,2.45)),350,212);bubble(c,"That's it.\nWe're closed.",330+dx*.5,100,S(t,4.35,4.6)*(1-S(t,6.5,6.7)),350+dx,212)}},
dog:{dur:7,name:'dog walk',draw(c,t,b){const sh=S(t,2.4,2.6)*(1-S(t,3.6,3.85)),go=Math.max(0,t-4.9),dx=go*245,w=go*9,px=370+dx,dxn=640+dx*1.04,hx=px+58,hy=G-150;
 person(c,{...M.walker,x:px,y:G,s:1.6,t,goo:1,gooS:S(t,2.7,3.2)*.9+.01,walk:go?w:null,lean:-.12*sh,face:{lid:sh>.3?1:t>3.85?.55:t<.9?.05:.35,wide:t<.9,brow:t<.9?-.5:t>3.8?.2:.7,look:[.6,t<.9?-1:.7],mouth:sh>.3?'grit':'frown',talk:(t>.9&&t<2.2)||(t>4.1&&t<5.8),blink:blink(t)},ha:sh>.05?[mix(0,40,sh),mix(-10,-112,sh)]:null,hb:[40,-22]});
 if(t>2.75){const k=S(t,2.75,3.5);for(const[a,d,r,q]of[[338,-190,17,2],[402,-222,15,4],[350,-120,14,6],[404,-330,12,3],[388,-90,13,8]])goo(c,a+dx,G+d,r*k,k,q)}
 const nx=dxn+42,ny=G-86;c.beginPath();c.moveTo(hx+8,hy);c.quadraticCurveTo((hx+nx)/2,Math.max(hy,ny)+40-sh*30,nx,ny);c.lineWidth=6;c.strokeStyle='#c9321d';c.lineCap='round';c.stroke();
 dog(c,{x:dxn,y:G+6,s:1.62,t,shake:sh,walk:go?w*1.5:null,goo:1-S(t,2.6,3.5),gooH:1-S(t,2.6,3.5),wag:t>3.8?22:7,happy:t>3.8,tongue:t>3.8,look:-1,head:t<2.3&&t>1.2?-.2:0});
 if(sh>.02){const q=rng(5);for(let i=0;i<46;i++){const life=(t*2.1+q())%1,a=q()*TAU,v=120+q()*330;c.globalAlpha=(1-life)*sh;ell(c,dxn+10+Math.cos(a)*v*life,G-120+Math.sin(a)*v*.75*life+life*life*130,9*(1-life*.5),7*(1-life*.5),'#fbf9ec')}c.globalAlpha=1}
 if(sh<.1)flies(c,px+10,G-380,t);
 bubble(c,FIRST[b],440,105,S(t,.85,1.1)*(1-S(t,2.2,2.35)),390,212);bubble(c,'Bath. Home. Now.',470+dx*.5,105,S(t,4.05,4.3)*(1-S(t,6,6.2)),392+dx,212)}},
pram:{dur:7,name:'stroller',draw(c,t,b){const gig=S(t,2.4,2.6)*(1-S(t,3.7,3.9)),hood=S(t,4.0,4.4),go=Math.max(0,t-4.75),dx=go*255,w=go*9.4,x=340+dx;
 pram(c,{x:556+dx,y:G+4,s:1.7,t,roll:dx/30,hood,tip:Math.sin(t*22)*.012*gig,baby:{up:-Math.abs(Math.sin(t*11))*13*gig-gig*10,happy:gig>.1,point:gig>.3,r:Math.sin(t*9)*.08*gig-.12}});
 person(c,{...M.parent,x,y:G,s:1.6,t,goo:1,gooS:1,walk:go?w:null,lean:go?.1:hood>0&&hood<1?.14:0,face:{lid:t<.9?.05:gig>.3?.58:.4,wide:t<.9,brow:t<.9?-.5:gig>.3?.3:.8,look:[t<.9?.2:.8,t<.9?-1:gig>.2?.6:.2],mouth:'frown',talk:(t>.95&&t<2.2)||(t>4.4&&t<6),blink:blink(t)},ha:hood>0&&hood<1?[mix(50,60,Math.sin(hood*Math.PI)),mix(-14,-60,Math.sin(hood*Math.PI))]:[50,-14],hb:[56,-14]});
 flies(c,x+16,G-400,t);if(gig>.1)bubble(c,'Hee hee hee!',690,190,gig,596,G-300);
 bubble(c,FIRST[b],400,95,S(t,.9,1.15)*(1-S(t,2.2,2.35)),362,200);bubble(c,'Nap time. At home.',420+dx*.5,95,S(t,4.35,4.6)*(1-S(t,6.1,6.3)),362+dx,200)}}};
/* one frame of a scene, with iris in and out and a caption */
function sceneFrame(c,W,H,key,t,o){const s=SCENE[key],k=Math.max(W/1000,H/720),R=Math.hypot(W,H)*.56,a=back(cl(t/.5))*cl(t/.2),r=Math.max(0,R*Math.min(1.05,t<1?a:1)*(1-inn(seg(t,s.dur-.45,s.dur))));c.save();c.beginPath();c.arc(W/2,H*.52,r,0,TAU);c.save();c.clip();
 const z=k*mix(1.0,1.045,io(cl(t/s.dur)));c.translate(W/2,H);c.scale(z,z);c.translate(-500,-720);c.drawImage(backdrop(),-200,-500);c.translate(0,-40);s.draw(c,t,o.bird||'robin');
 c.restore();if(r<R*.98){c.beginPath();c.arc(W/2,H*.52,r,0,TAU);c.lineWidth=W*.014;c.strokeStyle='#fff6d6';c.stroke()}c.restore();
 const q=S(t,.35,.65)*(1-S(t,s.dur-.7,s.dur-.45));if(q>0){const f=Math.max(13,W*.034),tx=`${o.whose||'Their'} ${s.name}: day ruined`;c.font=`800 ${f}px Grandstander,sans-serif`;const w=c.measureText(tx).width+f*1.6,y=H-f*2.15+(1-q)*f*3;rr(c,W/2-w/2,y,w,f*1.75,f*.9,'#17361f');c.fillStyle='#ffe14a';c.textAlign='center';c.textBaseline='middle';c.fillText(tx,W/2,y+f*.93)}}

/* ================= player ================= */
let rate=1,live=null;
const canvas=host=>{const v=document.createElement('canvas'),W=host.clientWidth,H=host.clientHeight,d=Math.min(2,devicePixelRatio||1);v.width=W*d;v.height=H*d;v.style.cssText='width:100%;height:100%;display:block';host.append(v);const c=v.getContext('2d');c.scale(d,d);return{v,c,W,H,wipe(){c.clearRect(0,0,W,H)}}};
function play(dur,frame,clean){stop();return new Promise(res=>{let t=0,last=performance.now(),id;const end=()=>{cancelAnimationFrame(id);if(live===me)live=null;clean();res()},me={end};live=me;const tick=n=>{t+=Math.min(.05,(n-last)/1000)*rate;last=n;if(t>=dur)return end();frame(t);id=requestAnimationFrame(tick)};frame(0);id=requestAnimationFrame(tick)})}
const stop=()=>live?.end();
/* kind; up and flat are host elements; tg = [{x,y}] in pixels of the host they land on */
function flight(kind,up,flat,tg,o={}){const a=canvas(up),b=canvas(flat),P=plan(kind,a.W,a.H,tg,{...o,seed:o.seed??Math.floor(Math.random()*9999)}),st={},op={...o,W:a.W,H:a.H,FH:b.H};return play(P.dur,t=>{a.wipe();b.wipe();flightFrame(a.c,b.c,P,tg,op,t,st)},()=>{a.v.remove();b.v.remove();tg.forEach((_,k)=>{if(!st[k]&&!o.cancelled?.())o.land?.(k)})})}
function scene(key,host,o={}){const a=canvas(host);if(o.still){sceneFrame(a.c,a.W,a.H,key,1.8,o);return new Promise(r=>setTimeout(()=>{a.v.remove();r()},1800))}return play(SCENE[key].dur,t=>{a.wipe();sceneFrame(a.c,a.W,a.H,key,t,o)},()=>a.v.remove())}
return{flight,scene,stop,playing:()=>!!live,setRate:r=>rate=r,plan,flightFrame,sceneFrame,SCENE,BIRD}})();
