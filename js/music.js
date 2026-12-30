(() => {
  "use strict";

  const PLAYLIST = [
    {
      title: "You",
      artist: "NCT DREAM",
      src: "assets/music/you.mp3",
      theme: "lavender",
      dedication: "Tu favorita."
    },
    {
      title: "Broken Melodies",
      artist: "NCT DREAM",
      src: "assets/music/broken-melodies.mp3",
      theme: "pink",
      dedication: "Hay melodías que se quedan contigo."
    },
    {
      title: "Poison",
      artist: "NCT DREAM",
      src: "assets/music/poison.mp3",
      theme: "violet",
      dedication: "Un poquito de intensidad para la colección."
    },
    {
      title: "Hold On, We're Going Home",
      artist: "Drake ft. Majid Jordan",
      src: "assets/music/hold-on.mp3",
      theme: "blue",
      dedication: "Que siempre encontremos nuestro camino."
    },
    {
      title: "Bar Bar Bar",
      artist: "Crayon Pop",
      src: "assets/music/bar-bar-bar.mp3",
      theme: "colorful",
      dedication: "Porque también hay espacio para hacer tonterías."
    },
    {
      title: "Best Part",
      artist: "Daniel Caesar ft. H.E.R.",
      src: "assets/music/best-part.mp3",
      theme: "gold",
      dedication: "Hay canciones que nos gustan por cómo suenan, y otras porque nos recuerdan a alguien. Esta es mi pequeña forma de decirte lo especial que eres para mí. ♡"
    }
  ];

  const $ = (id) => document.getElementById(id);

  const audio = $("bg-audio");
  const card = $("music-card");
  const title = $("music-title");
  const artist = $("music-artist");
  const playBtn = $("music-toggle-btn");
  const playIcon = $("music-button-icon");
  const progress = $("music-progress");
  const currentTime = $("music-current");
  const duration = $("music-duration");
  const volume = $("music-volume");
  const notice = $("music-notice");
  const playlistContainer = $("music-playlist");
  const dedication = $("music-dedication");

  if (!audio || !card || !playlistContainer) {
    console.error("No se encontraron los elementos del reproductor.");
    return;
  }

  let currentIndex = 0;
  let isSeeking = false;
  let shuffle = false;
  let repeat = false;

  // Audio visualizer.
  let audioContext = null;
  let analyser = null;
  let sourceNode = null;
  let frequencyData = null;
  let animationFrame = null;
  let previousBass = 0;
  let lastBeat = 0;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${minutes}:${String(secs).padStart(2, "0")}`;
  }

  function showNotice(message) {
    notice.textContent = message;
    notice.hidden = false;
  }

  function hideNotice() {
    notice.textContent = "";
    notice.hidden = true;
  }

  function setPlayingState(playing) {
    card.classList.toggle("is-playing", playing);

    playIcon.textContent = playing ? "Ⅱ" : "▶";

    playBtn.setAttribute(
      "aria-label",
      playing ? "Pausar canción" : "Reproducir canción"
    );

    if (!playing) stopVisualizer();
  }

  function renderPlaylist() {
    playlistContainer.innerHTML = "";

    PLAYLIST.forEach((song, index) => {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "playlist-track";
      button.classList.toggle("active", index === currentIndex);

      button.innerHTML = `
        <span class="track-number">
          ${String(index + 1).padStart(2, "0")}
        </span>
        <span class="track-details">
          <strong></strong>
          <small></small>
        </span>
        <span class="track-play-icon">
          ${index === currentIndex && !audio.paused ? "♫" : "▶"}
        </span>
      `;

      button.querySelector("strong").textContent = song.title;
      button.querySelector("small").textContent = song.artist;

      button.addEventListener("click", () => {
        if (index === currentIndex) {
          togglePlayback();
        } else {
          loadTrack(index, true);
        }
      });

      playlistContainer.appendChild(button);
    });
  }

  function updatePlaylistState() {
    renderPlaylist();
  }

  function loadTrack(index, autoplay = false) {
    currentIndex = (index + PLAYLIST.length) % PLAYLIST.length;

    const song = PLAYLIST[currentIndex];

    audio.pause();
    audio.src = song.src;
    audio.load();

    title.textContent = song.title;
    artist.textContent = song.artist;
    dedication.textContent = song.dedication;

    card.dataset.theme = song.theme;
    card.className = "music-card";
    card.dataset.theme = song.theme;

    progress.value = 0;
    currentTime.textContent = "0:00";
    duration.textContent = "0:00";

    hideNotice();
    setPlayingState(false);
    updatePlaylistState();

    if (autoplay) {
      playAudio();
    }
  }

  async function playAudio() {
  try {
    hideNotice();

    // Desconectar temporalmente el visualizador.
    if (audioContext && audioContext.state === "suspended") {
      await audioContext.resume();
    }

    audio.muted = false;
    audio.volume = 1;

    await audio.play();

    console.log("Estado:", audio.paused);
    console.log("Volumen:", audio.volume);
    console.log("Silenciado:", audio.muted);
    console.log("Audio:", audio.currentSrc);
    console.log("Contexto:", audioContext?.state);

    setPlayingState(true);
    updatePlaylistState();

  } catch (error) {
    console.error("Error:", error);
    showNotice(error.message);
  }
}

  function togglePlayback() {
    if (audio.paused) {
      playAudio();
    } else {
      audio.pause();
      setPlayingState(false);
      updatePlaylistState();
    }
  }

  function nextTrack() {
    let nextIndex;

    if (shuffle && PLAYLIST.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * PLAYLIST.length);
      } while (nextIndex === currentIndex);
    } else {
      nextIndex = currentIndex + 1;
    }

    loadTrack(nextIndex, true);
  }

  function previousTrack() {
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }

    loadTrack(currentIndex - 1, true);
  }

  function initializeVisualizer() {
    if (analyser) return;

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      console.warn("Web Audio API no está disponible.");
      return;
    }

    audioContext = new AudioContextClass();

    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;

    sourceNode = audioContext.createMediaElementSource(audio);

    sourceNode.connect(analyser);
    analyser.connect(audioContext.destination);

    frequencyData = new Uint8Array(analyser.frequencyBinCount);
  }

  function averageFrequency(start, end) {
    let total = 0;

    for (let i = start; i < end; i++) {
      total += frequencyData[i];
    }

    return total / (end - start) / 255;
  }

  function animateMusic() {
  if (!analyser || audio.paused) return;

  analyser.getByteFrequencyData(frequencyData);

  const bass = averageFrequency(1, 9);
  const mids = averageFrequency(9, 30);
  const highs = averageFrequency(30, 75);
  const energy = averageFrequency(1, 100);

  card.style.setProperty("--music-energy", energy);
  card.style.setProperty("--music-bass", bass);
  card.style.setProperty("--music-mids", mids);
  card.style.setProperty("--music-highs", highs);

  // Las partículas responden a la intensidad.
  const particles = card.querySelectorAll(".music-particle");

  particles.forEach((particle, index) => {
    const frequency = frequencyData[index % frequencyData.length] / 255;

    particle.style.setProperty(
      "--particle-glow",
      frequency
    );

    particle.style.setProperty(
      "--particle-scale",
      0.7 + frequency * 1.8
    );
  });

  // Destello cuando hay un golpe grave.
  const now = performance.now();

  if (
    bass > 0.32 &&
    bass > previousBass * 1.18 &&
    now - lastBeat > 220
  ) {
    card.classList.add("music-beat");
    lastBeat = now;

    setTimeout(() => {
      card.classList.remove("music-beat");
    }, 160);
  }

  previousBass = bass;

  animationFrame = requestAnimationFrame(animateMusic);
}

function startVisualizer() {
  if (!analyser || audio.paused) return;

  if (animationFrame !== null) {
    cancelAnimationFrame(animationFrame);
  }

  animateMusic();
}

  function stopVisualizer() {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;

    card.style.setProperty("--music-energy", 0);
    card.style.setProperty("--music-bass", 0);
    card.style.setProperty("--music-mids", 0);
    card.style.setProperty("--music-highs", 0);

    card.classList.remove("music-beat");
  }

  // Player controls.
  playBtn.addEventListener("click", togglePlayback);

  $("music-next").addEventListener("click", nextTrack);
  $("music-prev").addEventListener("click", previousTrack);

  $("music-shuffle").addEventListener("click", (event) => {
    shuffle = !shuffle;
    event.currentTarget.classList.toggle("active", shuffle);
  });

  $("music-repeat").addEventListener("click", (event) => {
    repeat = !repeat;
    event.currentTarget.classList.toggle("active", repeat);
  });

  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);
  });

  audio.volume = Number(volume.value);

  progress.addEventListener("input", () => {
    isSeeking = true;

    if (Number.isFinite(audio.duration)) {
      const target = (Number(progress.value) / 100) * audio.duration;
      currentTime.textContent = formatTime(target);
    }
  });

  progress.addEventListener("change", () => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime =
        (Number(progress.value) / 100) * audio.duration;
    }

    isSeeking = false;
  });

  // Audio events.
  audio.addEventListener("loadedmetadata", () => {
    duration.textContent = formatTime(audio.duration);
  });

  audio.addEventListener("timeupdate", () => {
    currentTime.textContent = formatTime(audio.currentTime);

    if (!isSeeking && Number.isFinite(audio.duration)) {
      progress.value = (audio.currentTime / audio.duration) * 100;
    }
  });

  audio.addEventListener("play", () => {
    setPlayingState(true);
    updatePlaylistState();
  });

  audio.addEventListener("pause", () => {
    setPlayingState(false);
    updatePlaylistState();
  });

  audio.addEventListener("ended", () => {
    if (repeat) {
      audio.currentTime = 0;
      playAudio();
    } else if (shuffle || currentIndex < PLAYLIST.length - 1) {
      nextTrack();
    } else {
      setPlayingState(false);
      updatePlaylistState();
    }
  });

  audio.addEventListener("error", () => {
    if (!audio.currentSrc) return;

    console.error("Error de audio:", {
      code: audio.error?.code,
      source: audio.currentSrc
    });

    showNotice(
      `No se pudo cargar "${PLAYLIST[currentIndex].title}". Revisa su archivo MP3.`
    );

    setPlayingState(false);
  });

  function createMusicParticles() {
  const ambience = $("music-ambience");
  if (!ambience || ambience.dataset.created === "true") return;

  ambience.dataset.created = "true";
  ambience.innerHTML = "";

  for (let i = 0; i < 24; i++) {
    const particle = document.createElement("span");

    particle.className = "music-particle";

    particle.style.setProperty("--x", `${Math.random() * 100}%`);
    particle.style.setProperty("--delay", `${Math.random() * 8}s`);
    particle.style.setProperty("--duration", `${5 + Math.random() * 8}s`);
    particle.style.setProperty("--size", `${3 + Math.random() * 6}px`);

    ambience.appendChild(particle);
  }
}

createMusicParticles();

  // Initial state.
  loadTrack(0, false);

})();