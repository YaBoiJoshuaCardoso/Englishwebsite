// Number-matrix field: a grid of digits that ripples in a slow wave and lights up in the page's pop color near the cursor.
(function(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pop=getComputedStyle(document.body).getPropertyValue('--pop').trim()||'#3d6bff';
  const hex=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.substr(i,2),16));};
  const P=hex(pop), B=[61,107,255];
  const CH='0123456789';
  document.querySelectorAll('canvas.matrix').forEach(cv=>{
    const ctx=cv.getContext('2d'); let W,H,cols,rows,grid,dpr,S=22, mx=-1e4,my=-1e4;
    function size(){
      const r=cv.parentElement.getBoundingClientRect(); dpr=Math.min(2,devicePixelRatio||1);
      W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';
      S=W<700?18:22; cols=Math.ceil(W/S);rows=Math.ceil(H/S);
      grid=Array.from({length:cols*rows},()=>CH[(Math.random()*10)|0]);
    }
    cv.parentElement.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;});
    cv.parentElement.addEventListener('pointerleave',()=>{mx=my=-1e4;});
    function frame(t){
      t=t||0; ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
      ctx.font=`${S*0.42}px "Sixtyfour", monospace`; ctx.textAlign='center'; ctx.textBaseline='middle';
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const px=x*S+S/2, py=y*S+S/2, i=y*cols+x;
        const wave=(Math.sin(x*0.22+y*0.12-t*0.0012)+Math.sin(x*0.05-y*0.3+t*0.0008))*0.5; // -1..1
        const d=Math.hypot(px-mx,py-my), near=Math.max(0,1-d/170);
        if(near>0.2&&Math.random()<0.15) grid[i]=CH[(Math.random()*10)|0];
        else if(Math.random()<0.0015) grid[i]=CH[(Math.random()*10)|0];
        let a=0.07+Math.max(0,wave)*0.22;
        const c=near>0?B.map((v,k)=>Math.round(v+(P[k]-v)*near)):B;
        a=Math.min(1,a+near*0.9);
        ctx.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${a})`;
        ctx.fillText(wave>0.82&&!near?'·':grid[i],px,py);
      }
      if(!reduce) requestAnimationFrame(frame);
    }
    size(); let tm; addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(size,150);});
    (document.fonts?document.fonts.ready:Promise.resolve()).then(()=>frame(0));
  });
})();

// ---------- wordmark fit + reactive pixel letters + custom cursor
(function(){
  const ready=document.fonts?document.fonts.ready:Promise.resolve();
  function fit(){document.querySelectorAll('[data-fit]').forEach(el=>{
    el.style.fontSize='100px'; const w=el.parentElement.clientWidth, s=el.getBoundingClientRect().width;
    if(s) el.style.fontSize=(100*w/s*0.99)+'px';});}
  ready.then(fit); addEventListener('resize',fit);
  const fine=matchMedia('(pointer:fine)').matches, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // letters: scanlines + bleed swell near the pointer
  const letters=[...document.querySelectorAll('[data-react] i:not(.sp)')];
  let mx=-1e4,my=-1e4;
  addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;},{passive:true});
  function letterLoop(){
    for(const L of letters){const r=L.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) continue;
      const cx=r.left+r.width/2, cy=r.top+r.height/2, d=Math.hypot(mx-cx,my-cy), k=Math.max(0,1-d/(r.height*2.2));
      L.style.fontVariationSettings=`"BLED" ${Math.round(k*35)}, "SCAN" ${Math.round(50-k*50)}`;
      L.style.transform=`translateY(${(-k*8).toFixed(1)}%) `; L.style.color=k>0.05?`color-mix(in srgb, var(--pop) ${Math.round(k*100)}%, currentColor)`:'';}
    requestAnimationFrame(letterLoop);}
  if(letters.length&&!reduce) letterLoop();
  if(!fine) return;
  document.documentElement.classList.add('has-cursor');
  const dot=document.createElement('div'); dot.className='cur-dot';
  const ring=document.createElement('div'); ring.className='cur-ring'; ring.innerHTML='<span></span>';
  document.body.append(ring,dot);
  let rx=innerWidth/2, ry=innerHeight/2, tx=rx, ty=ry, last=0, lx=0, ly=0;
  addEventListener('pointermove',e=>{tx=e.clientX;ty=e.clientY;dot.style.transform=`translate(${tx}px,${ty}px)`;
    const now=performance.now(), dist=Math.hypot(tx-lx,ty-ly);
    if(!reduce&&!ring.classList.contains('mini')&&now-last>45&&dist>14){last=now;lx=tx;ly=ty;spawn(tx,ty,1);} },{passive:true});
  (function loop(){const L=ring.classList.contains('mini')?0.45:0.16;rx+=(tx-rx)*L;ry+=(ty-ry)*L;ring.style.transform=`translate(${rx}px,${ry}px)`;requestAnimationFrame(loop);})();
  function spawn(x,y,n,burst){for(let i=0;i<n;i++){const s=document.createElement('b');s.className='cur-bit';s.textContent=(Math.random()*10|0);
    const a=Math.random()*Math.PI*2, v=burst?40+Math.random()*60:8+Math.random()*14;
    s.style.left=x+'px';s.style.top=y+'px';s.style.setProperty('--dx',(Math.cos(a)*v)+'px');s.style.setProperty('--dy',(burst?Math.sin(a)*v:-20-Math.random()*30)+'px');
    document.body.appendChild(s);setTimeout(()=>s.remove(),900);}}
  addEventListener('pointerdown',e=>{ring.classList.add('down');if(!reduce)spawn(e.clientX,e.clientY,10,true);});
  addEventListener('pointerup',()=>ring.classList.remove('down'));
  document.addEventListener('pointerover',e=>{
    const inNav=!!e.target.closest('.mast'); ring.classList.toggle('mini',inNav); dot.classList.toggle('mini',inNav);
    if(inNav){ring.classList.remove('hover','label');return;}
    const t=e.target.closest('a,button,[data-cursor]');
    if(t){ring.classList.add('hover');const lab=t.dataset.cursor||'';ring.querySelector('span').textContent=lab;ring.classList.toggle('label',!!lab);}
    else ring.classList.remove('hover','label');});
  document.addEventListener('mouseleave',()=>{ring.style.opacity=0;dot.style.opacity=0;});
  document.addEventListener('mouseenter',()=>{ring.style.opacity='';dot.style.opacity='';});
  // magnetic nav + buttons
  document.querySelectorAll('.mast nav a,.logo,.meta a').forEach(a=>{
    a.addEventListener('pointermove',e=>{const r=a.getBoundingClientRect();a.style.transform=`translate(${(e.clientX-r.left-r.width/2)*0.12}px,${(e.clientY-r.top-r.height/2)*0.15}px)`;});
    a.addEventListener('pointerleave',()=>{a.style.transform='';});});
})();

// ---------- photo trail: Josh's photos pop up and follow the cursor across the cover
(function(){
  const cover=document.querySelector('[data-trail]'); if(!cover) return;
  let list=[]; try{list=JSON.parse(cover.dataset.trail||'[]');}catch(e){}
  if(!list.length||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  list.forEach(src=>{const i=new Image();i.src=src;}); // preload
  let idx=0,lx=null,ly=null,z=1; const STEP=innerWidth<700?55:80, MAX=7, live=[];
  const rowEl=cover.querySelector('.cover-row'), wm=cover.querySelector('.wordmark');
  function zone(){ // band between the top labels and the name: photos live only here
    const r=cover.getBoundingClientRect(), top=rowEl.getBoundingClientRect().bottom-r.top+12, bot=wm.getBoundingClientRect().top-r.top-12;
    const h=Math.max(0,bot-top), w=Math.min(Math.max(90,innerWidth*0.12),185,h/1.25);
    return {r,top,bot,w,h:w*1.25};}
  cover.addEventListener('pointermove',e=>{
    const Z=zone(), x0=e.clientX-Z.r.left, y0=e.clientY-Z.r.top;
    if(y0<Z.top||y0>Z.bot||Z.w<60){lx=null;return;}
    const pad=Z.w*0.75, x=Math.min(Math.max(x0,pad),Z.r.width-pad), y=Math.min(Math.max(y0,Z.top+Z.h*0.6),Z.bot-Z.h*0.6);
    if(lx===null){lx=x;ly=y;}
    if(Math.hypot(x-lx,y-ly)<STEP) return;
    const dx=x-lx; lx=x;ly=y;
    const img=document.createElement('img'); img.className='trail'; img.alt=''; img.src=list[idx++%list.length];
    img.style.left=x+'px'; img.style.top=y+'px'; img.style.width=Z.w+'px'; img.style.zIndex=z++;
    img.style.setProperty('--rot',(Math.max(-1,Math.min(1,dx/120))*5+(Math.random()*4-2)).toFixed(1)+'deg');
    cover.appendChild(img); live.push(img);
    if(live.length>MAX){const old=live.shift();old.classList.add('out');setTimeout(()=>old.remove(),500);}
    setTimeout(()=>{if(img.isConnected){img.classList.add('out');setTimeout(()=>img.remove(),500);const k=live.indexOf(img);if(k>-1)live.splice(k,1);}},1100);
  },{passive:true});
})();
