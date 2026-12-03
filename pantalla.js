
(function () {
  "use strict";

  let state = loadState();
  const channel = new BroadcastChannel(CHANNEL_KEY);
  const animations = new Map();
 const LABELS = [
  { place: "1er lugar", prize: "cantarito" },
  { place: "2do lugar", prize: "sombrero de shots" },
  { place: "3er lugar", prize: "torito de shots" }
];
  const $ = id => document.getElementById(id);

  const stage = $("stage");
  const video = $("video");
  const warning = $("warning");

  if (location.search.includes("preview")) {
    document.body.classList.add("is-preview");
  }

  video.addEventListener("error", () => {
    stage.classList.add("no-video");
    warning.hidden = false;
    warning.textContent =
      "No se pudo cargar LOOP GANADORES.mp4";
  });

  video.addEventListener("loadeddata", () => {
    stage.classList.remove("no-video");
    warning.hidden = true;
  });

  // Precarga progresiva de las 54 cartas
  const cache = new Map();

  function warmCard(id) {
    if (cache.has(id)) return;

    const image = new Image();
    image.src = CARDS[id - 1].src;
    cache.set(id, image);
  }

  let preloadIndex = 1;

  function warmNext() {
    if (preloadIndex > CARDS.length) return;
    warmCard(preloadIndex++);
    setTimeout(warmNext, 120);
  }

  warmNext();

  function candidate() {
    const remaining = CARDS.filter(
      c => !state.winners.includes(c.id)
    );

    if (!remaining.length) return 1;

    const id = remaining[
      Math.floor(Math.random() * remaining.length)
    ].id;

    warmCard(id);
    return id;
  }

  function imageFor(id) {
    const img = document.createElement("img");

    img.src = CARDS[id - 1].src;
    img.alt = CARDS[id - 1].name;
    img.className = "card-img";

    img.onerror = () => {
      img.style.display = "none";

      const note = document.createElement("span");
      note.className = "missing-card";
      note.textContent = CARDS[id - 1].name;

      img.parentNode?.append(note);
    };

    return img;
  }

  function itemFor(id) {
    const item = document.createElement("div");
    item.className = "roulette-item";
    item.append(imageFor(id));
    return item;
  }

 function stack(frame, index) {
  const wrapper = document.createElement("div");
  wrapper.className = "slot-stack";

  const label = document.createElement("div");
  label.className = "place-label";

  const place = document.createElement("div");
  place.className = "place-title";
  place.textContent = LABELS[index].place;

  const prize = document.createElement("div");
  prize.className = "place-prize";
  prize.textContent = LABELS[index].prize;

  label.append(place, prize);
  wrapper.append(frame, label);
  return wrapper;
}

  function placeholder(index) {
    const frame = document.createElement("div");
    frame.className = "prize-square question";

    const text = document.createElement("span");
    text.textContent = "¿Quién será el ganador?";

    frame.append(text);
    return stack(frame, index);
  }

  function winnerCard(id, index) {
    const frame = document.createElement("div");
    frame.className = "prize-square winner-frame";

    frame.append(imageFor(id));
    return stack(frame, index);
  }

  
function cycleDuration() {
  return [0, 560, 440, 320, 240, 190][
    Math.max(1, Math.min(5, state.speed))
  ];
}


  function stopReel(slot) {
    const reel = animations.get(slot.id);
    if (!reel) return;

    reel.active = false;

    if (reel.animation) {
      reel.animation.cancel();
    }

    animations.delete(slot.id);
  }

  function startReel(slot, index) {
    if (animations.has(slot.id)) return;

    const frame = document.createElement("div");
    frame.className = "prize-square roulette-frame";

    const viewport = document.createElement("div");
    viewport.className = "roulette-viewport";

    const track = document.createElement("div");
    track.className = "roulette-track";

    track.append(
      itemFor(candidate()),
      itemFor(candidate())
    );

    viewport.append(track);
    frame.append(viewport);

    slot.replaceChildren(stack(frame, index));
    slot.dataset.mode = "spinning";

    const reel = {
      active: true,
      animation: null
    };

    animations.set(slot.id, reel);

    function nextFrame() {
      if (!reel.active || !track.isConnected) return;

      const animation = track.animate(
        [
          { transform: "translateY(0)" },
          { transform: "translateY(-50%)" }
        ],
        {
          duration: cycleDuration(),
          easing: "linear",
          fill: "forwards"
        }
      );

      reel.animation = animation;

      animation.finished.then(() => {
        if (!reel.active) return;

        animation.cancel();


track.firstElementChild.remove();
track.append(itemFor(candidate()));

nextFrame();

      }).catch(() => {
        // Cancelación normal al detener.
      });
    }

    requestAnimationFrame(nextFrame);
  }

  function draw() {
    for (let index = 0; index < 3; index++) {
      const slot = $("slot" + index);
      const winnerId = state.winners[index];

      if (winnerId) {
        stopReel(slot);

        const key = "winner-" + winnerId;

        if (slot.dataset.mode !== key) {
          slot.replaceChildren(
            winnerCard(winnerId, index)
          );

          slot.dataset.mode = key;
        }

      } else if (
        state.running &&
        index === state.winners.length
      ) {
        startReel(slot, index);

      } else {
        stopReel(slot);

        if (slot.dataset.mode !== "question") {
          slot.replaceChildren(placeholder(index));
          slot.dataset.mode = "question";
        }
      }
    }
  }

  let lastCelebration = false;

  function render() {
    draw();

    if (state.celebrate && !lastCelebration) {
      const layer = $("sparkles");
      layer.replaceChildren();

      for (let i = 0; i < 25; i++) {
        const star = document.createElement("span");

        star.className = "spark";
        star.textContent = "✦";

        star.style.left =
          (5 + (i * 37 % 90)) + "%";

        star.style.top =
          (10 + (i * 19 % 80)) + "%";

        layer.append(star);
      }

      setTimeout(() => {
        layer.replaceChildren();
      }, 2200);
    }

    lastCelebration = !!state.celebrate;
  }

  channel.onmessage = e => {
    if (e.data?.type === "state") {
      state = e.data.state;
      render();
    }
  };

  window.addEventListener("storage", e => {
    if (e.key === STATE_KEY) {
      state = loadState();
      render();
    }
  });

  $("fullscreen").onclick = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      stage.requestFullscreen().catch(() => {});
    }
  };

  render();

  channel.postMessage({
    type: "request"
  });
})();
