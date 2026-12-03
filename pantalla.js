(function(){
"use strict";

let state = loadState(),
    channel = new BroadcastChannel(CHANNEL_KEY),
    ticker = null,
    celebrated = false;

const $ = id => document.getElementById(id),
      stage = $("stage"),
      video = $("video"),
      warning = $("warning");

if (location.search.includes("preview")) {
  document.body.classList.add("is-preview");
}

video.onerror = () => {
  stage.classList.add("no-video");
  warning.hidden = false;
  warning.textContent = "Pendiente: video LOOP GANADORES.mp4";
};

video.onloadeddata = () => {
  stage.classList.remove("no-video");
  warning.hidden = true;
};

function question(){
  let q = document.createElement("div");
  q.className = "question framed-placeholder";
  q.textContent = "¿Quién será el ganador?";
  return q;
}

function fallback(c){
  let d = document.createElement("div");
  d.className = "fallback-card";
  let a = document.createElement("b"),
      b = document.createElement("span"),
      t = document.createElement("strong");
  a.textContent = c.num;
  b.textContent = "✦";
  t.textContent = c.name;
  d.append(a,b,t);
  return d;
}

function card(n){
  let c = CARDS[n-1],
      wrap = document.createElement("div"),
      img = document.createElement("img");

  wrap.className = "card-shell framed-placeholder";
  img.src = c.src;
  img.alt = c.name;
  img.className = "card-img";

  img.onerror = () => wrap.replaceChildren(fallback(c));
  wrap.append(img);
  return wrap;
}

function ensureSpinCard(slot){
  if (!slot.querySelector(".card-shell")) {
    slot.replaceChildren(card(1));
  }
}

function updateSpinCard(slot, n){
  let c = CARDS[n-1];
  let wrap = slot.querySelector(".card-shell");
  let img = wrap ? wrap.querySelector("img") : null;

  if (!wrap || !img) {
    slot.replaceChildren(card(n));
    return;
  }

  wrap.classList.remove("spin-pop");
  void wrap.offsetWidth;
  img.src = c.src;
  img.alt = c.name;
  wrap.classList.add("spin-pop");
}

function draw(){
  let n = state.winners.length;

  for(let i=0;i<3;i++){
    let slot = $("slot"+i),
        winner = state.winners[i];

    if (winner) {
      if (slot.dataset.value !== String(winner)) {
        slot.replaceChildren(card(winner));
        slot.dataset.value = String(winner);
        slot.firstChild.classList.add("winner");
      }
    } else if (i === n && state.running) {
      if (slot.dataset.value !== "spin") {
        slot.dataset.value = "spin";
        ensureSpinCard(slot);
      }
    } else if (slot.dataset.value !== "question") {
      slot.dataset.value = "question";
      slot.replaceChildren(question());
    }
  }

  if (state.running && !ticker) {
    const intervals = [0, 180, 120, 80, 55, 35];
    ticker = setInterval(() => {
      let slot = $("slot" + state.winners.length);
      if (!slot) return;
      updateSpinCard(slot, 1 + Math.floor(Math.random() * 54));
    }, intervals[state.speed]);
  }

  if (!state.running && ticker) {
    clearInterval(ticker);
    ticker = null;
  }

  if (state.celebrate && !celebrated) {
    celebrated = true;
    let layer = $("sparkles");
    layer.replaceChildren();

    for(let i=0;i<25;i++){
      let s = document.createElement("span");
      s.className = "spark";
      s.textContent = "✦";
      s.style.left = (5 + (i * 37 % 90)) + "%";
      s.style.top = (10 + (i * 19 % 80)) + "%";
      layer.append(s);
    }

    setTimeout(() => layer.replaceChildren(), 2200);
  }

  if (!state.celebrate) celebrated = false;
}

channel.onmessage = e => {
  if (e.data?.type === "state") {
    state = e.data.state;
    draw();
  }
};

window.addEventListener("storage", e => {
  if (e.key === STATE_KEY) {
    state = loadState();
    draw();
  }
});

$("fullscreen").onclick = () => {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    stage.requestFullscreen().catch(() => {});
  }
};

draw();
channel.postMessage({type:"request"});
})();
