/* ==========================================================================
   La Parenthèse — Page service « Sourcils et yeux » (dermographie-sourcils-yeux.html)
   Complète main.js (menu, frises pleine largeur, FAQ, CTA, parallaxe,
   smooth scroll) et soin.js (hero, en-têtes [data-reveal], filet de motifs,
   texte révélé au scroll). Attributs préfixés « data-sourcils- » : aucun
   autre script ne les lit, donc pas de double animation.
   ========================================================================== */
(function () {
  /* ---------- Cadres des cartes « possibilités » (motif adouci de L’institut) ---------- */
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134; // 27.134 − 15px de chevauchement

  function createMotif() {
    const img = document.createElement("img");
    img.src = "assets/a-propos/frieze-motif-soft.svg";
    img.width = 27.134;
    img.height = 27.135;
    img.alt = "";
    return img;
  }

  document.querySelectorAll("[data-sourcils-frames]").forEach((list) => {
    const friezes = list.querySelectorAll(".frieze");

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

  /* ---------- Apparitions en cascade (situations, bénéfices, étapes, cartes) ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.utils.toArray("[data-sourcils-stagger]").forEach((list) => {
      gsap.from(list.children, {
        autoAlpha: 0,
        y: 32,
        filter: "blur(6px)",
        duration: 1.1,
        stagger: 0.12,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform,filter",
        scrollTrigger: { trigger: list, start: "top 85%", once: true },
      });
    });
  });
})();
