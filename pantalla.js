(function () {
  "use strict";

  let state = loadState();
  const channel = new BroadcastChannel(CHANNEL_KEY);
  const spinning = new Map();
  let celebrated = false;

  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const video = $("video");
  const warning = $("warning");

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

  function preloadCards() {
    CARDS.forEach((c) => {
      const img = new Image();
      img.src = c.src;
    });
  }

  function randomCardId() {
    return 1 + Math.floor(Math.random() * 54);
  }

  function speedMs(level) {
    return [0, 170, 120, 85, 60, 42][level];
  }

  function question() {
    const q = document.createElement("div");
    q.className = "question framed-placeholder";
    q.innerHTML = `<span>¿Quién será el ganador?</span>`;
    return q;
  }

  function fallback(c) {
    const d = document.createElement("div");
    d.className = "fallback-card";

    const a = document.createElement("b");
    const b = document.createElement("span");
    const t = document.createElement("strong");

    a.textContent = c.num;
    b.textContent = "✦";
    t.textContent = c.name;

    d.append(a, b, t);
    return d;
  }

  function createCardImage(cardId) {
    const c = CARDS[cardId - 1];
    const img = document.createElement("img");
    img.src = c.src;
    img.alt = c.name;
    img.className = "card-img";
    return img;
  }

  function createStaticWinner(cardId) {
    const c = CARDS[cardId - 1];
    const wrap = document.createElement("div");
    wrap.className = "card-shell framed-placeholder winner-frame";

    const img = createCardImage(cardId);
    img.onerror = () => wrap.replaceChildren(fallback(c));

    wrap.appendChild(img);
    return wrap;
  }

  function createReelItem(cardId) {
    const c = CARDS[cardId - 1];
    const item = document.createElement("div");
    item.className = "roulette-item";

    const img = createCardImage(cardId);
    img.onerror = () => item.replaceChildren(fallback(c));

    item.appendChild(img);
    return item;
  }

  function createReel() {
    const frame = document.createElement("div");
    frame.className = "roulette-frame framed-placeholder";

    const viewport = document.createElement("div");
    viewport.className = "roulette-viewport";

    const track = document.createElement("div");
    track.className = "roulette-track";

    // 3 cartas visibles en secuencia; se ve la del centro
    track.appendChild(createReelItem(randomCardId()));
    track.appendChild(createReelItem(randomCardId()));
    track.appendChild(createReelItem(randomCardId()));

    viewport.appendChild(track);
    frame.appendChild(viewport);

    return {
      frame,
      track,
      busy: false
    };
  }

  function advanceReel(reel) {
    if (reel.busy) return;
    reel.busy = true;

    const track = reel.track;
    const newItem = createReelItem(randomCardId());
    track.appendChild(newItem);

    track.style.transition = "transform 120ms linear";
    track.style.transform = "translateY(-200%)";

    const done = () => {
      track.removeEventListener("transitionend", done);

      if (track.firstElementChild) {
        track.removeChild(track.firstElementChild);
      }

      track.style.transition = "none";
      track.style.transform = "translateY(-100%)";

      // fuerza reflow para que el siguiente movimiento sí anime
      void track.offsetHeight;

      reel.busy = false;
    };

    track.addEventListener("transitionend", done, { once: true });
  }

  function startSpin(slot) {
    const key = slot.id;
    let spin = spinning.get(key);

    if (!spin) {
      const reel = createReel();
      slot.replaceChildren(reel.frame);
      slot.dataset.mode = "spin";
      spin = {
        reel,
        timer: null,
        speed: state.speed
      };
      spinning.set(key, spin);

      // arranque inmediato para que no se sienta “tieso”
      advanceReel(reel);
    }

    if (!spin.timer || spin.speed !== state.speed) {
      if (spin.timer) clearInterval(spin.timer);
      spin.speed = state.speed;
      spin.timer = setInterval(() => advanceReel(spin.reel), speedMs(state.speed));
    }
  }

  function stopSpin(slot) {
    const key = slot.id;
    const spin = spinning.get(key);
    if (!spin) return;

    if (spin.timer) clearInterval(spin.timer);
    spinning.delete(key);
  }

  function draw() {
    const n = state.winners.length;

    for (let i = 0; i < 3; i++) {
      const slot = $("slot" + i);
      const winner = state.winners[i];

      if (winner) {
        stopSpin(slot);
        const mode = "winner-" + winner;
        if (slot.dataset.mode !== mode) {
          slot.replaceChildren(createStaticWinner(winner));
          slot.dataset.mode = mode;
          slot.firstChild.classList.add("winner");
        }
      } else if (i === n && state.running) {
        startSpin(slot);
      } else {
        stopSpin(slot);
        if (slot.dataset.mode !== "question") {
          slot.replaceChildren(question());
          slot.dataset.mode = "question";
        }
      }
    }

    if (state.celebrate && !celebrated) {
      celebrated = true;
      const layer = $("sparkles");
      layer.replaceChildren();

      for (let i = 0; i < 25; i++) {
        const s = document.createElement("span");
        s.className = "spark";
        s.textContent = "✦";
        s.style.left = (5 + ((i * 37) % 90)) + "%";
        s.style.top = (10 + ((i * 19) % 80)) + "%";
        layer.appendChild(s);
      }

      setTimeout(() => layer.replaceChildren(), 2200);
    }

    if (!state.celebrate) celebrated = false;
  }

  channel.onmessage = (e) => {
    if (e.data?.type === "state") {
      state = e.data.state;
      draw();
    }
  };

  window.addEventListener("storage", (e) => {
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

  preloadCards();
  draw();
  channel.postMessage({ type: "request" });
})();
