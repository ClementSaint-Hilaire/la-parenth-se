/* ==========================================================================
   La Parenthèse — Page service « Drainage lymphatique » (drainage-lymphatique.html)
   Complète main.js (frises pleine largeur, menu, FAQ, CTA, parallaxe,
   smooth scroll) et soin.js (hero, en-têtes, texte révélé au scroll, filet).
   ========================================================================== */
(function () {
  /* ---------- Cadres des cartes « À qui s’adresse » (motif adouci, comme L’institut) ---------- */
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134; // 27.134 − 15px de chevauchement
  const cards = document.querySelectorAll(".drainage-profil");

  function createMotif() {
    const img = document.createElement("img");
    img.src = "assets/a-propos/frieze-motif-soft.svg";
    img.width = 27.134;
    img.height = 27.135;
    img.alt = "";
    return img;
  }

  // Autant de motifs que la longueur du côté le permet (les cartes changent de taille)
  function fillFrames() {
    cards.forEach((card) => {
      card.querySelectorAll(".frieze").forEach((frieze) => {
        const vertical = frieze.matches(".frieze--left, .frieze--right");
        const length = vertical ? frieze.clientHeight : frieze.clientWidth;
        const count = Math.max(1, Math.floor((length - MOTIF_SIZE) / MOTIF_STEP) + 1);
        if (frieze.childElementCount === count) return;
        frieze.replaceChildren(...Array.from({ length: count }, createMotif));
      });
    });
  }

  if (cards.length) {
    fillFrames();
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(fillFrames);
      cards.forEach((card) => ro.observe(card));
    } else {
      window.addEventListener("resize", fillFrames);
    }
  }

  /* ---------- Apparitions ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    /* Cartes, apports et possibilités : les éléments arrivent l’un après l’autre */
    gsap.utils.toArray(".drainage-profils__list, .drainage-benefits__list, .drainage-options__grid").forEach((list) => {
      gsap.from(list.children, {
        autoAlpha: 0,
        y: 32,
        filter: "blur(8px)",
        duration: 1.1,
        stagger: 0.12,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform,filter",
        scrollTrigger: { trigger: list, start: "top 85%", once: true },
      });
    });

    /* Étapes : chaque jalon apparaît, puis le filet se trace jusqu’au suivant */
    gsap.utils.toArray(".drainage-steps__list").forEach((list) => {
      gsap.timeline({ scrollTrigger: { trigger: list, start: "top 85%", once: true } })
        .from(list.children, {
          autoAlpha: 0,
          y: 24,
          filter: "blur(6px)",
          duration: 1,
          stagger: 0.25,
          ease: "power3.out",
          clearProps: "opacity,visibility,transform,filter",
        }, 0)
        .from(list.querySelectorAll(".drainage-step__line"), {
          scale: 0, // origine posée en CSS : à gauche (desktop), en haut (mobile)
          duration: 1.1,
          stagger: 0.25,
          ease: "power2.inOut",
          clearProps: "transform",
        }, 0.35);
    });
  });

  /* Cartes « À découvrir également » : rideau qui se lève, décalé sur desktop */
  mm.add({
    motion: "(prefers-reduced-motion: no-preference)",
    desktop: "(min-width: 768px)",
  }, (context) => {
    if (!context.conditions.motion) return;
    gsap.utils.toArray(".drainage-card").forEach((card, i) => {
      gsap.from(card, {
        clipPath: "inset(100% 0% 0% 0%)",
        y: 40,
        duration: 1.3,
        delay: context.conditions.desktop ? i * 0.12 : 0,
        ease: "expo.out",
        clearProps: "clipPath,transform",
        scrollTrigger: { trigger: card, start: "top 85%", once: true },
      });
    });
  });
})();
