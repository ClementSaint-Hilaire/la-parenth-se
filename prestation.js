/* ==========================================================================
   La Parenthèse — Pages prestation (gabarit commun, classes « svc- »)
   head-spa.html, drainage-lymphatique.html, perruques-protheses-capillaires.html,
   complements-capillaires.html, tricopigmentation.html, areole-mammaire-3d.html,
   dermopigmentation-correctrice.html, dermographie-sourcils-yeux.html,
   prothese-mammaire-externe.html
   Complète main.js (menu, frises pleine largeur, FAQ, CTA, parallaxe,
   smooth scroll) et soin.js (hero, en-têtes [data-reveal], filet de motifs,
   texte révélé au scroll). Ne dépend d’aucun contenu : fonctionne quel que
   soit le nombre d’éléments de chaque liste (pages générées par un CMS).
   ========================================================================== */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    /* Situations, bénéfices, étapes, possibilités, cartes : l’un après l’autre */
    gsap.utils.toArray("[data-svc-stagger]").forEach((list) => {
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
