/* ==========================================================================
   La Parenthèse — Page « Contact » (contact.html)
   Complète main.js (frises pleine largeur, FAQ, menu, smooth scroll).
   ========================================================================== */
(function () {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  /* ---------- Frise fine du cadre (motif 13.3 × 27.1, pas de 12.134) ---------- */
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134;
  const friezes = form.querySelectorAll(".contact-card__frieze");

  function createMotif() {
    const slot = document.createElement("span");
    slot.className = "contact-card__motif";
    const img = document.createElement("img");
    img.src = "assets/contact/motif.svg";
    img.width = 13.3071;
    img.height = 27.1345;
    img.alt = "";
    slot.append(img);
    return slot;
  }

  function fillFriezes() {
    friezes.forEach((frieze) => {
      const vertical = frieze.matches(".contact-card__frieze--left, .contact-card__frieze--right");
      const length = vertical ? frieze.clientHeight : frieze.clientWidth;
      // +2 : les bandeaux débordent légèrement aux angles, comme sur la maquette
      const count = Math.max(1, Math.ceil((length - MOTIF_SIZE) / MOTIF_STEP) + 2);
      if (frieze.childElementCount === count) return;
      frieze.replaceChildren(...Array.from({ length: count }, createMotif));
    });
  }

  fillFriezes();
  if ("ResizeObserver" in window) new ResizeObserver(fillFriezes).observe(form);
  else window.addEventListener("resize", fillFriezes);

  /* ---------- Prestation présélectionnée depuis une page prestation ---------- */
  // ex. contact.html?prestation=complements → « Compléments » (casse et accents ignorés)
  const normalize = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  const wanted = new URLSearchParams(window.location.search).get("prestation");
  if (wanted) {
    const option = Array.from(form.querySelectorAll("select[name='Prestation'] option"))
      .find((opt) => opt.value && normalize(opt.value) === normalize(wanted));
    if (option) option.selected = true;
  }

  /* ---------- Intro au chargement ---------- */
  if (window.gsap) {
    gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      const media = document.querySelector(".contact-hero__media");
      const mediaImg = media.querySelector("img");
      const navItems = document.querySelectorAll("[data-intro='nav'] .navbar__inner > *");
      const card = form;
      const cardBg = form.querySelector(".contact-card__bg");
      const frame = form.querySelector(".contact-card__wrap");
      const header = form.querySelectorAll(".contact-card__header > *");
      const fields = form.querySelectorAll(".contact-card__row, .contact-card__cell--message");
      const footer = form.querySelector(".contact-card__footer");
      const infos = document.querySelectorAll(".contact-hero__infos > *");
      const bandMotifs = document.querySelectorAll(".contact-hero .frieze-band__motif");

      gsap.set(navItems, { autoAlpha: 0, y: -10 });
      gsap.set(media, { autoAlpha: 0 });
      gsap.set(mediaImg, { scale: 1.12 });
      gsap.set(card, { y: 40 });
      gsap.set(cardBg, { autoAlpha: 0, scale: 0.96 });
      gsap.set(frame, { clipPath: "inset(0% 0% 100% 0%)" });
      gsap.set([...header, ...fields, footer], { autoAlpha: 0, y: 14, filter: "blur(6px)" });
      gsap.set(infos, { autoAlpha: 0, y: 12, filter: "blur(6px)" });
      gsap.set(bandMotifs, { autoAlpha: 0, scale: 0.4 });

      document.documentElement.classList.remove("is-loading");

      const intro = gsap.timeline({
        paused: true,
        defaults: { ease: "power3.out", duration: 0.9 },
      });

      intro
        .to(media, { autoAlpha: 1, duration: 1.2, ease: "power2.out" }, 0)
        .to(mediaImg, { scale: 1, duration: 2, ease: "power2.out" }, 0)
        .to(navItems, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06 }, 0.1)
        .to(card, { y: 0, duration: 1.2 }, 0.25)
        .to(cardBg, { autoAlpha: 1, scale: 1, duration: 1 }, 0.25)
        .to(frame, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "expo.inOut" }, 0.5)
        .to(header, { autoAlpha: 1, y: 0, filter: "blur(0px)", stagger: 0.1 }, 0.85)
        .to(fields, { autoAlpha: 1, y: 0, filter: "blur(0px)", stagger: 0.08 }, 1)
        .to(footer, { autoAlpha: 1, y: 0, filter: "blur(0px)" }, 1.2)
        .to(infos, { autoAlpha: 1, y: 0, filter: "blur(0px)", stagger: 0.06, duration: 0.8 }, 1.25)
        .to(bandMotifs, {
          autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out",
          stagger: { each: 0.004, from: "center" },
        }, 1.1);

      intro.eventCallback("onComplete", () => {
        gsap.set([card, cardBg, frame, ...header, ...fields, footer, ...infos], { clearProps: "all" });
      });

      // On attend les polices pour éviter un saut de mise en page pendant l’intro
      const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
      Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1200))]).then(() => intro.play());

      // Rechargement en milieu de page : intro terminée d’emblée
      if (window.scrollY > 10) intro.progress(1);

      return () => intro.kill();
    });
  }

  /* ---------- Envoi : ouvre la messagerie avec la demande pré-remplie ---------- */
  // Site statique : pas de serveur d’envoi. À remplacer par un service de formulaire si besoin.
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = `${data.get("Prénom")} ${data.get("Nom")}`.trim();
    const subject = `Demande de contact – ${data.get("Prestation")}`;
    const body = [
      data.get("Message"),
      "",
      "—",
      name,
      data.get("Email"),
    ].join("\n");
    window.location.href =
      `mailto:institut@laparenthese59114.fr?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
})();
