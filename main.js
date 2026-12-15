/* ==========================================================================
   La Parenthèse — Animations (GSAP + ScrollTrigger + Lenis)
   Mood : premium, bien-être → mouvements lents, fondus, flous qui se dissipent.
   ========================================================================== */
(function () {
  const root = document.documentElement;

  /* ---------- Navbar sticky : fond plein dès qu'on a scrollé ---------- */
  const navbar = document.querySelector(".navbar");
  if (navbar) {
    const updateNavbar = () => navbar.classList.toggle("is-scrolled", window.scrollY > 10);
    updateNavbar();
    window.addEventListener("scroll", updateNavbar, { passive: true });
  }

  /* ---------- Frises : motifs qui se chevauchent, centrés ---------- */
  const MOTIF_SRC = "assets/frieze-motif.svg";

  function buildFriezes() {
    const step = 12.1359;
    const size = 27.1345;
    document.querySelectorAll("[data-frieze]").forEach((el) => {
      const parity = el.dataset.frieze === "odd" ? 1 : 0;
      let count = Math.ceil((el.clientWidth + size * 2) / step);
      if (count % 2 !== parity) count += 1;
      if (el.childElementCount === count) return;

      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const img = document.createElement("img");
        img.src = MOTIF_SRC;
        img.alt = "";
        img.width = size;
        img.height = size;
        img.className = "frieze-band__motif";
        frag.appendChild(img);
      }
      el.replaceChildren(frag);
    });
  }

  buildFriezes();
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildFriezes, 150);
  });

  /* ---------- Sans GSAP : on affiche tout, sans animation ---------- */
  if (!window.gsap || !window.ScrollTrigger) {
    root.classList.remove("is-loading");
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Titre découpé en mots ---------- */
  const title = document.querySelector("[data-intro='title']");
  if (title) {
    const words = title.textContent.trim().split(/\s+/);
    title.setAttribute("aria-label", title.textContent.trim());
    title.innerHTML = words
      .map((w) => `<span class="word" aria-hidden="true">${w}</span>`)
      .join(" ");
  }

  const mm = gsap.matchMedia();

  /* ---------- Mouvement réduit : affichage direct ---------- */
  mm.add("(prefers-reduced-motion: reduce)", () => {
    root.classList.remove("is-loading");
  });

  mm.add("(prefers-reduced-motion: no-preference)", () => {
    /* Smooth scroll doux */
    let lenis;
    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
      window.lenis = lenis; // utilisé par le menu pour bloquer le scroll
    }

    const immersion = document.querySelector("[data-immersion]");

    // Pages sans la section immersive (ex. a-propos.html) : smooth scroll seul
    if (!immersion) {
      root.classList.remove("is-loading");
      return () => {
        if (lenis) lenis.destroy();
        window.lenis = null;
      };
    }

    immersion.classList.add("is-immersive");

    const visual = immersion.querySelector(".visual");
    const visualImg = immersion.querySelector(".visual__img");
    const aboutItems = immersion.querySelectorAll("[data-about]");
    const motifs = () => document.querySelectorAll(".panel--visual .frieze-band__motif");

    /* ---------- 1. Intro (chargement) ---------- */
    gsap.set("[data-intro='nav'] .navbar__inner > *", { autoAlpha: 0, y: -10 });
    gsap.set("[data-intro='badge']", { autoAlpha: 0, y: 12, filter: "blur(6px)" });
    gsap.set(".h1 .word", { autoAlpha: 0, yPercent: 40, filter: "blur(12px)" });
    gsap.set("[data-intro='lead']", { autoAlpha: 0, y: 16, filter: "blur(6px)" });
    gsap.set("[data-intro='action']", { autoAlpha: 0, y: 16 });
    gsap.set(visual, { clipPath: "inset(100% 0% 0% 0%)" });
    gsap.set(visualImg, { scale: 1.18 });
    gsap.set(motifs(), { autoAlpha: 0, scale: 0.4 });
    gsap.set(aboutItems, { autoAlpha: 0, scale: 0.92, filter: "blur(10px)" });

    root.classList.remove("is-loading");

    const intro = gsap.timeline({
      paused: true,
      defaults: { ease: "power3.out", duration: 0.9 },
    });

    intro
      .to("[data-intro='nav'] .navbar__inner > *", {
        autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06,
      }, 0)
      .to("[data-intro='badge']", {
        autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.8,
      }, 0.1)
      .to(".h1 .word", {
        autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 1, stagger: 0.045,
      }, 0.2)
      .to("[data-intro='lead']", {
        autoAlpha: 1, y: 0, filter: "blur(0px)",
      }, 0.55)
      .to("[data-intro='action']", {
        autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.8,
      }, 0.7)
      .to(motifs(), {
        autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out",
        stagger: { each: 0.004, from: "center" },
      }, 0.6)
      .to(visual, {
        clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "expo.inOut",
      }, 0.7)
      .to(visualImg, {
        scale: 1, duration: 1.6, ease: "power2.out",
      }, 0.7);

    // On attend les polices pour éviter un saut de mise en page pendant l'intro
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      intro.play();
    });

    /* ---------- 2. Image → About : dissolve puis apparition du texte ---------- */
    const scrollTl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: immersion,
        start: "center center", // bloc centré verticalement dans l’écran
        end: "+=160%",
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
      },
    });

    scrollTl
      // L'image se dissout : fondu, flou qui monte, léger zoom
      // Valeur de départ explicite : partir de "none" fait interpoler les filtres depuis 0
      .fromTo(visualImg, {
        filter: "blur(0px)",
      }, {
        autoAlpha: 0,
        scale: 1.08,
        filter: "blur(18px)",
        duration: 1,
        ease: "power1.in",
        immediateRender: false,
      })
      // Une fois l'image disparue : le texte apparaît (dissolve + scale)
      .to(aboutItems, {
        autoAlpha: 1,
        scale: 1,
        filter: "blur(0px)",
        duration: 0.9,
        stagger: 0.18,
        ease: "power2.out",
      }, ">0.05")
      // Petit temps de respiration avant de libérer le scroll
      .to({}, { duration: 0.35 });

    // Rechargement en milieu de page : on saute directement à la fin de l'intro
    if (window.scrollY > 10) intro.progress(1);

    return () => {
      immersion.classList.remove("is-immersive");
      if (lenis) lenis.destroy();
      window.lenis = null;
    };
  });
})();

