/* ==========================================================================
   La Parenthèse — Page prestation « Compléments capillaires homme »
   (complements-capillaires.html)
   Complète main.js (frises, menu, FAQ, CTA, parallaxe, smooth scroll) et
   soin.js (hero, en-têtes [data-reveal], texte révélé au scroll, filet de motifs).
   ========================================================================== */
(function () {
  /* ---------- Cadres des cartes « Pour qui » (motif adouci, comme sur L’institut) ---------- */
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134; // 27.134 − 15px de chevauchement
  const friezes = document.querySelectorAll("[data-frames] .frieze");

  function createMotif() {
    const img = document.createElement("img");
    img.src = "assets/a-propos/frieze-motif-soft.svg";
    img.width = 27.134;
    img.height = 27.135;
    img.alt = "";
    return img;
  }

  // Autant de motifs que la longueur du côté le permet (les cartes rapetissent sur mobile)
  function fillFrames() {
    friezes.forEach((frieze) => {
      const vertical = frieze.matches(".frieze--left, .frieze--right");
      const length = vertical ? frieze.clientHeight : frieze.clientWidth;
      const count = Math.max(1, Math.floor((length - MOTIF_SIZE) / MOTIF_STEP) + 1);
      if (frieze.childElementCount === count) return;
      frieze.replaceChildren(...Array.from({ length: count }, createMotif));
    });
  }

  if (friezes.length) {
    fillFrames();
    let timer;
    window.addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(fillFrames, 150);
    });
  }

  /* ---------- Apparitions : les éléments d’une liste arrivent l’un après l’autre ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.utils.toArray("[data-frames], [data-stagger]").forEach((list) => {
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
  });
})();
