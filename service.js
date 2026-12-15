/* ==========================================================================
   La Parenthèse — Pages prestation (head-spa.html…)
   Complète main.js (frises pleine largeur, menu, FAQ, CTA, parallaxe,
   smooth scroll) et soin.js (hero, en-têtes [data-reveal], texte révélé
   au scroll, filet de motifs).
   ========================================================================== */
(function () {
  /* ---------- Cadres des cartes « À qui s’adresse » (motif adouci de L’institut) ---------- */
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134; // 27.134 − 15px de chevauchement

  document.querySelectorAll("[data-frames]").forEach((list) => {
    const friezes = list.querySelectorAll(".frieze");

    function createMotif() {
      const img = document.createElement("img");
      img.src = "assets/a-propos/frieze-motif-soft.svg";
      img.width = 27.134;
      img.height = 27.135;
      img.alt = "";
      return img;
    }

    function fillFrames() {
      friezes.forEach((frieze) => {
        const vertical = frieze.matches(".frieze--left, .frieze--right");
        const length = vertical ? frieze.clientHeight : frieze.clientWidth;
        const count = Math.max(1, Math.floor((length - MOTIF_SIZE) / MOTIF_STEP) + 1);
        if (frieze.childElementCount === count) return;
        frieze.replaceChildren(...Array.from({ length: count }, createMotif));
      });
    }

    fillFrames();
    if ("ResizeObserver" in window) new ResizeObserver(fillFrames).observe(list);
    else window.addEventListener("resize", fillFrames);
  });

  /* ---------- Apparitions au scroll ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;

  const mm = gsap.matchMedia();

  function reveal(targets, trigger, vars) {
    if (!trigger) return;
    gsap.from(targets, {
      autoAlpha: 0,
      y: 24,
      filter: "blur(6px)",
      duration: 1,
      stagger: 0.12,
      ease: "power3.out",
      clearProps: "opacity,visibility,transform,filter",
      scrollTrigger: { trigger, start: "top 85%", once: true },
      ...vars,
    });
  }

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    /* Cartes encadrées, bienfaits : l’un après l’autre */
    reveal(".pour-qui .skill-card", document.querySelector(".pour-qui__list"), { y: 40 });
    reveal(".bienfait", document.querySelector(".bienfaits__list"), { stagger: 0.15 });

    /* Étapes : chacune à son arrivée */
    gsap.utils.toArray(".etape").forEach((etape) => {
      reveal(etape.children, etape, { stagger: 0.1 });
    });

    /* Formules : la photo se dévoile (rideau), puis le texte */
    const formules = document.querySelector(".formules__list");
    if (formules) {
      gsap.from(".formule__media", {
        clipPath: "inset(100% 0% 0% 0%)",
        duration: 1.3,
        stagger: 0.12,
        ease: "expo.out",
        clearProps: "clipPath",
        scrollTrigger: { trigger: formules, start: "top 85%", once: true },
      });
      reveal(".formule__body", formules, { delay: 0.3 });
    }

    /* À découvrir également : rideau sur chaque carte */
    const decouvrir = document.querySelector(".decouvrir__list");
    if (decouvrir) {
      gsap.from(".decouvrir-card", {
        clipPath: "inset(100% 0% 0% 0%)",
        y: 40,
        duration: 1.3,
        stagger: 0.12,
        ease: "expo.out",
        clearProps: "clipPath,transform",
        scrollTrigger: { trigger: decouvrir, start: "top 85%", once: true },
      });
    }
  });
})();