/* ==========================================================================
   Menu latéral
   ========================================================================== */
(function () {
  if (!window.gsap) return;

  const MOTIF_SRC = "assets/frieze-motif.svg";
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134;

  function createMotif() {
    const img = document.createElement("img");
    img.src = MOTIF_SRC;
    img.width = 27.134;
    img.height = 27.135;
    img.alt = "";
    return img;
  }

  // Indicateurs : 4 motifs par élément
  document.querySelectorAll(".sidebar__indicator").forEach((el) => {
    for (let i = 0; i < 4; i++) el.appendChild(createMotif());
  });

  // Frise : autant de motifs que la longueur disponible le permet
  const friezes = document.querySelectorAll(".sidebar .frieze");

  function fillFriezes() {
    friezes.forEach((frieze) => {
      const vertical = frieze.matches(".frieze--left, .frieze--right");
      const length = vertical ? frieze.clientHeight : frieze.clientWidth;
      const count = Math.max(1, Math.floor((length - MOTIF_SIZE) / MOTIF_STEP) + 1);
      if (frieze.childElementCount === count) return;
      frieze.replaceChildren(...Array.from({ length: count }, createMotif));
    });
  }

  const sidebar = document.querySelector(".sidebar");
  const overlay = document.querySelector(".sidebar-overlay");
  const toggle = document.querySelector(".menu-toggle");
  const items = sidebar.querySelectorAll(".sidebar__item");

  // Hauteur figée de chaque ligne : la plus grande entre l’état normal et
  // l’état avec indicateur, pour éviter le saut au survol.
  function lockItemHeights() {
    items.forEach((item) => (item.style.height = ""));
    const heights = Array.from(items, (item) => {
      const normal = item.offsetHeight;
      item.classList.add("is-measuring");
      const withIndicator = item.offsetHeight;
      item.classList.remove("is-measuring");
      return Math.max(normal, withIndicator);
    });
    items.forEach((item, i) => (item.style.height = `${heights[i]}px`));
  }

  let isOpen = false;
  gsap.set(sidebar, { xPercent: -100 });

  const timeline = gsap
    .timeline({
      paused: true,
      onReverseComplete: () => {
        gsap.set(sidebar, { visibility: "hidden" });
        overlay.hidden = true;
      },
    })
    .fromTo(sidebar, { xPercent: -100 }, { xPercent: 0, duration: 0.5, ease: "power3.inOut" }, 0)
    .to(overlay, { opacity: 1, duration: 0.4, ease: "power2.out" }, 0)
    .from(items, { x: -24, opacity: 0, duration: 0.35, stagger: 0.03, ease: "power2.out" }, 0.25);

  function openSidebar() {
    if (isOpen) return;
    isOpen = true;
    gsap.set(sidebar, { visibility: "visible" });
    overlay.hidden = false;
    fillFriezes();
    lockItemHeights();
    sidebar.inert = false;
    sidebar.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Fermer le menu");
    if (window.lenis) window.lenis.stop();
    timeline.timeScale(1).play();
    items[0].focus({ preventScroll: true });
  }

  function closeSidebar() {
    if (!isOpen) return;
    isOpen = false;
    sidebar.inert = true;
    sidebar.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Ouvrir le menu");
    if (window.lenis) window.lenis.start();
    timeline.timeScale(1.4).reverse();
    toggle.focus({ preventScroll: true });
  }

  toggle.addEventListener("click", () => (isOpen ? closeSidebar() : openSidebar()));
  overlay.addEventListener("click", closeSidebar);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSidebar();
  });
  // Rubriques de gauche : affichent leur sous-menu dans la colonne de droite
  const mainItems = sidebar.querySelectorAll(".sidebar__col--main .sidebar__item");
  const panels = sidebar.querySelectorAll(".sidebar__panel");

  function showPanel(name) {
    const next = sidebar.querySelector(`.sidebar__panel[data-panel="${name}"]`);
    const current = sidebar.querySelector(".sidebar__panel.is-active");
    if (!next || next === current) return;

    mainItems.forEach((item) => {
      const active = item.dataset.panel === name;
      item.classList.toggle("is-active", active);
      if (active) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
    });

    panels.forEach((panel) => {
      const active = panel === next;
      panel.classList.toggle("is-active", active);
      panel.inert = !active;
    });

    gsap.killTweensOf([current, next]);
    gsap.set(current, { clearProps: "opacity,visibility" });
    gsap.fromTo(next, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: "power2.out", clearProps: "opacity,visibility" });
    gsap.from(next.querySelectorAll(".sidebar__item, .sidebar__group"), {
      x: -16, opacity: 0, duration: 0.25, stagger: 0.025, ease: "power2.out", clearProps: "transform,opacity",
    });
  }

  sidebar.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link) return;
    // data-direct : la rubrique mène directement à sa page (pas de sous-menu)
    if (link.dataset.panel && !("direct" in link.dataset)) {
      e.preventDefault();
      showPanel(link.dataset.panel);
      return;
    }
    closeSidebar();
  });
  // Menu fermé : rien à mesurer (openSidebar recalcule tout à l’ouverture).
  // Menu ouvert : un seul recalcul par image, pas à chaque événement resize.
  let resizeFrame = 0;
  window.addEventListener("resize", () => {
    if (!isOpen || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      fillFriezes();
      lockItemHeights();
    });
  });
  if (document.fonts) document.fonts.ready.then(() => isOpen && lockItemHeights());
})();

