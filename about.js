/* ==========================================================================
   La Parenthèse — Page « L’institut » (a-propos.html)
   Complète main.js (frises pleine largeur, CTA, menu, smooth scroll).
   ========================================================================== */
(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function fill(el, count, factory) {
    if (el.childElementCount === count) return;
    el.replaceChildren(...Array.from({ length: count }, factory));
  }

  /* ---------- Cadres des cartes savoir-faire (motif adouci, maquette) ---------- */
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134; // 27.134 − 15px de chevauchement

  function fillCardFrames(scope) {
    scope.querySelectorAll(".skill-card .frieze").forEach((frieze) => {
      const vertical = frieze.matches(".frieze--left, .frieze--right");
      const length = vertical ? frieze.clientHeight : frieze.clientWidth;
      const count = Math.max(1, Math.floor((length - MOTIF_SIZE) / MOTIF_STEP) + 1);
      fill(frieze, count, () => {
        const img = document.createElement("img");
        img.src = "assets/a-propos/frieze-motif-soft.svg";
        img.width = 27.134;
        img.height = 27.135;
        img.alt = "";
        return img;
      });
    });
  }

  /* ---------- Filet fin sous le logo (23 motifs couchés, maquette) ---------- */
  const divider = document.querySelector("[data-divider]");
  if (divider) {
    fill(divider, 23, () => {
      const img = document.createElement("img");
      img.src = "assets/a-propos/motif-divider.svg";
      img.width = 17.6378;
      img.height = 25.0092;
      img.alt = "";
      return img;
    });
  }

  /* ---------- Savoir-faire : défilement continu + glisser-déposer ---------- */

  const skills = document.querySelector("[data-skills]");
  if (skills) {
    const track = skills.querySelector(".savoir-faire__track");
    const originals = Array.from(track.children);
    const SPEED = 40; // px par seconde (défilement automatique, vers la gauche)
    const FRICTION = 0.92; // amortissement de l'élan au relâchement (par image à 60 fps)

    let loop = 0; // largeur d'une série : on reboucle dessus sans couture
    let pos = 0; // décalage courant (px, ≤ 0)
    let velocity = 0; // élan après un lancer (px/s)
    let dragging = false;
    let visible = true;

    const clone = (item) => {
      const copy = item.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      return copy;
    };

    const wrap = (x) => (loop ? ((x % loop) - loop) % loop : 0);
    const apply = () => (track.style.transform = `translate3d(${pos}px, 0, 0)`);

    const build = () => {
      track.replaceChildren(...originals);
      const setWidth = track.scrollWidth;
      const repeats = Math.max(1, Math.ceil(skills.clientWidth / setWidth));
      const set = [];
      for (let r = 0; r < repeats; r++) originals.forEach((item) => set.push(r === 0 ? item : clone(item)));
      // Deux séries identiques : on peut glisser dans les deux sens sans voir de bord
      track.replaceChildren(...set, ...set.map(clone));
      loop = setWidth * repeats;
      pos = wrap(pos);
      apply();
      skills.classList.add("is-marquee");
    };

    /* Boucle d'animation : arrêtée hors écran, relancée à son retour */
    let last = performance.now();
    let frame = 0;
    const tick = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (!dragging && visible) {
        const auto = reduced.matches ? 0 : -SPEED;
        if (Math.abs(velocity) > 1) {
          // L'élan se dissipe puis le défilement automatique reprend
          velocity *= Math.pow(FRICTION, dt * 60);
          pos += (velocity + auto * (1 - Math.min(1, Math.abs(velocity) / 600))) * dt;
        } else {
          velocity = 0;
          pos += auto * dt;
        }
        pos = wrap(pos);
        apply();
      }
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    /* Glisser (souris, doigt, stylet) */
    let startX = 0;
    let startPos = 0;
    let lastX = 0;
    let lastT = 0;
    let pointerId = null;

    skills.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      pointerId = e.pointerId;
      dragging = true;
      startX = lastX = e.clientX;
      startPos = pos;
      lastT = performance.now();
      velocity = 0;
      skills.setPointerCapture(pointerId);
      skills.classList.add("is-dragging");
    });

    skills.addEventListener("pointermove", (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      const dt = (now - lastT) / 1000;
      if (dt > 0) velocity = 0.8 * ((e.clientX - lastX) / dt) + 0.2 * velocity; // vitesse lissée
      lastX = e.clientX;
      lastT = now;
      pos = wrap(startPos + (e.clientX - startX));
      apply();
    });

    const release = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      skills.classList.remove("is-dragging");
      // Pas d'élan si le pointeur s'est arrêté avant de lâcher, ni en mouvement réduit
      if (performance.now() - lastT > 80 || reduced.matches) velocity = 0;
      velocity = Math.max(-3000, Math.min(3000, velocity));
    };
    skills.addEventListener("pointerup", release);
    skills.addEventListener("pointercancel", release);
    skills.addEventListener("dragstart", (e) => e.preventDefault());

    // Pause hors écran
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
      }).observe(skills);
    }

    fillCardFrames(skills);
    build();
    start();
    let lastWidth = window.innerWidth;
    let timer;
    window.addEventListener("resize", () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(build, 200);
    });
  }

  /* ---------- Galerie : paquet de photos ---------- */
  // Chaque photo garde son cadrage (CSS) ; on ne change que l'ordre d'empilement.
  // Suivante : la photo du dessus glisse hors du paquet puis revient dessous.
  // Précédente : la photo du dessous sort du paquet puis revient dessus.

  const gallery = document.querySelector("[data-gallery]");
  if (gallery) {
    const photos = Array.from(gallery.querySelectorAll(".galerie__photo"));
    let order = photos.slice(); // du dessous au dessus
    let busy = false;

    const render = () => {
      order.forEach((photo, i) => {
        photo.style.zIndex = String(i + 1);
        photo.setAttribute("aria-hidden", i === order.length - 1 ? "false" : "true");
      });
    };

    const OUT = { duration: 420, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" };
    const BACK = { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

    function go(dir) {
      if (busy || order.length < 2) return;
      const animate = !reduced.matches && typeof Element.prototype.animate === "function";
      const photo = dir > 0 ? order[order.length - 1] : order[0];
      const reorder = () => {
        order = dir > 0 ? [photo, ...order.slice(0, -1)] : [...order.slice(1), photo];
        render();
      };
      if (!animate) return reorder();

      busy = true;
      // Sortie latérale franche (sans fondu), légère rotation dans le sens du geste
      const side = dir > 0 ? 1 : -1;
      const out = photo.animate(
        [
          { translate: "0 0", rotate: "0deg" },
          { translate: `${side * 75}% ${-3}%`, rotate: `${side * 6}deg` },
        ],
        OUT
      );
      out.finished.then(() => {
        reorder(); // change de couche pendant qu'elle est hors du paquet
        const back = photo.animate(
          [
            { translate: `${side * 75}% ${-3}%`, rotate: `${side * 6}deg` },
            { translate: "0 0", rotate: "0deg" },
          ],
          BACK
        );
        out.cancel();
        back.finished.then(() => (busy = false));
      });
    }

    render();
    gallery.querySelector("[data-gallery-next]").addEventListener("click", () => go(1));
    gallery.querySelector("[data-gallery-prev]").addEventListener("click", () => go(-1));
    gallery.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    });
  }

  /* ---------- Apparitions ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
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
    // Polaroïds : chacun entre à son tour, piloté par le scroll (gauche, droite, gauche…)
    gsap.utils.toArray(".story .polaroid").forEach((card) => {
      const right = !!card.closest(".story__col--right");
      const rotation = right ? 2 : -3; // inclinaison de la maquette
      gsap.fromTo(
        card,
        { autoAlpha: 0, y: 140, x: right ? 40 : -40, rotation: rotation + (right ? 8 : -8), scale: 0.9, filter: "blur(10px)" },
        {
          autoAlpha: 1, y: 0, x: 0, rotation, scale: 1, filter: "blur(0px)",
          ease: "power2.out",
          scrollTrigger: { trigger: card, start: "top 100%", end: "top 60%", scrub: 0.8 },
        }
      );
    });

    gsap.utils.toArray(".section-head[data-reveal]").forEach((el) => {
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
  });
})();
