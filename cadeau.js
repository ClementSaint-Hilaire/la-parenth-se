/* ==========================================================================
   La Parenthèse — Page « Carte cadeau » (carte-cadeau.html)
   Formulaire en 4 étapes (montant, destinataire, envoi, message), récapitulatif
   mis à jour en direct et carte en 3D (rotation, retournement, reflets).
   La texture papier du verso est rendue à part : cadeau-papier.js.
   Complète main.js (frises pleine largeur, FAQ, menu, smooth scroll).
   Montants, bornes et quantité maximale se règlent dans le HTML (attributs
   value / min / max des champs) ; le reste dans SETTINGS ci-dessous.
   ========================================================================== */
(function () {
  const form = document.querySelector("[data-gift-form]");
  if (!form) return;

  const SETTINGS = {
    email: "institut@laparenthese59114.fr",
    validityMonths: 6,                      // la carte expire 6 mois après l’achat
    hours: { from: 8, to: 21, step: 30 },  // créneaux d’envoi proposés
    defaultHour: "09:00",                   // heure par défaut pour un envoi programmé
  };

  /* ---------- Éléments ---------- */
  const $ = (sel, root = form) => root.querySelector(sel);
  const $$ = (sel, root = form) => Array.from(root.querySelectorAll(sel));
  const outputs = (name) => $$(`[data-gift-out="${name}"]`, document);
  const setText = (name, text) => outputs(name).forEach((el) => { el.textContent = text; });

  const steps = $$("[data-gift-step]");
  const stepButtons = $$("[data-gift-goto]");
  const panels = $("[data-gift-panels]");
  const done = $("[data-gift-done]");
  const errorBox = $("[data-gift-error]");
  const nav = $("[data-gift-nav]");
  const prevBtn = $("[data-gift-prev]");
  const nextBtn = $("[data-gift-next]");
  const customRow = $("[data-gift-custom]");
  const qtyButtons = $$("[data-gift-qty]");

  const { montant_libre: customInput, quantite: qtyInput, email: emailInput,
    nom: nameInput, date: dateInput, heure: hourSelect, message: messageInput } = form.elements;

  const stack = document.querySelector("[data-gift-stack]");
  const qtyBadge = outputs("qty-badge")[0];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const animated = () => window.gsap && !reduceMotion.matches;

  let current = 0;  // étape affichée
  let reached = 0;  // étape la plus avancée déjà atteinte
  let isDone = false;

  /* ---------- Dates, heures, montants ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromISODate = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const addMonths = (date, n) => {
    const d = new Date(date.getFullYear(), date.getMonth() + n, date.getDate());
    if (d.getDate() !== date.getDate()) d.setDate(0); // 31 août + 6 mois → fin février
    return d;
  };
  const longDate = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  const frTime = (hhmm) => {
    const [h, m] = hhmm.split(":");
    return `${Number(h)} h ${m}`;
  };
  const number = (n) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
  const euros = (n) => `${number(n)} €`;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

  const qtyMin = () => Number(qtyInput.min) || 1;
  const qtyMax = () => Number(qtyInput.max) || 10;

  // Dernier jour d’envoi possible : la veille de l’expiration
  function setDateBounds() {
    const now = new Date();
    const last = addMonths(now, SETTINGS.validityMonths);
    last.setDate(last.getDate() - 1);
    dateInput.min = toISODate(now);
    dateInput.max = toISODate(last);
    if (!dateInput.value || dateInput.value < dateInput.min || dateInput.value > dateInput.max) {
      dateInput.value = dateInput.min;
    }
  }

  // « Maintenant » n’est proposé que pour un envoi le jour même
  function fillHours() {
    const now = new Date();
    const isToday = dateInput.value === toISODate(now);
    const previous = hourSelect.value;
    const { from, to, step } = SETTINGS.hours;
    const earliest = isToday ? now.getHours() * 60 + now.getMinutes() + 15 : 0;
    const options = isToday ? [["maintenant", "Maintenant"]] : [];

    for (let m = from * 60; m <= to * 60; m += step) {
      if (m < earliest) continue;
      const value = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
      options.push([value, frTime(value)]);
    }

    const values = options.map(([value]) => value);
    if (values.join() !== Array.from(hourSelect.options, (o) => o.value).join()) {
      hourSelect.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
    }

    if (values.includes(previous)) hourSelect.value = previous;
    else if (isToday) hourSelect.value = "maintenant";
    else hourSelect.value = values.includes(SETTINGS.defaultHour) ? SETTINGS.defaultHour : values[0];
  }

  /* ---------- Lecture du formulaire ---------- */
  function read() {
    const preset = form.elements.montant.value;
    const custom = preset === "autre";
    const amount = Number(custom ? customInput.value : preset);
    const now = new Date();
    const sendNow = !hourSelect.value || hourSelect.value === "maintenant";

    return {
      custom,
      amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
      qty: clamp(Math.round(Number(qtyInput.value)) || qtyMin(), qtyMin(), qtyMax()),
      self: form.elements.destinataire.value === "moi",
      email: emailInput.value.trim(),
      name: nameInput.value.trim(),
      date: dateInput.value ? fromISODate(dateInput.value) : now,
      isToday: dateInput.value === toISODate(now),
      hour: hourSelect.value,
      sendNow,
      message: messageInput.value.trim(),
      expiry: addMonths(now, SETTINGS.validityMonths),
    };
  }

  /* ---------- Récapitulatif, libellés, pile de cartes ---------- */
  function render() {
    const s = read();
    const total = s.amount * s.qty;

    setText("expiry", longDate(s.expiry));

    // Une carte de plus en éventail derrière la carte 3D par carte commandée (3 max)
    stack.dataset.qty = String(Math.min(s.qty, 3));
    qtyBadge.hidden = s.qty < 2;
    qtyBadge.textContent = `× ${s.qty}`;

    // Libellés selon le destinataire
    setText("label-email", s.self ? "Votre e-mail" : "E-mail du destinataire");
    setText("label-name", s.self ? "Votre nom" : "Nom du destinataire");
    setText("note-send", s.self
      ? "La carte vous est envoyée par e-mail."
      : `La carte est envoyée par e-mail à ${s.name || "votre proche"}.`);

    // Récapitulatif
    const perCard = s.amount ? euros(s.amount) : "montant à choisir";
    setText("recap-amount", s.qty > 1 ? `${s.qty} cartes de ${perCard}` : (s.amount ? perCard : "À choisir"));
    const who = s.self ? "Vous-même" : (s.name || "Votre proche");
    setText("recap-to", s.email ? `${who} · ${s.email}` : who);
    let send = "Dès la validation";
    if (!s.sendNow) send = `${s.isToday ? "Aujourd’hui" : `Le ${longDate(s.date)}`} à ${frTime(s.hour)}`;
    setText("recap-send", send);
    setText("total", s.amount ? euros(total) : "—");
    setText("total-detail", `${s.qty} carte${s.qty > 1 ? "s" : ""} de ${perCard}`);
    setText("count", `${messageInput.value.length} / ${messageInput.maxLength}`);

    // Champs
    customRow.hidden = !s.custom;
    qtyButtons.forEach((btn) => {
      const delta = Number(btn.dataset.giftQty);
      btn.disabled = delta < 0 ? s.qty <= qtyMin() : s.qty >= qtyMax();
    });

    updateNav(s);
  }

  function updateNav(s = read()) {
    const last = current === steps.length - 1;
    prevBtn.hidden = current === 0;
    nextBtn.textContent = last && s.amount ? `Valider · ${euros(s.amount * s.qty)}` : (last ? "Valider" : "Continuer");
    nav.hidden = isDone;

    stepButtons.forEach((btn, i) => {
      btn.disabled = isDone || i > reached;
      if (!isDone && i === current) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });
  }

  /* ---------- Validation ---------- */
  function clearError() {
    errorBox.hidden = true;
    errorBox.textContent = "";
    $$("[aria-invalid]").forEach((el) => {
      el.removeAttribute("aria-invalid");
      el.removeAttribute("aria-describedby");
      el.closest(".gift-field")?.classList.remove("is-invalid");
    });
  }

  function fail(input, message) {
    errorBox.id = errorBox.id || "gift-error";
    errorBox.textContent = message;
    errorBox.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", errorBox.id);
    input.closest(".gift-field")?.classList.add("is-invalid");
    input.focus({ preventScroll: true });
    return false;
  }

  function validateStep(index) {
    clearError();
    const s = read();

    if (index === 0) {
      const min = Number(customInput.min);
      const max = Number(customInput.max);
      if (s.custom && (!Number.isInteger(s.amount) || s.amount < min || s.amount > max)) {
        return fail(customInput, `Indiquez un montant en euros, entre ${min} et ${max} €.`);
      }
      qtyInput.value = s.qty;
    }

    if (index === 1) {
      if (!s.email) {
        return fail(emailInput, s.self ? "Indiquez votre adresse e-mail." : "Indiquez l’adresse e-mail du destinataire.");
      }
      if (!isEmail(s.email)) return fail(emailInput, "Cette adresse e-mail ne semble pas valide.");
    }

    if (index === 2) {
      if (!dateInput.value || dateInput.value < dateInput.min || dateInput.value > dateInput.max) {
        return fail(dateInput, `Choisissez une date d’envoi entre aujourd’hui et le ${longDate(fromISODate(dateInput.max))}.`);
      }
      fillHours(); // un créneau a pu passer entre-temps
    }

    return true;
  }

  /* ---------- Passage d’une étape à l’autre ---------- */
  let swapTl = null;

  function swap(fromEl, toEl, dir) {
    // Clic pendant une transition : on repart d’un état propre
    if (swapTl) {
      swapTl.kill();
      swapTl = null;
      [...steps, done].forEach((el) => { el.hidden = el !== fromEl; });
      gsap.set([...steps, done, panels], { clearProps: "opacity,visibility,transform,filter,height,overflow" });
    }

    const finish = () => {
      toEl.focus({ preventScroll: true });
      // Sur mobile, on remonte au début du formulaire s’il est sorti de l’écran
      const top = form.getBoundingClientRect().top;
      if (top < 0) {
        if (window.lenis) window.lenis.scrollTo(form, { offset: -88 });
        else window.scrollBy({ top: top - 88, behavior: animated() ? "smooth" : "auto" });
      }
    };

    if (!animated()) {
      fromEl.hidden = true;
      toEl.hidden = false;
      finish();
      return;
    }

    // Hauteurs de départ et d’arrivée, mesurées avant toute animation
    const h0 = panels.offsetHeight;
    fromEl.hidden = true;
    toEl.hidden = false;
    const h1 = panels.offsetHeight;
    toEl.hidden = true;
    fromEl.hidden = false;

    gsap.set(panels, { height: h0, overflow: "hidden" });

    swapTl = gsap.timeline({
      onComplete: () => {
        gsap.set(panels, { clearProps: "height,overflow" });
        swapTl = null;
      },
    });

    swapTl
      .to(fromEl, { autoAlpha: 0, x: -24 * dir, filter: "blur(4px)", duration: 0.22, ease: "power2.in" })
      .add(() => {
        fromEl.hidden = true;
        gsap.set(fromEl, { clearProps: "opacity,visibility,transform,filter" });
        toEl.hidden = false;
        finish();
      })
      .to(panels, { height: h1, duration: 0.45, ease: "power3.inOut" })
      .fromTo(toEl,
        { autoAlpha: 0, x: 24 * dir, filter: "blur(4px)" },
        { autoAlpha: 1, x: 0, filter: "blur(0px)", duration: 0.55, ease: "power3.out",
          clearProps: "opacity,visibility,transform,filter" }, "<0.08");
  }

  function goTo(index) {
    if (index === current || index < 0 || index >= steps.length) return;
    clearError();
    const dir = index > current ? 1 : -1;
    const from = steps[current];
    current = index;
    reached = Math.max(reached, index);
    updateNav();
    swap(from, steps[index], dir);
  }

  /* ---------- Envoi de la commande ----------
     Site statique : pas encore de paiement en ligne. Comme le formulaire de
     contact, la commande ouvre la messagerie avec le récapitulatif pré-rempli.
     Pour brancher un paiement (ex. Stripe Checkout), remplacer le contenu de
     cette fonction : `order` contient toutes les informations du formulaire. */
  function sendOrder(order) {
    const total = order.amount * order.qty;
    const lines = [
      "Bonjour,",
      "",
      "Je souhaite commander une carte cadeau :",
      "",
      `Montant : ${euros(order.amount)}`,
      `Quantité : ${order.qty}`,
      `Total : ${euros(total)}`,
      `Destinataire : ${order.self ? "pour moi-même" : "pour quelqu’un d’autre"}`,
      `E-mail du destinataire : ${order.email}`,
      order.name ? `Nom du destinataire : ${order.name}` : null,
      `Date d’envoi : ${longDate(order.date)}`,
      `Heure de livraison : ${order.sendNow ? "maintenant" : frTime(order.hour)}`,
      order.message ? `Message : ${order.message}` : null,
      "",
      `Carte valable jusqu’au ${longDate(order.expiry)} (6 mois après l’achat).`,
    ].filter((line) => line !== null);

    const subject = `Carte cadeau – ${euros(total)}`;
    window.location.href =
      `mailto:${SETTINGS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
  }

  function showDone() {
    const from = steps[current];
    isDone = true;
    form.classList.add("is-done");
    updateNav();
    swap(from, done, 1);
    card3d.celebrate();
  }

  function restart() {
    form.reset();
    isDone = false;
    form.classList.remove("is-done");
    reached = 0;
    const back = steps[0];
    current = 0;
    init();
    swap(done, back, -1);
  }

  /* ---------- Événements ---------- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isDone || !validateStep(current)) return;

    if (current < steps.length - 1) {
      goTo(current + 1);
      return;
    }

    // Dernière vérification de l’ensemble avant l’envoi
    for (let i = 0; i < steps.length - 1; i++) {
      if (!validateStep(i)) {
        const message = errorBox.textContent;
        goTo(i);
        errorBox.textContent = message;
        errorBox.hidden = false;
        return;
      }
    }

    sendOrder(read());
    showDone();
  });

  form.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid")) clearError();
    render();
  });

  form.addEventListener("change", (e) => {
    const field = e.target;
    if (field === dateInput) fillHours();
    if (field === qtyInput) qtyInput.value = read().qty;
    if (field.name === "montant" && field.value === "autre") {
      render();
      customInput.focus({ preventScroll: true });
    }
    if (field.name === "montant" || field.name === "destinataire") clearError();
    render();
  });

  qtyButtons.forEach((btn) => btn.addEventListener("click", () => {
    qtyInput.value = clamp(read().qty + Number(btn.dataset.giftQty), qtyMin(), qtyMax());
    render();
  }));

  prevBtn.addEventListener("click", () => goTo(current - 1));
  // Revenir en arrière est libre ; pour avancer, l’étape en cours doit être valide
  stepButtons.forEach((btn, i) => btn.addEventListener("click", () => {
    if (i > current && !validateStep(current)) return;
    goTo(i);
  }));
  $("[data-gift-restart]").addEventListener("click", restart);

  /* ---------- Initialisation (+ préremplissage : ?montant=80&pour=moi) ---------- */
  function init() {
    setDateBounds();
    fillHours();
    render();
  }

  const params = new URLSearchParams(window.location.search);
  const wantedAmount = params.get("montant");
  if (wantedAmount) {
    const radio = $$("input[name='montant']").find((r) => r.value === wantedAmount);
    if (radio) radio.checked = true;
    else if (Number(wantedAmount) > 0) {
      $("input[name='montant'][value='autre']").checked = true;
      customInput.value = wantedAmount;
    }
  }
  if (params.get("pour") === "moi") $("input[name='destinataire'][value='moi']").checked = true;

  // Sans JavaScript, toutes les étapes restent visibles : on n’affiche que la première
  steps.forEach((step, i) => { step.hidden = i !== 0; });
  init();

  /* ---------- Frise fine du cadre (même motif que la carte contact) ---------- */
  const MOTIF_SIZE = 27.134;
  const MOTIF_STEP = 12.134;
  const friezes = $$(".contact-card__frieze");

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
      const count = Math.max(1, Math.ceil((length - MOTIF_SIZE) / MOTIF_STEP) + 2);
      if (frieze.childElementCount === count) return;
      frieze.replaceChildren(...Array.from({ length: count }, createMotif));
    });
  }

  fillFriezes();
  if ("ResizeObserver" in window) new ResizeObserver(fillFriezes).observe(form);
  else window.addEventListener("resize", fillFriezes);

  /* ---------- Carte en 3D ----------
     Au repos, elle se balance doucement ; à la souris, elle s’incline vers le
     pointeur ; glissée, elle tourne sur elle-même puis se pose sur une face ;
     un clic (ou le bouton) la retourne. Les reflets suivent l’angle de la carte. */
  const card3d = (() => {
    const scene = document.querySelector("[data-gift-3d]");
    const cardEl = document.querySelector("[data-gift-card]");
    const shadow = document.querySelector("[data-gift-shadow]");
    const intro = { x: 0, y: 0 };
    if (!scene || !cardEl) return { intro, celebrate() {} };

    // Calques de lumière de chaque face. On n’anime que transform et opacity :
    // le navigateur les compose sans recalculer ni repeindre la carte à chaque image.
    const faces = $$("[data-gift-face]", document).map((el) => ({
      offset: el.dataset.giftFace === "back" ? 180 : 0,
      glare: el.querySelector(".gift-face__glare"),
      spot: el.querySelector(".gift-face__spot"),
      sheen: el.querySelector(".gift-face__sheen"),
      shade: el.querySelector(".gift-face__shade"),
      grainL: el.querySelector(".gift-face__grain--left"),
      grainR: el.querySelector(".gift-face__grain--right"),
    }));

    // N’écrit une propriété que si sa valeur a changé
    const written = new WeakMap();
    const put = (el, prop, value) => {
      if (!el) return;
      let cache = written.get(el);
      if (!cache) written.set(el, (cache = {}));
      if (cache[prop] === value) return;
      cache[prop] = value;
      el.style[prop] = value;
    };

    // Taille de la carte, pour déplacer les reflets en pixels
    let size = { w: cardEl.offsetWidth, h: cardEl.offsetHeight };
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => { size = { w: cardEl.offsetWidth, h: cardEl.offsetHeight }; }).observe(cardEl);
    }
    const small = window.matchMedia("(max-width: 767px)"); // brillance adoucie sur mobile

    // Cartes de dessous : copies du recto, créées seulement quand la quantité le demande
    const frontArt = cardEl.querySelector(".gift-face--front .gift-art");
    const qty = () => Number(stack?.dataset.qty) || 1;
    const extras = $$("[data-gift-extra]", document).map((el) => {
      const second = el.classList.contains("gift-3d__extra--2");
      return { el, need: second ? 3 : 2, z: second ? -8 : -4, built: false };
    });
    function syncExtras() {
      extras.forEach((x) => {
        if (x.built || qty() < x.need || !frontArt) return;
        x.el.append(frontArt.cloneNode(true));
        x.built = true;
      });
    }
    if (stack && "MutationObserver" in window) {
      new MutationObserver(syncExtras).observe(stack, { attributes: true, attributeFilter: ["data-qty"] });
    }
    syncExtras();

    // Verso (shader WebGPU de la texture papier) : préparé une fois la page posée,
    // ou dès qu’on approche la carte
    let backReady = false;
    function prepareBack() {
      if (backReady) return;
      backReady = true;
      cardEl.classList.add("is-back-ready");
      document.dispatchEvent(new CustomEvent("gift:back-ready"));
    }
    ["pointerenter", "pointerdown", "focus"].forEach((type) => scene.addEventListener(type, prepareBack, { once: true }));
    window.addEventListener("load", () => {
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
      setTimeout(() => idle(prepareBack, { timeout: 2000 }), 1500);
    }, { once: true });

    const hasGsap = Boolean(window.gsap);
    const st = {
      rotY: 0,              // angle de repos + retournements (multiples de 180 = une face à plat)
      lift: 0,              // 0 → 1 : la carte se soulève pendant un retournement
      tiltX: 0, tiltY: 0,   // inclinaison lissée
      aimX: 0, aimY: 0,     // inclinaison visée (pointeur)
      sway: 1,              // part du balancement de repos (s’efface au survol)
      hover: false,
      drag: null,
    };

    const rad = (deg) => (deg * Math.PI) / 180;
    const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180; // → ]-180, 180]
    const isBack = (angle) => Math.round(angle / 180) % 2 !== 0;
    const still = () => !hasGsap || reduceMotion.matches;

    function draw(time = 0) {
      const target = st.hover || st.drag ? 0 : 1;
      st.sway = still() ? 0 : st.sway + (target - st.sway) * 0.04;
      st.tiltX += (st.aimX - st.tiltX) * 0.1;
      st.tiltY += (st.aimY - st.tiltY) * 0.1;

      const rx = st.tiltX + (Math.sin(time * 0.42 + 1) * 4 + 2) * st.sway + intro.x;
      const ry = st.rotY + st.tiltY + Math.sin(time * 0.55) * 10 * st.sway + intro.y;
      put(cardEl, "transform", `translateZ(${(st.lift * 70).toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`);

      // Les cartes de dessous suivent l’inclinaison, pas les retournements
      const deck = `rotateX(${rx.toFixed(2)}deg) rotateY(${(ry - st.rotY).toFixed(2)}deg)`;
      extras.forEach((x) => {
        if (x.built && qty() >= x.need) put(x.el, "transform", `${deck} translateZ(${x.z}px)`);
      });

      // Lumière fixe, en haut à gauche : reflet et ombrage selon l’angle de chaque face
      const sx = Math.sin(rad(rx));
      const { w, h } = size;
      faces.forEach((f) => {
        const angle = wrap(ry - f.offset);
        const sy = Math.sin(rad(angle));
        const facing = Math.cos(rad(angle));
        if (facing <= 0) return; // face cachée
        const tilt = Math.min(1, (Math.abs(sy) + Math.abs(sx)) * 2.4);

        // Point d’éclairage sur la face, en fraction de largeur et de hauteur
        const lx = 0.38 - sy * 1.1;
        const ly = 0.3 - sx * 1.1;
        const toLight = `translate3d(${((lx - 0.5) * w).toFixed(1)}px, ${((ly - 0.5) * h).toFixed(1)}px, 0)`;
        put(f.glare, "transform", toLight);
        put(f.glare, "opacity", (0.45 + tilt * 0.4).toFixed(2));

        // Brillance du recto imprimé (le verso, en Canson mat, n’a pas de reflet)
        if (f.spot) {
          const shine = (Math.min(0.7, 0.38 + tilt * 0.42) * (small.matches ? 0.8 : 1)).toFixed(2);
          put(f.spot, "transform", toLight);
          put(f.spot, "opacity", shine);
          put(f.sheen, "transform", `translate3d(${(w * (3.6 * sy - 0.8 * sx)).toFixed(1)}px, 0, 0)`);
          put(f.sheen, "opacity", shine);
        }

        // Grain du Canson : éclairé de gauche ou de droite selon l’angle
        if (f.grainL) {
          const left = clamp(0.5 - sy * 1.8, 0, 1);
          put(f.grainL, "opacity", left.toFixed(2));
          put(f.grainR, "opacity", (1 - left).toFixed(2));
        }

        put(f.shade, "opacity", ((1 - facing) * 0.45).toFixed(2));
      });

      if (shadow) {
        const cy = Math.abs(Math.cos(rad(ry)));
        put(shadow, "transform", `translateX(${(-Math.sin(rad(ry)) * 14).toFixed(1)}px) scaleX(${(0.45 + 0.55 * cy).toFixed(3)})`);
        put(shadow, "opacity", (0.9 - st.lift * 0.45).toFixed(2));
      }
    }

    // Lecteurs d’écran : la carte annonce la face visible
    const LABELS = {
      front: scene.getAttribute("aria-label"),
      back: "Carte cadeau La Parenthèse, verso : « Carte Cadeau, Et si vous preniez un moment pour vous ? » et un QR code. Activer pour la retourner.",
    };
    function setSide(angle) {
      scene.setAttribute("aria-label", isBack(angle) ? LABELS.back : LABELS.front);
    }

    function turnTo(angle, { duration = 1.1, lift = true } = {}) {
      setSide(angle);
      if (still()) {
        st.rotY = angle;
        draw();
        return;
      }
      gsap.killTweensOf(st, "rotY,lift");
      gsap.to(st, { rotY: angle, duration, ease: "power3.inOut" });
      if (lift) gsap.to(st, { lift: 1, duration: duration / 2, ease: "power2.out", yoyo: true, repeat: 1 });
    }

    const flip = () => turnTo(Math.round(st.rotY / 180) * 180 + 180);

    /* Survol : la carte se tourne vers le pointeur */
    scene.addEventListener("pointermove", (e) => {
      if (st.drag) return onDrag(e);
      if (e.pointerType !== "mouse" || still()) return;
      const r = scene.getBoundingClientRect();
      st.hover = true;
      st.aimY = (clamp((e.clientX - r.left) / r.width, 0, 1) - 0.5) * 28;
      st.aimX = -(clamp((e.clientY - r.top) / r.height, 0, 1) - 0.5) * 22;
    });
    scene.addEventListener("pointerleave", () => {
      st.hover = false;
      st.aimX = 0;
      st.aimY = 0;
    });

    /* Glisser : la carte tourne avec le doigt ou la souris, puis se pose sur une face */
    scene.addEventListener("dragstart", (e) => e.preventDefault()); // pas de glisser-déposer d’image
    scene.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      st.drag = { x: e.clientX, y: e.clientY, from: st.rotY, last: e.clientX, time: performance.now(), speed: 0, moved: false };
    });

    function onDrag(e) {
      const d = st.drag;
      const dx = e.clientX - d.x;
      if (!d.moved) {
        if (Math.abs(dx) < 6 || still()) return;
        d.moved = true;
        scene.setPointerCapture?.(e.pointerId);
        scene.classList.add("is-dragging");
        gsap.killTweensOf(st, "rotY");
      }
      const now = performance.now();
      d.speed = (e.clientX - d.last) / Math.max(1, now - d.time); // px/ms
      d.last = e.clientX;
      d.time = now;
      st.rotY = d.from + dx * 0.6;
      st.aimX = clamp(-(e.clientY - d.y) * 0.12, -14, 14);
    }

    function endDrag() {
      const d = st.drag;
      st.drag = null;
      scene.classList.remove("is-dragging");
      if (!d) return;
      if (!d.moved) return flip(); // simple clic ou tape : on retourne la carte
      st.aimX = 0;
      // L’élan prolonge le geste, puis la carte se pose sur la face la plus proche
      const projected = st.rotY + clamp(d.speed, -3, 3) * 160;
      turnTo(Math.round(projected / 180) * 180, { duration: 1, lift: false });
    }

    scene.addEventListener("pointerup", endDrag);
    // La page a pris la main (défilement au doigt) : pas de retournement
    scene.addEventListener("pointercancel", () => {
      if (st.drag && !st.drag.moved) st.drag = null;
      else endDrag();
    });
    // Bouton relâché hors de la carte avant d’avoir glissé
    window.addEventListener("pointerup", () => {
      if (st.drag && !st.drag.moved) st.drag = null;
    });
    // Clavier : Entrée ou Espace retourne la carte
    scene.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      flip();
    });

    /* Boucle d’animation, seulement quand la carte est à l’écran */
    if (hasGsap) {
      const tick = () => draw(gsap.ticker.time);
      let running = false;
      const run = (on) => {
        if (on === running) return;
        running = on;
        if (on) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      };
      const update = (visible) => run(visible && !reduceMotion.matches);
      let visible = true;
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          update(visible);
        }).observe(scene);
      }
      reduceMotion.addEventListener?.("change", () => {
        update(visible);
        draw();
      });
      update(visible);
    }
    draw();

    return {
      intro,
      // Commande validée : un tour complet de la carte
      celebrate() {
        if (still()) return;
        turnTo(Math.round(st.rotY / 180) * 180 + 360, { duration: 1.8 });
      },
    };
  })();

  if (!window.gsap) return;

  /* ---------- Intro au chargement ---------- */
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const navItems = document.querySelectorAll("[data-intro='nav'] .navbar__inner > *");
    const badge = document.querySelectorAll(".gift__head [data-intro='badge']");
    const words = document.querySelectorAll(".gift__title .word");
    const lead = document.querySelectorAll(".gift__head [data-intro='lead']");
    const preview = document.querySelector("[data-intro='preview']");
    const recapRows = document.querySelectorAll(".gift-recap__row");
    const cardBg = form.querySelector(".contact-card__bg");
    const frame = form.querySelector(".contact-card__wrap");
    const inner = form.querySelectorAll(".gift-form__header > *, .gift-steps, .gift-step:not([hidden]) > .gift-grid, .gift-form__nav");

    gsap.set(navItems, { autoAlpha: 0, y: -10 });
    if (badge.length) gsap.set(badge, { autoAlpha: 0, y: 12, filter: "blur(6px)" });
    gsap.set(words, { autoAlpha: 0, yPercent: 40, filter: "blur(12px)" });
    if (lead.length) gsap.set(lead, { autoAlpha: 0, y: 16, filter: "blur(6px)" });
    gsap.set(stack, { autoAlpha: 0, y: 64 });
    card3d.intro.y = -55;
    card3d.intro.x = 22;
    gsap.set(recapRows, { autoAlpha: 0, y: 12 });
    gsap.set(form, { y: 40 });
    gsap.set(cardBg, { autoAlpha: 0, scale: 0.96 });
    gsap.set(frame, { clipPath: "inset(0% 0% 100% 0%)" });
    gsap.set(inner, { autoAlpha: 0, y: 14, filter: "blur(6px)" });

    document.documentElement.classList.remove("is-loading");

    const intro = gsap.timeline({ paused: true, defaults: { ease: "power3.out", duration: 0.9 } });

    intro
      .to(navItems, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06 }, 0)
      .to(words, { autoAlpha: 1, yPercent: 0, filter: "blur(0px)", duration: 1, stagger: 0.045 }, 0.2)
      .to(stack, { autoAlpha: 1, y: 0, duration: 1.3 }, 0.6)
      .to(card3d.intro, { x: 0, y: 0, duration: 2.2, ease: "expo.out" }, 0.6)
      .to(recapRows, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.7 }, 1)
      .to(form, { y: 0, duration: 1.2 }, 0.7)
      .to(cardBg, { autoAlpha: 1, scale: 1, duration: 1 }, 0.7)
      .to(frame, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "expo.inOut" }, 0.9)
      .to(inner, { autoAlpha: 1, y: 0, filter: "blur(0px)", stagger: 0.07 }, 1.2);

    // Surtitre et chapô : seulement s’ils sont présents dans la page
    if (badge.length) intro.to(badge, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.8 }, 0.1);
    if (lead.length) intro.to(lead, { autoAlpha: 1, y: 0, filter: "blur(0px)" }, 0.5);

    intro.eventCallback("onComplete", () => {
      const settled = [...badge, ...words, ...lead, stack, ...recapRows, form, cardBg, frame, ...inner].filter(Boolean);
      gsap.set(settled, { clearProps: "opacity,visibility,transform,filter,clipPath" });
    });

    // On attend les polices pour éviter un saut de mise en page pendant l’intro
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1200))]).then(() => intro.play());

    // Rechargement en milieu de page : intro terminée d’emblée
    if (window.scrollY > 10) intro.progress(1);

    return () => intro.kill();
  });
})();