/* ==========================================================================
   Nos univers : carte active + photo selon la prestation survolée
   ========================================================================== */
(function () {
  const wrap = document.querySelector("[data-univers]");
  if (!wrap) return;

  const MOTIF_SRC = "assets/frieze-motif-light.svg";
  const cards = Array.from(wrap.querySelectorAll(".univers-card"));
  const desktop = window.matchMedia("(min-width: 992px)");

  // Indicateurs : 4 motifs clairs par prestation
  wrap.querySelectorAll(".univers-card__indicator").forEach((el) => {
    for (let i = 0; i < 4; i++) {
      const img = document.createElement("img");
      img.src = MOTIF_SRC;
      img.width = 27.134;
      img.height = 27.135;
      img.alt = "";
      el.appendChild(img);
    }
  });

  function activateCard(card) {
    if (!desktop.matches || card.classList.contains("is-active")) return;
    cards.forEach((c) => c.classList.toggle("is-active", c === card));
  }

  function activateItem(item) {
    const card = item.closest(".univers-card");
    const items = Array.from(card.querySelectorAll(".univers-card__item"));
    const images = card.querySelectorAll(".univers-card__media img");
    const index = items.indexOf(item);
    items.forEach((el, i) => el.classList.toggle("is-active", i === index));
    images.forEach((img, i) => img.classList.toggle("is-active", i === index));
  }

  cards.forEach((card) => {
    card.addEventListener("mouseenter", () => activateCard(card));
    card.addEventListener("focusin", () => activateCard(card));
    // Écran tactile large : le premier appui ouvre la carte au lieu de suivre le lien
    card.addEventListener("click", (e) => {
      if (desktop.matches && !card.classList.contains("is-active")) {
        e.preventDefault();
        activateCard(card);
      }
    }, true);

    card.querySelectorAll(".univers-card__item").forEach((item) => {
      item.addEventListener("mouseenter", () => activateItem(item));
      item.addEventListener("focus", () => activateItem(item));
    });
  });

  // Précharge les photos des autres prestations une fois la section proche
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      wrap.querySelectorAll(".univers-card__media img").forEach((img) => (img.loading = "eager"));
      io.disconnect();
    }, { rootMargin: "600px 0px" });
    io.observe(wrap);
  }

  /* Apparition au scroll */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(".univers__header", {
      autoAlpha: 0,
      y: 32,
      filter: "blur(8px)",
      duration: 1.1,
      ease: "power3.out",
      clearProps: "opacity,visibility,transform,filter",
      scrollTrigger: { trigger: ".univers__header", start: "top 85%", once: true },
    });
    // Cartes : rideau qui se lève (pas d'opacité, gérée en CSS pour l'état inactif)
    cards.forEach((card, i) => {
      gsap.from(card, {
        clipPath: "inset(100% 0% 0% 0%)",
        y: 40,
        duration: 1.3,
        delay: desktop.matches ? i * 0.12 : 0,
        ease: "expo.out",
        clearProps: "clipPath,transform",
        scrollTrigger: { trigger: card, start: "top 85%", once: true },
      });
    });
  });
})();

