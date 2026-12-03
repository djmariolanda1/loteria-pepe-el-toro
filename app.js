(function(){
"use strict";
let state=loadState();const channel=new BroadcastChannel(CHANNEL_KEY),$=id=>document.getElementById(id);
function save(){localStorage.setItem(STATE_KEY,JSON.stringify(state));channel.postMessage({type:"state",state});render()}
function render(){let n=state.winners.length;$("round").textContent=n===3?"3 de 3":(n+1)+" de 3";$("available").textContent=54-n;$("phase").textContent=n===3?"FINALIZADO":state.running?"SORTEANDO":"LISTO";$("start").disabled=state.running||n===3;$("stop").disabled=!state.running;$("celebrate").disabled=n!==3||state.running;$("speed").value=state.speed;$("speed-label").textContent=["","Muy lenta","Lenta","Media","Rápida","Muy rápida"][state.speed];$("rounds").innerHTML=[0,1,2].map(i=>{let c=CARDS[state.winners[i]-1];return '<div class="round-item '+(i===n&&state.running?"active":"")+'"><b>'+String(i+1).padStart(2,"0")+'</b><div><strong>'+(c?c.num+" · "+c.name:i===n&&state.running?"Ruleta en movimiento":"¿Quién será el ganador?")+'</strong><small>'+(c?"Carta ganadora":"Pendiente")+'</small></div></div>'}).join("");$("status").textContent=n===3?"Tres ganadores confirmados.":state.running?"Ruleta en movimiento; presiona Detener y revelar.":n?"Inicia el siguiente sorteo.":"Esperando el primer sorteo."}
$("start").onclick=()=>{if(state.running||state.winners.length===3)return;state.running=true;state.celebrate=false;save()};
$("stop").onclick=()=>{if(!state.running)return;let pool=CARDS.filter(c=>!state.winners.includes(c.id));let v=new Uint32Array(1),limit=Math.floor(4294967296/pool.length)*pool.length,x;do{crypto.getRandomValues(v);x=v[0]}while(x>=limit);state.winners.push(pool[x%pool.length].id);state.running=false;save()};
$("restart").onclick=()=>{if((state.running||state.winners.length)&&!confirm("¿Borrar ganadores y reiniciar partida?"))return;state=defaultState();save()};
$("celebrate").onclick=()=>{if(state.winners.length!==3)return;state.celebrate=true;save();setTimeout(()=>{state.celebrate=false;save()},2000)};
$("speed").oninput=e=>{state.speed=Number(e.target.value);save()};
$("open-screen").onclick=()=>{let popup=window.open(new URL("./pantalla.html",location.href).href,"pepe-el-toro-led");if(!popup)alert("Permite ventanas emergentes para abrir la salida LED.")};
channel.onmessage=e=>{if(e.data&&e.data.type==="request")channel.postMessage({type:"state",state})};
window.addEventListener("storage",e=>{if(e.key===STATE_KEY){state=loadState();render()}});
save();
})();