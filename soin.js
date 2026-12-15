/* ==========================================================================
   La Parenthèse — Pages univers « Prendre soin de soi » (prendre-soin-de-soi.html)
   et « Retrouver confiance » (retrouver-confiance.html), ainsi que les pages
   prestation (hero, en-têtes, texte révélé au scroll)
   Complète main.js (frises pleine largeur, témoignages, CTA, FAQ, menu,
   parallaxe, smooth scroll). Gère un ou plusieurs blocs de prestations par page.
   ========================================================================== */
(function () {
  /* ---------- Filet fin au-dessus du texte « besoin » (23 motifs couchés) ---------- */
  document.querySelectorAll("[data-divider]").forEach((divider) => {
    if (divider.childElementCount === 23) return;
    divider.replaceChildren(...Array.from({ length: 23 }, () => {
      const img = document.createElement("img");
      img.src = "assets/a-propos/motif-divider.svg";
      img.width = 17.6378;
      img.height = 25.0092;
      img.alt = "";
      return img;
    }));
  });

  /* ---------- Prestations : la photo figée suit la prestation lue ---------- */
  document.querySelectorAll("[data-prestations]").forEach((body) => {
    const articles = Array.from(body.querySelectorAll(".prestation"));
    // Photos ou visuels « à venir » (.media-placeholder), dans l’ordre des prestations
    const visuals = Array.from(body.querySelectorAll(".prestations__media > *"));
    const images = visuals.filter((el) => el.tagName === "IMG");
    const count = body.querySelector("[data-prestations-count]");
    const label = body.querySelector("[data-prestations-label]");
    let current = -1;

    function activate(index) {
      if (index === current || index < 0) return;
      current = index;
      articles.forEach((a, i) => a.classList.toggle("is-active", i === index));
      visuals.forEach((el, i) => el.classList.toggle("is-active", i === index));
      if (count) count.textContent = String(index + 1).padStart(2, "0");
      if (label) label.textContent = articles[index].querySelector("h3").textContent;
    }

    // Prestation active : celle qui traverse le milieu de l’écran (sinon la plus proche)
    function update() {
      const mid = window.innerHeight / 2;
      let best = 0;
      let bestDist = Infinity;
      articles.forEach((a, i) => {
        const r = a.getBoundingClientRect();
        const dist = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0;
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      activate(best);
    }

    activate(0);
    body.classList.add("is-enhanced");

    if ("IntersectionObserver" in window) {
      // Bande étroite au centre de l’écran : on ne recalcule qu’au passage d’une prestation
      const io = new IntersectionObserver(update, { rootMargin: "-45% 0px -45% 0px" });
      articles.forEach((a) => io.observe(a));

      // Précharge les photos de la colonne figée à l’approche de la section
      const preload = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        images.forEach((img) => (img.loading = "eager"));
        preload.disconnect();
      }, { rootMargin: "600px 0px" });
      preload.observe(body);
    } else {
      window.addEventListener("scroll", update, { passive: true });
    }
  });

  /* ---------- Animations ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;

  const mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    /* Hero : la photo se pose, le texte apparaît */
    gsap.from(".about-hero__media img", { scale: 1.08, duration: 2, ease: "power3.out", clearProps: "transform" });
    gsap.from(".about-hero__content > *", {
      autoAlpha: 0,
      y: 24,
      filter: "blur(8px)",
      duration: 1.2,
      stagger: 0.12,
      delay: 0.2,
      ease: "power3.out",
      clearProps: "opacity,visibility,transform,filter",
    });

    /* En-têtes de section */
    gsap.utils.toArray("[data-reveal], .faq__lead").forEach((el) => {
      gsap.from(el, {
        autoAlpha: 0,
        y: 40,
        filter: "blur(8px)",
        duration: 1.2,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform,filter",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    });

    /* Besoin : le texte s’éclaire mot à mot, au rythme du scroll */
    const restores = [];
    document.querySelectorAll("[data-words]").forEach((text) => {
      const original = text.textContent.trim();
      const visual = document.createElement("span");
      visual.setAttribute("aria-hidden", "true");
      original.split(/\s+/).forEach((w, i) => {
        if (i) visual.append(" ");
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = w;
        visual.append(span);
      });
      const readable = document.createElement("span");
      readable.className = "sr-only";
      readable.textContent = original;
      text.replaceChildren(readable, visual);
      restores.push(() => (text.textContent = original));

      gsap.fromTo(visual.querySelectorAll(".word"), { opacity: 0.18 }, {
        opacity: 1,
        stagger: 0.1,
        ease: "none",
        // Texte entièrement éclairé quand la section remplit l’écran (son haut atteint le haut de l’écran)
        scrollTrigger: { trigger: text.closest(".besoin") || text, start: "top 60%", end: "top top", scrub: 0.6 },
      });
    });

    /* Prestations : contenu de chaque prestation à son arrivée */
    gsap.utils.toArray(".prestation").forEach((article) => {
      gsap.from(article.querySelectorAll(".prestation__content > *"), {
        autoAlpha: 0,
        y: 24,
        filter: "blur(6px)",
        duration: 1,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "opacity,visibility,transform,filter",
        scrollTrigger: { trigger: article, start: "top 75%", once: true },
      });
    });

    return () => restores.forEach((restore) => restore());
  });

  /* Tablette / mobile : la photo de chaque prestation se dévoile (rideau) */
  mm.add("(prefers-reduced-motion: no-preference) and (max-width: 991px)", () => {
    gsap.utils.toArray(".prestation__media").forEach((media) => {
      gsap.from(media, {
        clipPath: "inset(100% 0% 0% 0%)",
        duration: 1.3,
        ease: "expo.out",
        clearProps: "clipPath",
        scrollTrigger: { trigger: media, start: "top 85%", once: true },
      });
    });
  });
})();
