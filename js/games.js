(() => {
  "use strict";
  const MEMORY_PAIRS=["✉","✿","✦","☾","♫","❦"];
  const RANCIO=["Inténtalo de nuevo. Lástima por los españoles sin luz jajaja","Segundo Argentina, primero yo, tercero tú jajaja","Ni el cero se atrevió a tanto","MVP, ban a Hanabi","Robo magistral para malo","Ni mi gato era tan bueno para esto","Yaper... ya perdió","Ese tiro fue decorativo","Casi. Bueno, no tan casi","Te hizo el amague"];
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  // CAMBIA AQUÍ el texto de la estrella
  const STAR_TEXT="¡Estrella dorada! Llegaste a la meta.";

  let activeGame="hook",initialized=false;
  let memoryDeck=[],flippedIndices=[],matchedIndices=new Set(),memoryMoves=0,memoryLock=false;
  let hookRaf=null,hookState=null,fireflyTimer=null,mineTimer=null;
  const gameTimeouts=new Set();

  function stopAll(){if(hookRaf!==null)cancelAnimationFrame(hookRaf);hookRaf=null;if(fireflyTimer)clearInterval(fireflyTimer);fireflyTimer=null;if(mineTimer)clearInterval(mineTimer);mineTimer=null;gameTimeouts.forEach(clearTimeout);gameTimeouts.clear();if(memoryLock){memoryLock=false;flippedIndices=[]}}
  function scheduleGameTimeout(callback,delay){const timer=setTimeout(()=>{gameTimeouts.delete(timer);callback()},delay);gameTimeouts.add(timer);return timer}
  function shuffle(l){const c=l.slice();for(let i=c.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[c[i],c[j]]=[c[j],c[i]]}return c}
  function saveScore(g,s,lower=false){const k="ranking_"+g;let r=JSON.parse(localStorage.getItem(k)||"[]");r.push(s);r.sort((a,b)=>lower?a-b:b-a);r=[...new Set(r)].slice(0,5);localStorage.setItem(k,JSON.stringify(r))}
  function rankingHTML(g,label){const r=JSON.parse(localStorage.getItem("ranking_"+g)||"[]");return r.length?`<div class="ranking-head"><b>Clasificación</b><button type="button" class="btn-ghost" data-clear-ranking="${g}">Borrar puntajes</button></div><ol class="ranking">${r.map(s=>`<li>${s} ${label}</li>`).join("")}</ol>`:""}

  function floatCard(mount,text,star=false){
    closeFloat(mount);
    const d=document.createElement("div");d.className="float-card";
    d.innerHTML=`<div class="float-inner">${star?`<div class="float-star">⭐</div>`:""}<p>${star?STAR_TEXT:text}</p><button type="button" class="btn-ghost" data-action="close-float">Seguir</button></div>`;
    mount.querySelector(".float-wrap")?.appendChild(d);
  }
  function closeFloat(mount){mount.querySelector(".float-card")?.remove()}

  function buildMemoryDeck(){memoryDeck=shuffle([...MEMORY_PAIRS,...MEMORY_PAIRS]).map((symbol,idx)=>({id:idx,symbol}));flippedIndices=[];matchedIndices=new Set();memoryMoves=0;memoryLock=false}
  function drawHeart(ctx,x,y,size,color){ctx.save();ctx.translate(x,y);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,size*.35);ctx.bezierCurveTo(-size,-size*.35,-size*.9,-size*1.1,0,-size*.4);ctx.bezierCurveTo(size*.9,-size*1.1,size,-size*.35,0,size*.35);ctx.fill();ctx.restore()}
  function drawFranco(ctx,x,y){
    ctx.fillStyle="#7c4a2d";ctx.beginPath();ctx.ellipse(x,y-18,26,8,0,0,7);ctx.fill(); // sombrero
    ctx.fillRect(x-14,y-34,28,18);
    ctx.fillStyle="#f2c49b";ctx.beginPath();ctx.arc(x,y-4,15,0,7);ctx.fill(); // cara
    ctx.fillStyle="#2f2833";ctx.beginPath();ctx.arc(x-5,y-6,2,0,7);ctx.arc(x+5,y-6,2,0,7);ctx.fill();
    ctx.fillStyle="#9e475a";ctx.fillRect(x-16,y+10,32,20); // chaqueta
    ctx.fillStyle="#fff";ctx.font="bold 11px sans-serif";ctx.textAlign="center";ctx.fillText("FRANCO",x,y+46);
  }
  const HEART_TYPES=[
    {color:"#d95f7c",points:1,speed:1},{color:"#06b6d4",points:2,speed:1.3},
    {color:"#8b5cf6",points:3,speed:1.6},{color:"#f59e0b",points:5,speed:2.6,gold:true}
  ];
  function newHeart(s){
    const gold=Math.random()<0.12;
    const t=gold?HEART_TYPES[3]:HEART_TYPES[Math.floor(Math.random()*3)];
    const left=Math.random()>.5;
    return{x:left?-18:s.width+18,y:50+Math.random()*130,r:gold?13:15,vx:(left?1:-1)*(1.3+Math.random())*t.speed,alive:true,...t};
  }

  function renderHookGame(mount){
    stopAll();let starShown=false;
    hookState={score:0,width:560,height:300,originX:280,originY:250,hook:{active:false,returning:false,angle:-Math.PI/2,length:0,maxLength:320,speed:9,caughtHeart:null},hearts:[]};
    for(let i=0;i<4;i++){const h=newHeart(hookState);h.x=80+i*130;hookState.hearts.push(h)}
    mount.innerHTML=`<div class="game-toolbar"><span id="hook-status" class="game-status">Puntos: 0 · Rosa 1 · Azul 2 · Morado 3 · Dorado 5</span><button type="button" class="btn-ghost" data-action="reset">Reiniciar</button></div>
      <div class="float-wrap"><div class="hook-arena"><canvas id="hook-canvas" class="hook-canvas" width="560" height="300"></canvas></div></div>
      <p id="hook-feedback" class="hook-hint">Toca donde Franco debe lanzar el gancho.</p>${rankingHTML("hook","puntos")}`;
    const canvas=document.getElementById("hook-canvas"),statusEl=document.getElementById("hook-status"),feedbackEl=document.getElementById("hook-feedback"),ctx=canvas.getContext("2d");
    canvas.addEventListener("pointerdown",e=>{if(hookState.hook.active)return;const r=canvas.getBoundingClientRect();const tx=(e.clientX-r.left)*560/r.width,ty=(e.clientY-r.top)*300/r.height;hookState.hook.angle=Math.atan2(Math.min(-24,ty-hookState.originY),tx-hookState.originX);hookState.hook.active=true;hookState.hook.returning=false;hookState.hook.length=0;hookState.hook.caughtHeart=null});
    function tick(){
      if(activeGame!=="hook")return;const s=hookState,h=s.hook;
      s.hearts.forEach(ht=>{if(ht.alive){ht.x+=ht.vx;if(ht.x<-30)ht.x=590;if(ht.x>590)ht.x=-30}});
      if(h.active){
        const tipX=s.originX+Math.cos(h.angle)*h.length,tipY=s.originY+Math.sin(h.angle)*h.length;
        if(!h.returning){h.length+=h.speed;
          for(const ht of s.hearts){if(ht.alive&&Math.hypot(tipX-ht.x,tipY-ht.y)<=ht.r+12){ht.alive=false;h.caughtHeart=ht;h.returning=true;break}}
          if(h.length>=h.maxLength||tipX<8||tipX>552||tipY<8)h.returning=true;
        }else{h.length-=h.speed*1.15;
          if(h.caughtHeart){h.caughtHeart.x=s.originX+Math.cos(h.angle)*h.length;h.caughtHeart.y=s.originY+Math.sin(h.angle)*h.length}
          if(h.length<=0){h.length=0;h.active=false;h.returning=false;
            if(h.caughtHeart){s.score+=h.caughtHeart.points;statusEl.textContent=`Puntos: ${s.score} · Rosa 1 · Azul 2 · Morado 3 · Dorado 5`;
              feedbackEl.textContent=h.caughtHeart.gold?"¡El dorado! +5":`+${h.caughtHeart.points}, buen gancho`;saveScore("hook",s.score);
              s.hearts.push(newHeart(s));h.caughtHeart=null;
              if(s.score>=15&&!starShown){starShown=true;floatCard(mount,"",true)}
            }else feedbackEl.textContent=pick(RANCIO);
          }
        }
      }
      ctx.clearRect(0,0,560,300);
      s.hearts.forEach(ht=>{if(ht.alive||ht===h.caughtHeart){drawHeart(ctx,ht.x,ht.y+4,ht.r,ht.color);if(ht.gold){ctx.fillStyle="#92400e";ctx.font="bold 10px sans-serif";ctx.textAlign="center";ctx.fillText("5",ht.x,ht.y+2)}}});
      const tipX=s.originX+Math.cos(h.angle)*h.length,tipY=s.originY+Math.sin(h.angle)*h.length;
      ctx.strokeStyle="#4d4354";ctx.lineWidth=4;ctx.setLineDash([8,6]);ctx.beginPath();ctx.moveTo(s.originX,s.originY);ctx.lineTo(tipX,tipY);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle="#2f2833";ctx.lineWidth=4;ctx.beginPath();ctx.arc(tipX,tipY,9,0.4,5.2);ctx.stroke();
      drawFranco(ctx,s.originX,s.originY+12);
      hookRaf=requestAnimationFrame(tick);
    }
    hookRaf=requestAnimationFrame(tick);
  }

  function renderFindHearts(mount){
    stopAll();
    const totalCells=25,totalHearts=7;
    const order=shuffle([...Array(totalCells).keys()]);
    const hearts=new Set(order.slice(0,totalHearts)),bomb=order[totalHearts];
    let found=0,blanks=0,time=30,ended=false;
    mount.innerHTML=`<div class="game-toolbar"><span class="game-status" id="mine-status">Corazones: 0 / ${totalHearts} · Tiempo: 30s</span><button type="button" class="btn-ghost" data-action="reset">Reiniciar</button></div>
      <div class="float-wrap"><div class="mine-grid" id="mine-grid">${Array.from({length:totalCells},(_,i)=>`<button type="button" class="mine-cell" data-mine="${i}">?</button>`).join("")}</div></div>
      <p class="game-feedback">Ojo, hay una bomba de confeti escondida. Si sale, se reinicia.</p>${rankingHTML("find","corazones")}`;
    const status=document.getElementById("mine-status"),update=()=>status.textContent=`Corazones: ${found} / ${totalHearts} · Tiempo: ${time}s`;
    function end(text,star=false){if(ended)return;ended=true;clearInterval(mineTimer);saveScore("find",found);floatCard(mount,text,star)}
    mineTimer=setInterval(()=>{time--;update();if(time<=0)end(pick(RANCIO)+` Encontraste ${found}.`)},1000);
    document.getElementById("mine-grid").onclick=e=>{
      const cell=e.target.closest("[data-mine]");if(!cell||ended)return;const i=+cell.dataset.mine;
      if(cell.disabled)return;
      cell.disabled=true;
      if(i===bomb){
        cell.textContent="🎉";cell.classList.add("is-bomb");
        ended=true;clearInterval(mineTimer);mineTimer=null;
        const wrap=mount.querySelector(".float-wrap");
        for(let k=0;k<24;k++){const c=document.createElement("span");c.className="confetti";c.textContent=pick(["🎊","✨","💖","🎉"]);c.style.left=Math.random()*95+"%";c.style.top="0";wrap.appendChild(c)}
        floatCard(mount,"¡Bomba de confeti! Se reinicia jajaja");
        scheduleGameTimeout(()=>{if(activeGame==="find")renderFindHearts(mount)},1400);return;
      }
      if(hearts.has(i)){cell.textContent="♥";cell.classList.add("is-heart");found++}
      else{cell.textContent="";cell.classList.add("is-blank");blanks++}
      update();
      if(found===totalHearts)end(`¡Todos! Te sobraron ${time}s y solo eliminaste ${blanks} blancos.`,blanks<=5);
    };
  }

  function renderMemory(mount){
    stopAll();const total=MEMORY_PAIRS.length,pairs=matchedIndices.size/2,done=pairs===total;
    if(done)saveScore("memory",memoryMoves,true);
    mount.innerHTML=`<div class="game-toolbar"><span class="game-status">Parejas: ${pairs} / ${total} · Intentos: ${memoryMoves}</span><button type="button" class="btn-ghost" data-action="memory-reset">Reiniciar</button></div>
      <div class="float-wrap"><div class="memory-grid">${memoryDeck.map((card,idx)=>{const rev=flippedIndices.includes(idx)||matchedIndices.has(idx);return `<button type="button" class="memory-card ${rev?"is-revealed":""} ${matchedIndices.has(idx)?"is-matched":""}" data-memory-index="${idx}">${rev?card.symbol:"?"}</button>`}).join("")}</div></div>
      ${rankingHTML("memory","intentos")}`;
    if(done)floatCard(mount,`Listo en ${memoryMoves} intentos.`,true);
  }

  function showCollection(){const el=document.getElementById("collection");if(!el)return;const col=JSON.parse(localStorage.getItem("coleccion")||"[]");
    el.innerHTML=col.length?col.map((s,i)=>`<div class="paint-item"><img src="${s}" alt="Cuadro guardado"><button type="button" class="paint-delete" data-delete-paint="${i}">×</button></div>`).join(""):`<p class="hook-hint">Todavía no hay cuadros guardados.</p>`}
  function renderPaint(mount){
    stopAll();
    mount.innerHTML=`<div class="game-toolbar"><span class="game-status">Pinta lo que quieras</span><button type="button" class="btn-ghost" data-action="paint-clear">Borrar lienzo</button></div>
      <canvas id="paint-canvas" class="paint-canvas" width="560" height="340"></canvas>
      <div class="paint-tools"><input type="color" id="paint-color" value="#d95f7c"><input type="range" id="paint-size" min="2" max="28" value="6">
      <button type="button" class="btn-ghost" data-action="paint-save">Terminar cuadro</button>
      <button type="button" class="btn-ghost" data-action="paint-delete-all">Borrar toda la colección</button></div>
      <p class="game-feedback" id="paint-feedback">Cuando termines, lo guardas y queda en tu colección.</p><div class="collection" id="collection"></div>`;
    const canvas=document.getElementById("paint-canvas"),ctx=canvas.getContext("2d");ctx.lineCap="round";let down=false;
    const pos=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*560/r.width,y:(e.clientY-r.top)*340/r.height}};
    canvas.onpointerdown=e=>{down=true;const p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y)};
    canvas.onpointermove=e=>{if(!down)return;const p=pos(e);ctx.strokeStyle=document.getElementById("paint-color").value;ctx.lineWidth=document.getElementById("paint-size").value;ctx.lineTo(p.x,p.y);ctx.stroke()};
    canvas.onpointerup=()=>down=false;canvas.onpointercancel=()=>down=false;showCollection();
  }

  function renderFireflies(mount){
    stopAll();let score=0,fails=0,starShown=false,ended=false;
    mount.innerHTML=`<div class="game-toolbar"><span class="game-status" id="ff-status">Atrapadas: 0 · Fallos: 0/3</span><button type="button" class="btn-ghost" data-action="reset">Reiniciar</button></div>
      <div class="float-wrap"><div class="firefly-board" id="ff-board"></div></div>
      <p class="game-feedback" id="ff-feedback">Toca los foquitos antes de que se apaguen.</p>${rankingHTML("fireflies","luciérnagas")}`;
    const board=document.getElementById("ff-board"),update=()=>{document.getElementById("ff-status").textContent=`Atrapadas: ${score} · Fallos: ${fails}/3`};
    fireflyTimer=setInterval(()=>{
      const b=document.createElement("button");b.type="button";b.className="firefly";b.setAttribute("aria-label","Luciérnaga");
      b.style.left=(8+Math.random()*84)+"%";b.style.top=(10+Math.random()*80)+"%";
      let caught=false;b.onclick=()=>{if(ended)return;caught=true;score++;b.remove();update();
        if(score>=15&&!starShown){starShown=true;saveScore("fireflies",score);floatCard(mount,"",true)}};
      board.appendChild(b);
      scheduleGameTimeout(()=>{if(ended||caught||!b.parentNode||activeGame!=="fireflies")return;b.remove();fails++;update();
        if(fails>=3){ended=true;clearInterval(fireflyTimer);fireflyTimer=null;saveScore("fireflies",score);floatCard(mount,pick(RANCIO)+` Hiciste ${score}.`,score>=15)}
      },1200);
    },850);
  }

  function renderActiveGame(){
    const mount=document.getElementById("games-mount");if(!mount)return;
    document.querySelectorAll(".game-tab[data-game]").forEach(tab=>{const sel=tab.dataset.game===activeGame;tab.classList.toggle("is-active",sel);tab.setAttribute("aria-selected",String(sel))});
    if(activeGame==="hook")renderHookGame(mount);
    else if(activeGame==="find")renderFindHearts(mount);
    else if(activeGame==="memory")renderMemory(mount);
    else if(activeGame==="paint")renderPaint(mount);
    else renderFireflies(mount);
  }
  function handleMountClick(event){
    const target=event.target.closest("button");if(!target)return;
    const mount=document.getElementById("games-mount");
    if(target.dataset.action==="close-float"){closeFloat(mount);return}
    if(target.dataset.clearRanking){localStorage.removeItem("ranking_"+target.dataset.clearRanking);renderActiveGame();return}
    if(target.dataset.deletePaint!==undefined){let col=JSON.parse(localStorage.getItem("coleccion")||"[]");col.splice(+target.dataset.deletePaint,1);localStorage.setItem("coleccion",JSON.stringify(col));showCollection();return}
    const action=target.dataset.action;
    if(action==="reset"||action==="paint-clear"){renderActiveGame();return}
    if(action==="memory-reset"){buildMemoryDeck();renderActiveGame();return}
    if(action==="paint-delete-all"){localStorage.removeItem("coleccion");showCollection();return}
    if(action==="paint-save"){const c=document.getElementById("paint-canvas");let col=JSON.parse(localStorage.getItem("coleccion")||"[]");col.push(c.toDataURL());localStorage.setItem("coleccion",JSON.stringify(col));showCollection();document.getElementById("paint-feedback").textContent="Guardado en tu colección.";return}
    if(target.hasAttribute("data-memory-index")&&!memoryLock){
      const idx=Number(target.dataset.memoryIndex);
      if(flippedIndices.includes(idx)||matchedIndices.has(idx))return;
      flippedIndices.push(idx);renderActiveGame();
      if(flippedIndices.length===2){memoryMoves++;const[first,second]=flippedIndices;
        if(memoryDeck[first].symbol===memoryDeck[second].symbol){matchedIndices.add(first);matchedIndices.add(second);flippedIndices=[];renderActiveGame()}
        else{memoryLock=true;scheduleGameTimeout(()=>{flippedIndices=[];memoryLock=false;if(activeGame==="memory")renderActiveGame()},650)}
      }
    }
  }
  function init(){
    if(initialized)return;
    const switcher=document.querySelector(".games-switcher"),mount=document.getElementById("games-mount");
    if(!switcher||!mount)return;
    buildMemoryDeck();
    switcher.addEventListener("click",e=>{const tab=e.target.closest(".game-tab[data-game]");if(!tab)return;activeGame=tab.dataset.game;renderActiveGame()});
    mount.addEventListener("click",handleMountClick);
    renderActiveGame();initialized=true;
  }
  window.MiniGames={init};
  document.addEventListener("DOMContentLoaded",init);
})();