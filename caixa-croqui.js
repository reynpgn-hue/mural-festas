/* Caixa de presente em 3D, desenhada como rabisco a lápis.
   As faces são pontos 3D de verdade (giram, inclinam e têm perspectiva); o traço é feito
   à mão em canvas 2D, sem biblioteca, para aguentar dezenas de caixas no celular.
   Cores: vêm do CSS da caixa (--a embrulho, --l fita, --s sombra da fita). */
(function(){
'use strict';
const TINTA='#0b3a3e',PAPEL='#fffdf5';
const INCL=48*Math.PI/180,CI=Math.cos(INCL),SI=Math.sin(INCL),LONGE=9;
const CORPO={h:1,y0:-.62,y1:.42},TAMPA={h:1.07,y0:.2,y1:.6};
/* área de cada canvas em relação à largura da caixa: esquerda, topo, largura, altura */
const JUSTO=[-.08,-.1,1.16,1.24],PERTO=[-.16,-.3,1.32,1.75],VOO=[-.65,-1.65,2.3,3.1];
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const suave=(a,b,x)=>{x=lim((x-a)/(b-a));return x*x*(3-2*x)};
const sai=(a,b,x)=>{x=lim((x-a)/(b-a));return 1-Math.pow(1-x,3)};
function sorte(n){return()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mistura(a,b,k){
  const l=c=>{c=c.trim().replace('#','');if(c.length===3)c=c.replace(/./g,'$&$&');return[0,2,4].map(i=>parseInt(c.substr(i,2),16))};
  const x=l(a),y=l(b);return'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*k)).join()+')';
}

/* Cinco faces de uma caixa sem fundo (tampa) ou sem topo (corpo). u e v formam a face vista de fora. */
function faces(c,fechaEm){
  const h=c.h,b=c.y0,H=c.y1-c.y0,L=2*h;
  const l=[
    {k:'frente',o:[-h,b,h],u:[1,0,0],v:[0,1,0],lu:L,lv:H,sombra:.25},
    {k:'dir',o:[h,b,h],u:[0,0,-1],v:[0,1,0],lu:L,lv:H,sombra:.75},
    {k:'tras',o:[h,b,-h],u:[-1,0,0],v:[0,1,0],lu:L,lv:H,sombra:.25},
    {k:'esq',o:[-h,b,-h],u:[0,0,1],v:[0,1,0],lu:L,lv:H,sombra:.75}];
  l.push(fechaEm==='topo'?{k:'topo',o:[-h,c.y1,h],u:[1,0,0],v:[0,0,-1],lu:L,lv:L,sombra:0}
    :{k:'fundo',o:[-h,b,-h],u:[1,0,0],v:[0,0,1],lu:L,lv:L,sombra:.4});
  return l;
}
const F_CORPO=faces(CORPO,'fundo'),F_TAMPA=faces(TAMPA,'topo');
const noPlano=(f,a,b)=>[0,1,2].map(i=>f.o[i]+f.u[i]*a+f.v[i]*b);

/* Laço: duas alças e duas pontas, cada uma uma tira de fita que faz curva no espaço. */
const LACOS=[1,-1].map(lado=>{
  const tiras=[],y=TAMPA.y1;
  const tira=(ang,centro,larg,n,tom)=>{
    const c=Math.cos(ang),s=Math.sin(ang),q=[];
    const pt=(t,l)=>{const[r,a]=centro(t),w=larg(t)*l;return[r*c-w*s,y+a,r*s+w*c]};
    for(let i=0;i<n;i++)q.push({p:[pt(i/n,-1),pt((i+1)/n,-1),pt((i+1)/n,1),pt(i/n,1)],tom:tom(i/n),fim:i===n-1});
    tiras.push(...q);
  };
  for(const a of[.5*lado,.5*lado+Math.PI])
    tira(a,t=>{const g=t*Math.PI*2;return[.4*(1-Math.cos(g)),.2+.25*(-Math.sin(g))*(.5+.5*(1-Math.cos(g))/2)+.09*(1-Math.cos(g))]},t=>.09+.16*Math.sin(Math.PI*t),14,t=>t<.5?1:0);
  for(const a of lado>0?[1.35,2.15]:[1.79,.99])
    tira(a,t=>[.1+.72*t,.14*(1-t)*(1-t)+.03+.05*Math.sin(t*6)],t=>.08+.06*t,6,()=>0);
  return tiras;
});

/* Papel de seda: bicos em volta da boca da caixa. */
const SEDA=[[0,1],[1,0],[0,-1],[-1,0]].map(([nx,nz],k)=>{
  const r=sorte(91+k*17),bicos=[];
  for(let i=0;i<=10;i++)bicos.push([-1+i/5,i%2?.34+r()*.24:.08+r()*.1]);
  return{nx,nz,bicos};
});

class Caixa{
  constructor(p,op){
    this.p=p;this.sem=op.semente|0;this.lado=op.lado||1;this.padrao=op.padrao|0;
    this.giro=(this.lado*(17+sorte(this.sem)()*9))*Math.PI/180;
    this.cg=Math.cos(this.giro);this.sg=Math.sin(this.giro);
    this.ergue=0;this.alvo=0;this.t=-1;this.passo=-1;this.w=0;
    for(const k of['tras','frente','tampa']){const c=document.createElement('canvas');c.className='cx cx-'+k;c.width=c.height=0;c.setAttribute('aria-hidden','true');this[k]=c}
    p.prepend(this.tras);p.append(this.frente,this.tampa);
    const sobe=v=>()=>{if(this.t<0){this.alvo=v;if(reduz)return;ativar(this)}};
    p.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')sobe(1)()});
    p.addEventListener('pointerleave',sobe(0));
    p.addEventListener('focus',()=>{if(p.matches(':focus-visible'))sobe(1)()});
    p.addEventListener('blur',sobe(0));
    this.vista=false;olho.observe(p);
    this.vigia=vigiar(op.raiz);this.vigia.observe(p);
  }
  medir(w){
    if(!w||Math.abs(w-this.w)<.5)return;
    this.w=w;
    const e=getComputedStyle(this.p),v=n=>e.getPropertyValue(n).trim();
    this.a=v('--a')||'#ff8a5c';this.l=v('--l')||'#ffe08a';this.s=v('--s')||'#dba93f';
    this.desenhar();
  }
  desenhar(){if(this.w&&this.vista){this.desenharCorpo();this.desenharTampa()}}
  /* longe da tela a caixa devolve a memória do desenho; ao chegar perto, desenha de novo */
  aparecer(v){
    if(v===this.vista)return;
    this.vista=v;
    if(v)this.desenhar();else for(const c of[this.tras,this.frente,this.tampa])c.width=c.height=0;
  }
  /* 3D -> tela, em pixels a partir do canto da caixa */
  proj(p){
    const x=p[0]*this.cg+p[2]*this.sg,z=-p[0]*this.sg+p[2]*this.cg;
    const y=p[1]*CI-z*SI,k=this.w*.325*LONGE/(LONGE-(p[1]*SI+z*CI));
    return[this.w*.5+x*k,this.w*.575-y*k];
  }
  abrirTela(c,area){
    const w=this.w,d=Math.min(devicePixelRatio||1,2),[l,t,la,al]=area;
    const W=Math.round(w*la*d),H=Math.round(w*al*d);
    if(c.width!==W||c.height!==H){c.width=W;c.height=H;c.style.cssText+=`;left:${l*w}px;top:${t*w}px;width:${la*w}px;height:${al*w}px`}
    const g=c.getContext('2d');g.setTransform(d,0,0,d,-l*w*d,-t*w*d);g.clearRect(l*w,t*w,la*w,al*w);
    g.lineCap=g.lineJoin='round';this.g=g;this.r=sorte(this.sem*131+Math.max(0,this.passo)*7919);return g;
  }
  /* ----- traço à mão ----- */
  risco(a,b,tremor){
    const r=this.r,j=()=>(r()-.5)*2*tremor,g=this.g;
    g.moveTo(a[0]+j(),a[1]+j());
    g.quadraticCurveTo((a[0]+b[0])/2+j()*1.6,(a[1]+b[1])/2+j()*1.6,b[0]+j(),b[1]+j());
  }
  /* aresta: duas passadas de lápis que passam um pouco do canto */
  aresta(a,b,grosso=1){
    const g=this.g,w=this.w,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;
    g.strokeStyle=TINTA;
    for(let i=0;i<2;i++){
      const e=(i?.4:1)*Math.min(w*.022,L*.12)*(.4+this.r()*.8)/L;
      g.globalAlpha=i?.6:.95;g.lineWidth=Math.max(.7,w*(i?.0055:.0095))*grosso;
      g.beginPath();this.risco([a[0]-dx*e,a[1]-dy*e],[b[0]+dx*e,b[1]+dy*e],w*(i?.008:.0035));g.stroke();
    }
    g.globalAlpha=1;
  }
  forma(pts){const g=this.g;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}
  contorno(l){ /* borda de papel recortado: o traço escuro aparece no fundo escuro */
    const g=this.g;g.strokeStyle=g.fillStyle=PAPEL;g.lineWidth=this.w*.036;
    for(const q of l){this.forma(q);g.stroke();g.fill()}
  }
  hachura(f,P,ang,passo,cor,larg,alfa){
    const g=this.g,c=Math.cos(ang),s=Math.sin(ang),R=Math.hypot(f.lu,f.lv)/2+.05,m=[f.lu/2,f.lv/2];
    g.strokeStyle=cor;g.lineWidth=larg;g.globalAlpha=alfa;g.beginPath();
    for(let d=-R;d<R;d+=passo){
      const e=d+(this.r()-.5)*passo*.45,q=k=>P(noPlano(f,m[0]-s*e+c*k,m[1]+c*e+s*k));
      this.risco(q(-R),q(R),this.w*.004);
    }
    g.stroke();g.globalAlpha=1;
  }
  tinta(f,P,q,avesso){
    const g=this.g,w=this.w,a=this.a,cor=this.padrao;
    g.save();this.forma(q);g.clip();
    if(avesso){
      g.fillStyle=mistura(PAPEL,this.a,.1);g.fillRect(-9e3,-9e3,2e4,2e4);
      this.hachura(f,P,.8,.13,TINTA,w*.005,.42);
      if(f.k!=='topo')this.hachura(f,P,-.7,.16,TINTA,w*.005,.3);
      g.restore();return;
    }
    const escala=w*.325;
    g.fillStyle=cor===0?mistura(PAPEL,a,.5):cor===2?mistura(PAPEL,a,.72):PAPEL;g.fillRect(-9e3,-9e3,2e4,2e4);
    if(cor===0)this.hachura(f,P,.95,.062,a,escala*.05,.9);
    if(cor===1)for(const k of[-.035,.035,0])this.hachura(Object.assign({},f,{lu:f.lu+k}),P,.785,.3,a,escala*.085,.8);
    if(cor===2){
      this.hachura(f,P,.95,.07,a,escala*.045,.85);
      g.strokeStyle='#ff8a5c';g.lineWidth=escala*.042;
      const e=.36;g.beginPath();
      for(let i=0,y=e*.4;y<f.lv+.1;y+=e/1.4,i++)for(let x=(i%2?.5:0)*e+.08;x<f.lu;x+=e)
        for(let n=0;n<=26;n++){const r=.095*(1-n/32),z=n*.55,c=P(noPlano(f,x+Math.cos(z)*r,y+Math.sin(z)*r));n?g.lineTo(c[0],c[1]):g.moveTo(c[0],c[1])}
      g.stroke();
    }
    if(cor===3)for(const an of[0,Math.PI/2])this.hachura(f,P,an,.28,'#2bb5a0',escala*.12,.5);
    if(f.sombra)this.hachura(f,P,-.75,.1,TINTA,w*.005,.18+.4*f.sombra);
    /* fita */
    const m=f.lu/2,fita=(x0,y0,x1,y1)=>{
      const c=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(k=>P(noPlano(f,k[0],k[1])));
      this.forma(c);g.fillStyle=mistura(PAPEL,this.l,.8);g.fill();
      g.save();g.clip();this.hachura(f,P,1.2,.055,this.l,escala*.035,.95);
      this.hachura(f,P,1.2,.15,this.s,w*.006,f.sombra?.9:.55);g.restore();return c;
    };
    const linhas=[];
    if(f.k==='topo'){const c=fita(0,m-.15,f.lu,m+.15);linhas.push([c[0],c[1]],[c[2],c[3]])}
    {const c=fita(m-.15,0,m+.15,f.lv);linhas.push([c[1],c[2]],[c[3],c[0]])}
    linhas.forEach(l=>this.aresta(l[0],l[1],.65));
    g.restore();
  }
  separar(fs,P){
    const fora=[],dentro=[];
    for(const f of fs){
      const q=[[0,0],[f.lu,0],[f.lu,f.lv],[0,f.lv]].map(k=>P(noPlano(f,k[0],k[1])));
      const ar=(q[1][0]-q[0][0])*(q[3][1]-q[0][1])-(q[1][1]-q[0][1])*(q[3][0]-q[0][0]);
      (ar<0?fora:dentro).push({f,q});
    }
    return{fora,dentro};
  }
  pintar(l,P,avesso){for(const{f,q}of l){this.tinta(f,P,q,avesso);for(let i=0;i<4;i++)this.aresta(q[i],q[(i+1)%4])}}
  /* ----- corpo e papel de seda ----- */
  seda(l,abre){
    if(abre<=0)return;
    const g=this.g;
    for(const s of l){
      const base=.97,pt=(x,a)=>{
        const h=a*abre,f=base+h*.75*abre-.05;
        return this.proj([s.nx?s.nx*f:x*base*(1+h*.12),CORPO.y1-.03+h*(1.15-.35*abre),s.nz?s.nz*f:x*base*(1+h*.12)]);
      };
      const topo=s.bicos.map(b=>pt(b[0],b[1])),q=[...topo,pt(1,0),pt(-1,0)];
      this.forma(q);g.fillStyle='#eef7f1';g.fill();g.save();g.clip();
      g.strokeStyle='#2bb5a0';g.lineWidth=this.w*.005;g.globalAlpha=.7;g.beginPath();
      s.bicos.forEach((b,i)=>{for(const d of[-.07,.05])this.risco(pt(b[0]+d,0),topo[i],this.w*.004)});g.stroke();g.restore();
      for(let i=0;i<topo.length-1;i++)this.aresta(topo[i],topo[i+1],.7);
    }
  }
  desenharCorpo(){
    const P=p=>this.proj(p),{fora,dentro}=this.separar(F_CORPO,P),abre=this.t<0?0:sai(.3,.75,this.t);
    const daFrente=s=>-s.nx*this.sg+s.nz*this.cg>0;
    if(this.t>=0){
      this.abrirTela(this.tras,PERTO);this.contorno(dentro.map(x=>x.q));this.pintar(dentro,P,true);
      this.seda(SEDA.filter(s=>!daFrente(s)),abre);
    }
    this.abrirTela(this.frente,this.t<0?JUSTO:PERTO);this.contorno(fora.map(x=>x.q));this.pintar(fora,P,false);
    this.seda(SEDA.filter(daFrente),abre);
  }
  /* ----- tampa ----- */
  mover(){
    const t=this.t,e=this.ergue;let y=e*.13,ab=e*.13,gz=0,x=0,z=0;
    if(t>=0){
      const v=sai(.12,1.05,t),q=lim((t-.12)/.93);
      y=e*.13*(1-v)-.07*Math.sin(Math.PI*lim(t/.14))+3.1*v-1.1*q*q;  /* aperta, salta e perde força */
      ab=e*.13+1.95*suave(.12,.8,t);                                  /* abre para trás e mostra o avesso */
      gz=this.lado*.75*suave(.25,1.05,t);x=this.lado*.8*suave(.2,1.05,t);z=-.5*v;
    }
    const ca=Math.cos(ab),sa=Math.sin(ab),cz=Math.cos(gz),sz=Math.sin(gz),m=(TAMPA.y0+TAMPA.y1)/2,h=TAMPA.h;
    /* no começo o giro é na borda de trás, como dobradiça; no voo, no centro da tampa */
    const k=-h*(1-suave(.15,.6,t));
    return p=>{
      const a=p[1]-m,b=p[2]-k,py=a*ca+b*sa,pz=-a*sa+b*ca,px=p[0];
      return this.proj([px*cz-py*sz+x,px*sz+py*cz+m+y,pz+k+z]);
    };
  }
  laco(P,sobre){
    const g=this.g,w=this.w,M=LACOS[this.lado>0?0:1].map(s=>({s,q:s.p.map(P)}));
    this.contorno(M.map(x=>x.q));
    const fatia=x=>{
      const{s,q}=x;this.forma(q);g.fillStyle=g.strokeStyle=s.tom?mistura(this.l,this.s,.62):mistura(PAPEL,this.l,.92);g.lineWidth=.8;g.fill();g.stroke();
      g.strokeStyle=this.s;g.lineWidth=w*.006;g.globalAlpha=.8;g.beginPath();
      const p=k=>[q[0][0]+(q[3][0]-q[0][0])*k,q[0][1]+(q[3][1]-q[0][1])*k];
      this.risco(p(.12+this.r()*.2),p(.55+this.r()*.35),w*.003);g.stroke();g.globalAlpha=1;
      this.aresta(q[0],q[1],.8);this.aresta(q[3],q[2],.8);if(s.fim&&!s.tom)this.aresta(q[1],q[2],.8);
    };
    const alcas=M.slice(0,28),pontas=M.slice(28);
    pontas.forEach(fatia);
    /* cada alça: primeiro a parte de baixo, depois a de cima */
    for(const a of[alcas.slice(0,14),alcas.slice(14)]){a.sort((x,y)=>y.s.tom-x.s.tom);if(!sobre)a.reverse();a.forEach(fatia)}
    /* nó */
    const c=P([0,TAMPA.y1+.2,0]),r=w*.055,no=[];
    for(let i=0;i<10;i++){const z=i/10*Math.PI*2;no.push([c[0]+Math.cos(z)*r*(1+.1*Math.cos(2*z)),c[1]+Math.sin(z)*r*.86])}
    this.forma(no);g.fillStyle=mistura(PAPEL,this.l,.92);g.fill();
    for(let i=0;i<10;i++)this.aresta(no[i],no[(i+1)%10],.8);
    g.strokeStyle=this.s;g.lineWidth=w*.007;g.beginPath();
    for(const d of[-.4,0,.4])this.risco([c[0]+d*r,c[1]-r*.5],[c[0]+d*r*1.3,c[1]+r*.45],w*.004);g.stroke();
  }
  desenharTampa(){
    const P=this.mover(),{fora,dentro}=this.separar(F_TAMPA,P);
    this.abrirTela(this.tampa,this.t<0?JUSTO:VOO);
    const cima=fora.some(x=>x.f.k==='topo');
    if(!cima)this.laco(P,false);
    this.contorno([...dentro,...fora].map(x=>x.q));
    this.pintar(dentro,P,true);this.pintar(fora,P,false);
    if(cima)this.laco(P,true);
  }
  /* devolve false quando não há mais o que animar */
  quadro(agora){
    if(!this.w)return true;
    const dt=Math.min(.05,(agora-(this.antes||agora))/1000);this.antes=agora;
    const passo=Math.floor(agora/95),novo=passo!==this.passo;this.passo=passo; /* o traço "respira" ~10x por segundo */
    if(this.t>=0){
      this.t=(agora-this.t0)/1000;
      if(this.vista&&this.t<1.15)this.desenharTampa();
      if(this.vista&&(novo||this.t<.8))this.desenharCorpo();
      return this.t<1.6;
    }
    const d=this.alvo-this.ergue;this.ergue+=d*Math.min(1,dt*12);
    if(Math.abs(d)<.004)this.ergue=this.alvo;
    if(this.vista&&(novo||this.ergue!==this.alvo))this.desenharTampa();
    return this.alvo>0||this.ergue!==this.alvo;
  }
}

const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches;
const vivas=new Set(),porBotao=new WeakMap();let rodando=0;
function ativar(c){vivas.add(c);c.antes=0;if(!rodando)rodando=requestAnimationFrame(laco)}
function laco(t){
  for(const c of vivas)if(!c.p.isConnected||!c.quadro(t))vivas.delete(c);
  rodando=vivas.size?requestAnimationFrame(laco):0;
}
const olho=new ResizeObserver(l=>l.forEach(e=>{const c=porBotao.get(e.target);if(c)c.medir(e.target.clientWidth)}));
const vigias=new Map();
function vigiar(raiz){
  raiz=raiz||null;
  if(!vigias.has(raiz))vigias.set(raiz,new IntersectionObserver(l=>l.forEach(e=>{const c=porBotao.get(e.target);if(c)c.aparecer(e.isIntersecting)}),{root:raiz,rootMargin:'500px 0px'}));
  return vigias.get(raiz);
}

window.CaixaCroqui={
  montar(p,op){const c=new Caixa(p,op||{});porBotao.set(p,c);return c},
  abrir(p){const c=porBotao.get(p);if(!c)return;c.t0=performance.now();c.t=0;ativar(c)},
  soltar(p){const c=porBotao.get(p);if(!c)return;olho.unobserve(p);c.vigia.unobserve(p);vivas.delete(c);[c.tras,c.frente,c.tampa].forEach(e=>e.remove());porBotao.delete(p)}
};
})();
