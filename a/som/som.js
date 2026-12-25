/* som.js : toca os sons do mod no site. Um mp3 por grupo (sons.json diz onde cada som comeca) e trilhas.json diz quando cada um toca nos videos e nos bosses. */
window.SOM=(()=>{
  const B=document.currentScript.src.replace(/[^/]*$/,''),bufs={},vivos=new Set(),vez={};let ctx,saida,meta,tri,dono=null;
  const S={tx:{ouvir:'',ligado:'',erro:''}};
  const json=n=>fetch(B+n).then(r=>{if(!r.ok)throw Error(n);return r.json()});
  S.dados=()=>meta||(meta=json('sons.json').catch(e=>{meta=null;throw e}));
  S.trilhas=()=>tri||(tri=json('trilhas.json').catch(e=>{tri=null;throw e}));
  /** Tem que ser chamado dentro do toque da pessoa: o navegador so libera som assim. */
  S.acorda=()=>{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();const c=ctx.createDynamicsCompressor();c.threshold.value=-9;c.ratio.value=6;saida=ctx.createGain();saida.gain.value=.85;saida.connect(c);c.connect(ctx.destination)}if(ctx.state!=='running')ctx.resume();return ctx};
  const grupo=g=>bufs[g]||(bufs[g]=fetch(B+g+'.mp3').then(r=>{if(!r.ok)throw Error(g);return r.arrayBuffer()}).then(a=>new Promise((y,n)=>ctx.decodeAudioData(a,b=>{bufs[g].b=b;y(b)},n))).catch(e=>{delete bufs[g];throw e}));
  S.pronto=async ks=>{const m=await S.dados();await Promise.all([...new Set(ks.map(k=>m[k][0]))].map(grupo));return m};
  /** Toca ja (o grupo tem que estar carregado). at = daqui a quantos segundos. Devolve quanto dura. */
  function solta(m,k,v=1,p=1,at=0){
    const [g,l]=m[k],b=bufs[g]&&bufs[g].b;if(!b)return 0;const [t,d]=l[vez[k]=((vez[k]??-1)+1)%l.length],s=ctx.createBufferSource(),q=ctx.createGain(),w=ctx.currentTime+at;
    s.buffer=b;s.playbackRate.value=p;q.gain.value=v;s.connect(q);q.connect(saida);s.start(w,t,d+.06);const x={s,q};vivos.add(x);s.onended=()=>vivos.delete(x);return d/p;
  }
  S.cala=()=>{for(const x of vivos){try{x.q.gain.setTargetAtTime(0,ctx.currentTime,.03);x.s.stop(ctx.currentTime+.15)}catch(e){}}vivos.clear()};
  S.toca=async k=>{S.acorda();const m=await S.pronto([k]);return solta(m,k)};
  /** [[segundo, chave, volume, tom], ...] */
  S.fila=async l=>{S.acorda();const m=await S.pronto(l.map(x=>x[1]));S.cala();for(const [t,k,v,p] of l)solta(m,k,v,p,t);return m};
  /** Acompanha um relogio: chame com o tempo atual; solta o que passou desde a ultima vez. */
  S.ponteiro=()=>{let ant=-1,nome='';return {zera(t){ant=t},anda(n,l,t,m){if(n!==nome){if(nome)S.cala();nome=n;ant=t<1.5?-1:t}if(t<ant-1e-3)ant=-1;for(const [q,k,v,p] of l)if(q>ant&&q<=t&&!(k.endsWith('.ambient')&&Math.random()<.6))solta(m,k,v,p);ant=t}}};
  const ALTO='<svg viewBox="0 0 16 16" width="18" height="18" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zM10 6h1v4h-1zM12 4h1v1h1v6h-1v1h-1v-1h1V5h-1z"/></svg>';
  S.icone=ALTO;
  /** Botao de som em um video. So um video toca por vez. */
  S.video=(box,v,clip)=>{S.trilhas().then(T=>{
    const l=T.clips[clip];if(!l||!l.length||!v.isConnected)return;const b=document.createElement('button');b.type='button';b.className='somb';b.innerHTML=ALTO;const tx=document.createElement('b');b.append(tx);box.append(b);
    const pinta=()=>{const on=dono===box;tx.textContent=on?S.tx.ligado:S.tx.ouvir;b.setAttribute('aria-pressed',on)};box.pinta=pinta;
    async function segue(){let m;try{m=await S.pronto(l.map(x=>x[1]))}catch(e){tx.textContent=S.tx.erro;dono=null;return}
      const p=S.ponteiro();if(dono!==box)return;p.zera(v.currentTime);let era=true;
      (function passo(){if(dono!==box||!v.isConnected){if(dono===null)S.cala();return}if(!v.paused){p.anda(clip,l,v.currentTime,m);era=true}else if(era){era=false;S.cala()}requestAnimationFrame(passo)})()}
    b.onclick=e=>{e.stopPropagation();S.acorda();const era=dono;S.cala();dono=dono===box?null:box;if(era&&era!==box&&era.pinta)era.pinta();pinta();if(dono===box){v.currentTime=0;v.play().catch(()=>{});segue()}};
    pinta();if(dono===box){S.cala();segue()}
  }).catch(()=>{})};
  S.solta=solta;return S;
})();