/* ==========================================================================
   Témoignages : défilement infini (marquee)
   ========================================================================== */
(function () {
  const body = document.querySelector("[data-marquee]");
  if (!body) return;

  const track = body.querySelector(".temoignages__track");
  const originals = Array.from(track.children);
  const SPEED = 50; // px par seconde
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function clone(item) {
    const copy = item.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    return copy;
  }

  function build() {
    track.replaceChildren(...originals);
    body.classList.remove("is-marquee");
    if (reduced.matches) return;

    // Une série doit couvrir au moins la largeur visible pour une boucle sans trou
    const setWidth = track.scrollWidth;
    const repeats = Math.max(1, Math.ceil(body.clientWidth / setWidth));
    const set = [];
    for (let r = 0; r < repeats; r++) {
      originals.forEach((item) => set.push(r === 0 ? item : clone(item)));
    }
    // Deuxième série identique : l’animation translate de -50 %
    track.replaceChildren(...set, ...set.map(clone));

    body.style.setProperty("--marquee-duration", `${(setWidth * repeats) / SPEED}s`);
    body.classList.add("is-marquee");
  }

  build();
  let timer;
  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === lastWidth) return; // ignore les variations de hauteur (mobile)
    lastWidth = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(build, 200);
  });
  reduced.addEventListener("change", build);
  if (document.fonts) document.fonts.ready.then(build);

  /* Apparition au scroll */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(track, {
      autoAlpha: 0,
      filter: "blur(8px)",
      duration: 1.2,
      ease: "power3.out",
      clearProps: "opacity,visibility,filter",
      scrollTrigger: { trigger: body, start: "top 85%", once: true },
    });
  });
})();

/* ==========================================================================
   CTA : cadre de frise claire + apparition au scroll
   ========================================================================== */
