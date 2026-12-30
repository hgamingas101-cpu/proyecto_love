(() => {
  "use strict";

  // Edita, agrega o borra mensajes libremente aquí (sin tocar la lógica).
  const MESSAGES_BANK = [
    {
      category: "Tierno",
      text: "Si hoy el día viene pesado, guardemos un pedacito de calma para después."
    },
    {
      category: "Humor",
      text: "Reporte técnico: nivel de ternura por encima de lo recomendado para un lunes."
    },
    {
      category: "Cumplido",
      text: "Me gusta la forma en que haces que lo simple se sienta distinto."
    },
    {
      category: "Absurdo",
      text: "Si este rincón web fuera un gato, ya estaría durmiendo encima del teclado."
    },
    {
      category: "Guiño",
      text: " no te descuides, que aquí se atrapan corazones sin cooldown."
    },
    {
      category: "Tierno",
      text: "No hace falta un gran evento para que me alegre pensarte."
    },
    {
      category: "Cumplido",
      text: "Tu risa tiene mejor latencia que cualquier servidor."
    },
    {
      category: "Tierno",
      text: "Ojalá este mensaje te recuerde que mereces un día bonito."
    },
    {
      category: "Cumplido",
      text: "Tienes una manera muy tuya de hacer que todo se sienta más cálido."
    },
    {
      category: "Guiño",
      text: "Este mensaje esta siendo revisado por el fbi por favor dejar besos."
    },
    {
      category: "Absurdo",
      text: "Un pingüino con corbata acaba de aprobar que hoy te consientan."
    },
    {
      category: "Tierno",
      text: "Incluso en un día común, pensar en ti lo vuelve especial."
    },
    {
      category: "Cumplido",
      text: "Tu forma de escuchar hace que las personas se sientan en casa."
    },
    {
      category: "Humor",
      text: "Notificación: tu cuota diaria de cariño acaba pronto renueva please."
    },
    {
      category: "Guiño",
      text: "Si sonreíste un poquito, esta ventana ya cumplió su misión."
    },
    {
      category: "Tierno",
      text: "No tienes que hacer nada extraordinario para ser alguien extraordinaria."
    },
    {
      category: "Absurdo",
      text: "Un comité de gatitos confirmó que eres bastante genial."
    },
    {
      category: "Cumplido",
      text: "Admiro la luz que pones en las cosas que te apasionan."
    },
    {
      category: "Tierno",
      text: "Que hoy encuentres un momento tranquilo solo para ti."
    },
    {
      category: "orgullo",
      text: "Eres una mujer valiente que sabe que puede lograr cualquier cosa."
    }
  ];

  let lastIndex = -1;

  function pickRandomIndex() {
    if (MESSAGES_BANK.length <= 1) return 0;
    let nextIndex = Math.floor(Math.random() * MESSAGES_BANK.length);
    if (nextIndex === lastIndex) {
      nextIndex = (nextIndex + 1) % MESSAGES_BANK.length;
    }
    return nextIndex;
  }

  function initMessages() {
    const categoryEl = document.getElementById("message-category");
    const counterEl = document.getElementById("message-counter");
    const outputEl = document.getElementById("message-output");
    const messageWindow = document.querySelector(".messages-card");
    const nextBtn = document.getElementById("next-message-btn");
    const copyBtn = document.getElementById("copy-message-btn");
    const statusEl = document.getElementById("message-copy-status");

    if (!outputEl || !nextBtn || MESSAGES_BANK.length === 0) return;

    function showMessage(index, animate = true) {
      const item = MESSAGES_BANK[index];
      lastIndex = index;

      if (categoryEl) categoryEl.textContent = item.category;
      if (counterEl) counterEl.textContent = `${index + 1} / ${MESSAGES_BANK.length}`;
      outputEl.textContent = item.text;

      if (animate) {
        outputEl.classList.remove("is-entering");
        void outputEl.offsetWidth;
        outputEl.classList.add("is-entering");
        messageWindow?.classList.remove("is-entering");
        void messageWindow?.offsetWidth;
        messageWindow?.classList.add("is-entering");
      }
      if (statusEl) statusEl.textContent = "";
    }

    // Mostrar uno inicial sin repetir lógica
    showMessage(pickRandomIndex(), false);

    nextBtn.addEventListener("click", () => {
      showMessage(pickRandomIndex(), true);
    });

    copyBtn?.addEventListener("click", async () => {
      const text = outputEl.textContent?.trim() || "";
      if (!text) return;

      try {
        await navigator.clipboard.writeText(text);
        if (statusEl) statusEl.textContent = "Mensaje copiado.";
      } catch {
        if (statusEl) statusEl.textContent = "No se pudo copiar automáticamente en este navegador.";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initMessages);
})();
