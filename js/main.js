(() => {
  "use strict";

  const WELCOME_CONFIG = {
    eyebrow: "Una pequeña eternidad",
    title: "Esto es un poquito de mí para ti",
    message: "Entre dibujos, juegos y algunas tonterías, preparé algo especial."
  };

  const SECTIONS = [
    { id: "gallery", label: "Galería" },
    { id: "games", label: "Minijuegos" },
    { id: "music", label: "Música" },
    { id: "messages", label: "Mensajes" },
    { id: "letter", label: "Carta final" }
  ];

  let currentSectionIndex = 0;
  let particleRaf = null;
  let particleResizeHandler = null;

  function stopWelcomeParticles() {
    if (particleRaf !== null) { cancelAnimationFrame(particleRaf); particleRaf = null; }
    if (particleResizeHandler) { window.removeEventListener("resize", particleResizeHandler); particleResizeHandler = null; }
  }

  function startWelcomeParticles() {
    stopWelcomeParticles();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("welcome-particles");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const count = window.innerWidth < 600 ? 24 : 38;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width, y: Math.random() * height,
      r: 3 + Math.random() * 5, vy: 0.45 + Math.random() * 0.85,
      drift: (Math.random() - 0.5) * 0.6, phase: Math.random() * Math.PI * 2,
      kind: i % 4 === 0 ? "heart" : "snow", alpha: 0.35 + Math.random() * 0.45
    }));
    function drawHeart(x, y, size, alpha) {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = `rgba(217,138,156,${alpha})`;
      ctx.beginPath(); ctx.moveTo(0, size * 0.35);
      ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.9, -size * 1.1, 0, -size * 0.4);
      ctx.bezierCurveTo(size * 0.9, -size * 1.1, size, -size * 0.35, 0, size * 0.35);
      ctx.fill(); ctx.restore();
    }
    particleResizeHandler = () => { width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; };
    window.addEventListener("resize", particleResizeHandler, { passive: true });
    function tick() {
      if (document.hidden || document.getElementById("welcome-screen")?.hidden) {
        particleRaf = requestAnimationFrame(tick); return;
      }
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.phase += 0.015; p.y += p.vy; p.x += p.drift + Math.sin(p.phase) * 0.25;
        if (p.y > height + 18) { p.y = -16; p.x = Math.random() * width; }
        if (p.x < -20) p.x = width + 16;
        if (p.x > width + 20) p.x = -16;
        if (p.kind === "heart") drawHeart(p.x, p.y, p.r * 1.15, p.alpha);
        else {
          ctx.fillStyle = `rgba(255,255,255,${Math.min(0.92, p.alpha + 0.25)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
        }
      }
      particleRaf = requestAnimationFrame(tick);
    }
    particleRaf = requestAnimationFrame(tick);
  }

  function transitionElement(hideEl, showEl) {
    if (!hideEl || !showEl) return;
    hideEl.classList.remove("is-active", "is-entering");
    hideEl.hidden = true;
    showEl.hidden = false;
    showEl.classList.remove("is-entering");
    void showEl.offsetWidth;
    showEl.classList.add("is-active", "is-entering");
  }

  function setActiveSection(index) {
    const clampedIndex = Math.max(0, Math.min(index, SECTIONS.length - 1));
    const targetSection = SECTIONS[clampedIndex];
    const previousPanel = document.querySelector(".section-panel.is-active");
    const nextPanel = document.getElementById(`section-${targetSection.id}`);
    if (previousPanel && previousPanel !== nextPanel) transitionElement(previousPanel, nextPanel);
    else if (nextPanel) { nextPanel.hidden = false; nextPanel.classList.add("is-active"); }
    currentSectionIndex = clampedIndex;
    document.querySelectorAll(".mini-rect[data-section]").forEach((btn) => {
      const isCurrent = btn.dataset.section === targetSection.id;
      btn.classList.toggle("is-active", isCurrent);
      if (isCurrent) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    const prevBtn = document.getElementById("prev-section-btn");
    const nextBtn = document.getElementById("next-section-btn");
    if (prevBtn) prevBtn.disabled = clampedIndex === 0;
    if (nextBtn) nextBtn.textContent = clampedIndex === SECTIONS.length - 1 ? "Volver a inicio" : "Siguiente";
  }

  function initNavigation() {
    const welcomeScreen = document.getElementById("welcome-screen");
    const experienceShell = document.getElementById("experience-shell");
    const eyebrowEl = document.querySelector(".eyebrow");
    const titleEl = document.getElementById("welcome-title");
    const messageEl = document.getElementById("welcome-message");
    const startBtn = document.getElementById("start-btn");
    const backBtn = document.getElementById("back-welcome-btn");
    const miniNav = document.querySelector(".mini-nav");
    const prevBtn = document.getElementById("prev-section-btn");
    const nextBtn = document.getElementById("next-section-btn");

    if (eyebrowEl) eyebrowEl.textContent = WELCOME_CONFIG.eyebrow;
    if (titleEl) titleEl.textContent = WELCOME_CONFIG.title;
    if (messageEl) messageEl.textContent = WELCOME_CONFIG.message;

    startBtn?.addEventListener("click", () => {
      transitionElement(welcomeScreen, experienceShell);
      setActiveSection(currentSectionIndex);
    });
    backBtn?.addEventListener("click", () => {
      transitionElement(experienceShell, welcomeScreen);
      startWelcomeParticles();
    });
    miniNav?.addEventListener("click", (event) => {
      const btn = event.target.closest(".mini-rect[data-section]");
      if (!btn) return;
      const idx = SECTIONS.findIndex((s) => s.id === btn.dataset.section);
      if (idx !== -1) setActiveSection(idx);
    });
    prevBtn?.addEventListener("click", () => setActiveSection(currentSectionIndex - 1));
    nextBtn?.addEventListener("click", () => {
      if (currentSectionIndex === SECTIONS.length - 1) {
        setActiveSection(0);
        transitionElement(experienceShell, welcomeScreen);
        startWelcomeParticles();
      } else setActiveSection(currentSectionIndex + 1);
    });
    startWelcomeParticles();
  }

  function initLetter() {
    const envelope = document.getElementById("envelope-wrap");
    const sealBtn = document.getElementById("wax-seal-btn");
    const paper = document.getElementById("letter-paper");
    const closeBtn = document.getElementById("close-letter-btn");
    if (!envelope || !sealBtn || !paper) return;
    sealBtn.addEventListener("click", () => {
      envelope.classList.add("is-open");
      sealBtn.setAttribute("aria-expanded", "true");
      paper.hidden = false;
      paper.classList.remove("is-entering");
      void paper.offsetWidth;
      paper.classList.add("is-entering");
    });
    closeBtn?.addEventListener("click", () => {
      envelope.classList.remove("is-open");
      sealBtn.setAttribute("aria-expanded", "false");
      paper.hidden = true;
      paper.classList.remove("is-entering");
    });
  }

  function initGalleryCards() {
  const section = document.getElementById("section-gallery");
  const grid = document.getElementById("gallery-grid");
  if (!section || !grid) return;

  let hello = section.querySelector(".hello-float");
  if (hello) hello.hidden = false;
  if (grid.dataset.ready) return;
  grid.dataset.ready = "1";

  hello = document.createElement("div");
  hello.className = "hello-float";
  hello.innerHTML = `
    <div class="hello-inner">
      <div class="hello-emoji">⭐</div>
      <p>¡Hola, holaaa!</p>
      <button type="button" class="btn-ghost" id="hello-close">Explorar</button>
    </div>`;
  section.appendChild(hello);
  hello.querySelector("#hello-close").addEventListener("click", () => { hello.hidden = true; });

  const star = document.createElement("button");
  star.type = "button";
  star.className = "star-btn";
  star.setAttribute("aria-expanded", "false");
  star.setAttribute("aria-label", "Abrir estrella y explorar");
  star.innerHTML = `
    <svg viewBox="0 0 200 195" role="img" aria-hidden="true">
      <polygon points="100,5 124,68 190,70 138,112 156,178 100,140 44,178 62,112 10,70 76,68"
        fill="#fbbf24" stroke="#f59e0b" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="100,5 124,68 100,140 76,68" fill="#fde68a" opacity=".75"/>
      <circle cx="84" cy="92" r="5" fill="#78350f"/>
      <circle cx="116" cy="92" r="5" fill="#78350f"/>
      <path d="M88 108 Q100 118 112 108" fill="none" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      <circle cx="70" cy="104" r="7" fill="#f9a8c9" opacity=".8"/>
      <circle cx="130" cy="104" r="7" fill="#f9a8c9" opacity=".8"/>
      <text x="100" y="52" text-anchor="middle" fill="#92400e" font-family="Georgia,serif" font-weight="bold" font-size="14">Dale clic</text>
      <text x="100" y="152" text-anchor="middle" fill="#92400e" font-family="Georgia,serif" font-weight="bold" font-size="13">y explora ✨</text>
    </svg>`;
  grid.before(star);
  grid.classList.add("is-hidden");

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "btn-ghost origami-close";
  closeBtn.textContent = "Cerrar estrella";
  closeBtn.hidden = true;
  grid.after(closeBtn);

  star.addEventListener("click", () => {
    for (let i = 0; i < 18; i++) {
      const s = document.createElement("span");
      s.className = "sparkle";
      s.textContent = ["✨", "⭐", "💖"][i % 3];
      s.style.left = 20 + Math.random() * 60 + "%";
      s.style.top = 15 + Math.random() * 50 + "%";
      section.appendChild(s);
      setTimeout(() => s.remove(), 950);
    }
    star.classList.add("is-opening");
    setTimeout(() => {
      star.hidden = true;
      star.classList.remove("is-opening");
      star.setAttribute("aria-expanded", "true");
      grid.classList.remove("is-hidden");
      closeBtn.hidden = false;
    }, 450);
  });

  closeBtn.addEventListener("click", () => {
    star.hidden = false;
    star.setAttribute("aria-expanded", "false");
    grid.classList.add("is-hidden");
    closeBtn.hidden = true;
  });

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest(".card-trigger");
    if (!trigger) return;
    const card = trigger.closest(".gallery-card");
    const secret = card?.querySelector(".card-secret");
    if (!card || !secret) return;
    const isOpen = card.classList.toggle("is-open");
    trigger.setAttribute("aria-expanded", String(isOpen));
    secret.hidden = !isOpen;
  });
}

  // ESTO era lo que faltaba: llamar las funciones
  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initLetter();
    initGalleryCards();
  });
})();