(function () {
  const frame = document.querySelector("[data-cta]");
  if (!frame) return;

  const MOTIF_SRC = "assets/frieze-motif-light.svg";
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134;
  const friezes = frame.querySelectorAll(".frieze");

  function createMotif() {
    const img = document.createElement("img");
    img.src = MOTIF_SRC;
    img.width = 27.134;
    img.height = 27.135;
    img.alt = "";
    return img;
  }

  // Autant de motifs que la longueur du côté le permet
  function fillFriezes() {
    friezes.forEach((frieze) => {
      const vertical = frieze.matches(".frieze--left, .frieze--right");
      const length = vertical ? frieze.clientHeight : frieze.clientWidth;
      const count = Math.max(1, Math.floor((length - MOTIF_SIZE) / MOTIF_STEP) + 1);
      if (frieze.childElementCount === count) return;
      frieze.replaceChildren(...Array.from({ length: count }, createMotif));
    });
  }

  fillFriezes();
  if ("ResizeObserver" in window) new ResizeObserver(fillFriezes).observe(frame);
  else window.addEventListener("resize", fillFriezes);

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(".cta__media img", {
      scale: 1.08,
      duration: 1.6,
      ease: "power3.out",
      clearProps: "transform",
      scrollTrigger: { trigger: ".cta", start: "top 80%", once: true },
    });
    gsap.from(frame.querySelectorAll(".cta__content > *"), {
      autoAlpha: 0,
      y: 24,
      filter: "blur(8px)",
      duration: 1.1,
      stagger: 0.12,
      ease: "power3.out",
      clearProps: "opacity,visibility,transform,filter",
      scrollTrigger: { trigger: frame, start: "top 85%", once: true },
    });
  });
})();

/* ==========================================================================
   FAQ : accordéon (réponses repliées par défaut) + apparition au scroll
   Sans JavaScript, les réponses restent simplement affichées.
   ========================================================================== */
(function () {
  const list = document.querySelector("[data-faq]");
  if (!list) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // La hauteur de la page change : on recale les déclencheurs situés plus bas
  const refreshTriggers = () => window.ScrollTrigger && ScrollTrigger.refresh();

  list.querySelectorAll(".faq__item").forEach((item, i) => {
    const question = item.querySelector(".faq__question");
    const answer = item.querySelector(".faq__answer");
    if (!question || !answer) return;

    const panelId = `faq-answer-${i + 1}`;

    // La question devient un bouton (dans le h3, pour garder la hiérarchie des titres)
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "faq__trigger";
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", panelId);

    const label = document.createElement("span");
    label.className = "faq__label";
    label.append(...question.childNodes);

    const icon = document.createElement("span");
    icon.className = "faq__icon";
    icon.setAttribute("aria-hidden", "true");

    trigger.append(label, icon);
    question.append(trigger);

    // La réponse est enveloppée pour pouvoir animer sa hauteur en CSS
    const panel = document.createElement("div");
    panel.className = "faq__panel";
    panel.id = panelId;
    const inner = document.createElement("div");
    inner.className = "faq__panel-inner";
    answer.replaceWith(panel);
    inner.append(answer);
    panel.append(inner);

    trigger.addEventListener("click", () => {
      const open = trigger.getAttribute("aria-expanded") !== "true";
      trigger.setAttribute("aria-expanded", String(open));
      item.classList.toggle("is-open", open);
      if (reduceMotion.matches) refreshTriggers();
    });

    panel.addEventListener("transitionend", (e) => {
      if (e.target === panel && e.propertyName === "grid-template-rows") refreshTriggers();
    });
  });

  list.classList.add("is-accordion");

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(".faq__title", {
      autoAlpha: 0,
      y: 24,
      filter: "blur(8px)",
      duration: 1.1,
      ease: "power3.out",
      clearProps: "opacity,visibility,transform,filter",
      scrollTrigger: { trigger: ".faq", start: "top 85%", once: true },
    });
    gsap.from(list.children, {
      autoAlpha: 0,
      y: 16,
      filter: "blur(6px)",
      duration: 0.9,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "opacity,visibility,transform,filter",
      scrollTrigger: { trigger: list, start: "top 85%", once: true },
    });
  });
})();

/* ==========================================================================
   Parallaxe légère des photos au scroll
   Passe par les propriétés CSS `translate` / `scale` (et `object-position`
   pour les polaroïds) : elles se cumulent avec les `transform` déjà animés
   (apparitions GSAP, survol des cartes, pile de la galerie) sans les écraser.
   La photo du hero de l’accueil n’est pas concernée : elle a déjà sa propre
   animation scrubée (dissolve pendant l’épinglage).
   ========================================================================== */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;

  // mode "shift" : l’image, légèrement agrandie, glisse dans son cadre (overflow: hidden)
  // mode "position" : le cadrage (object-position) glisse, pour les images sans cadre
  const TARGETS = [
    { sel: ".univers-card__media img", trigger: ".univers-card" },
    { sel: ".cta__media img", trigger: ".cta__media" },
    { sel: ".about-hero__media img", trigger: ".about-hero__media" },
    { sel: ".contact-hero__media img", trigger: ".contact-hero" },
    { sel: ".galerie__photo img", trigger: "[data-gallery]" },
    { sel: ".svc-related-card__media img", trigger: ".svc-related-card" },
    { sel: ".polaroid__img", trigger: ".polaroid", mode: "position" },
    { sel: ".footer__bg", trigger: ".footer", end: "bottom bottom" },
  ];

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const classes = [];

    TARGETS.forEach(({ sel, trigger, mode = "shift", end = "bottom top" }) => {
      document.querySelectorAll(sel).forEach((img) => {
        const cls = mode === "position" ? "is-parallax-position" : "is-parallax";
        img.classList.add(cls);
        classes.push([img, cls]);

        gsap.fromTo(img, { "--parallax": -1 }, {
          "--parallax": 1,
          ease: "none",
          scrollTrigger: {
            trigger: img.closest(trigger) || img,
            start: "top bottom",
            end,
            scrub: true,
          },
        });
      });
    });

    return () => classes.forEach(([img, cls]) => img.classList.remove(cls));
  });
})();

/* ==========================================================================
   Footer : l’ombre interne du logo suit la souris (comme une source de lumière)
   ========================================================================== */
(function () {
  const wrap = document.querySelector("[data-footer-logo]");
  if (!wrap || !window.fetch) return;
  const img = wrap.querySelector("img");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const MAX = 14;  // décalage max de l’ombre (unités du viewBox ≈ px)
  const REACH = 320; // distance (px) à partir de laquelle le décalage est au maximum
  const BASE = 3;  // décalage d’origine (maquette : 3 / 3)

  // Le SVG doit être dans le DOM pour piloter son filtre : on le charge
  // et on remplace l’image (qui reste en place si le chargement échoue).
  fetch(img.getAttribute("src"))
    .then((res) => (res.ok ? res.text() : Promise.reject()))
    .then((text) => {
      const svg = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
      const filter = svg.querySelector("filter");
      const offset = svg.querySelector("feOffset");
      if (!filter || !offset) return;

      // Identifiant unique + zone de filtre élargie pour les décalages négatifs
      const id = "footer-logo-shadow";
      filter.id = id;
      svg.querySelector("[filter]").setAttribute("filter", `url(#${id})`);
      filter.setAttribute("x", "-20");
      filter.setAttribute("y", "-20");
      filter.setAttribute("width", "1540");
      filter.setAttribute("height", "273.049");

      svg.removeAttribute("style");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", img.alt);
      img.replaceWith(svg);
      animate(svg, offset);
    })
    .catch(() => {});

  function animate(svg, offset) {
    let tx = BASE, ty = BASE, x = BASE, y = BASE;
    let raf = 0;
    let visible = false;

    function tick() {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      offset.setAttribute("dx", x.toFixed(2));
      offset.setAttribute("dy", y.toFixed(2));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.01 ? requestAnimationFrame(tick) : 0;
    }

    function setTarget(nx, ny) {
      tx = nx;
      ty = ny;
      if (!raf) raf = requestAnimationFrame(tick);
    }

    // La souris joue le rôle de la lumière : l’ombre part à l’opposé
    function onMove(e) {
      if (!visible || reduced.matches) return;
      const r = svg.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      // Direction souris → centre du logo, intensité qui sature vite
      const vx = e.clientX - cx;
      const vy = e.clientY - cy;
      const dist = Math.hypot(vx, vy) || 1;
      const k = (MAX * Math.min(1, dist / REACH)) / dist;
      setTarget(-vx * k, -vy * k);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) setTarget(BASE, BASE);
      }).observe(svg);
    } else {
      visible = true;
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => setTarget(BASE, BASE));
    reduced.addEventListener("change", () => reduced.matches && setTarget(BASE, BASE));
  }
})();
