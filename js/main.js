/* MAISON 54 — interactions */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  /* ---------- Menu mobile ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("menu");
  var label = toggle.querySelector(".visually-hidden");

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    label.textContent = open ? "Fermer le menu" : "Ouvrir le menu";
  }
  toggle.addEventListener("click", function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });

  /* ---------- Menu fixe : caché en descendant, visible en remontant ---------- */
  (function () {
    var bar = document.querySelector(".hero__bar");
    var lastY = window.pageYOffset, ticking = false;
    function update() {
      ticking = false;
      var y = Math.max(0, window.pageYOffset);
      var open = document.body.classList.contains("menu-open");
      /* transparent seulement tout en haut de la page ; ensuite barre beige, texte et logo foncés */
      bar.classList.toggle("is-solid", y > 10);
      var dy = y - lastY;
      if (open || y <= 10 || bar.contains(document.activeElement)) {
        bar.classList.remove("is-hidden");
      } else if (Math.abs(dy) > 6) {
        bar.classList.toggle("is-hidden", dy > 0);
      } else { return; }
      lastY = y;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", update);
    bar.addEventListener("focusin", function () { bar.classList.remove("is-hidden"); });
    update();
  })();

  /* ---------- Ouverture de la page ---------- */
  var heroImg = document.querySelector(".hero__bg");
  function start() {
    requestAnimationFrame(function () {
      void document.documentElement.offsetWidth; /* fige l'état de départ pour que la transition se joue */
      document.documentElement.classList.add("is-loaded", "hero-in");
    });
  }
  if (heroImg.complete) { start(); }
  else { heroImg.addEventListener("load", start); heroImg.addEventListener("error", start); setTimeout(start, 1500); }

  /* L'ouverture rejoue quand on remonte tout en haut de la page, sans avoir à recharger */
  if ("IntersectionObserver" in window) {
    var heroEl = document.querySelector(".hero"), root = document.documentElement;
    new IntersectionObserver(function (entries) {
      var e = entries[entries.length - 1];
      if (!e.isIntersecting) { root.classList.remove("hero-in"); }
      else if (root.classList.contains("is-loaded") && !root.classList.contains("hero-in")) {
        void root.offsetWidth;
        root.classList.add("hero-in");
      }
    }).observe(heroEl);
  }

  /* ---------- Menu : texte « roulant » au survol ---------- */
  document.querySelectorAll(".nav a").forEach(function (a) {
    var label = a.textContent.trim();
    a.classList.add("roll");
    a.innerHTML = '<span class="vp"><span class="ct"><span></span><span aria-hidden="true"></span></span></span>';
    var spans = a.querySelectorAll(".ct > span");
    spans[0].textContent = label;
    spans[1].textContent = label;
  });

  /* ---------- Apparition au défilement ---------- */
  var items = document.querySelectorAll(".reveal, .wipe, .title");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        /* l'animation se joue à chaque entrée dans l'écran : on la réarme quand l'élément en est sorti */
        if (entry.isIntersecting && entry.intersectionRatio >= 0.08) entry.target.classList.add("is-visible");
        else if (!entry.isIntersecting) entry.target.classList.remove("is-visible");
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: [0, 0.08] });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Parallaxe (photo d'accueil + grandes images) ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    var hero = document.querySelector(".hero");
    var plx = Array.prototype.slice.call(document.querySelectorAll(".plx img"));
    var ticking = false;
    var onScroll = function () {
      var y = window.pageYOffset, vh = window.innerHeight;
      if (y <= hero.offsetHeight) heroImg.style.transform = "translate3d(0," + (y * 0.4).toFixed(1) + "px,0)";
      plx.forEach(function (img) {
        var r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var prog = (r.top + r.height / 2 - vh / 2) / vh; /* -1 … 1 */
        img.style.translate = "0 " + (prog * -4).toFixed(2) + "%";
      });
      ticking = false;
    };
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();
  }

  /* ---------- « Nos espaces » + galerie ----------
     Adaptation de l'animation « All Work » :
       1. les photos du collage dérivent à des vitesses différentes (parallaxe, ordinateur) ;
       2. la première photo de la galerie s'ouvre au centre de son emplacement (à gauche, taille de la
          maquette) avec un effet de zoom arrière, pendant que les photos du collage passent en fond
          (opacité 1 → 0,1) et s'écartent ;
       3. ensuite photos et textes restent en place : chaque photo remplace la précédente ;
       4. parallaxe à la souris sur ordinateur.
     Aucune bibliothèque : tout est calculé ici, avec un lissage équivalent à « scrub ». */
  (function () {
    var gal = document.querySelector(".gallery");
    var sec = document.getElementById("espaces");
    if (!gal || !sec) return;

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ruler = gal.querySelector(".gallery__ruler");
    var media = gal.querySelector(".gallery__media");
    var slides = Array.prototype.slice.call(gal.querySelectorAll(".gallery__slide"));
    var texts = Array.prototype.slice.call(gal.querySelectorAll(".gallery__text"));
    var slide0 = slides[0], slide0Img = slide0.querySelector("img");
    var N = slides.length;
    var title = sec.querySelector(".title");
    var items = Array.prototype.slice.call(sec.querySelectorAll(".collage li")).map(function (li) {
      return { el: li, img: li.querySelector("img"), size: li.dataset.size, cx: 0, tx: 0, ty: 0 };
    });

    var DRIFT = { small: 0.08, medium: 0.05, large: 0 };   /* parallaxe au scroll (part de la hauteur d'écran) */
    var AMP = { large: 4, medium: 3, small: 2.5 };           /* parallaxe souris (% de la photo) */
    var mqTouch = window.matchMedia("(max-width: 767px), (hover: none)");
    var mqMouse = window.matchMedia("(hover: hover) and (min-width: 768px)");
    var mqGrid = window.matchMedia("(max-width: 1100px)");   /* collage en grille alignée : pas de dérive verticale */
    var mqPin = window.matchMedia("(min-width: 1101px) and (min-height: 561px)");   /* scène épinglée */
    var W = 0, H = 0, cur = 0, target = 0, raf = 0, visible = false, idx = -1;
    var mouse = { tx: 0, ty: 0, x: 0, y: 0 };

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function lerp(a, b, t) { return a + (b - a) * t; }

    function measure() {
      W = document.documentElement.clientWidth; H = ruler.offsetHeight;   /* hauteur d'écran stable (svh) */
      gal.style.setProperty("--sec-h", sec.offsetHeight + "px");
      var rects = items.map(function (it) { return it.el.getBoundingClientRect(); });
      items.forEach(function (it, i) { it.cx = rects[i].left + rects[i].width / 2 - it.tx; });
    }

    function setIndex(next) {
      if (next === idx) return;
      idx = next;
      slides.forEach(function (el, k) { el.classList.toggle("is-on", k <= idx); });
      texts.forEach(function (el, k) {
        el.classList.toggle("is-on", k === idx);
        el.classList.toggle("is-past", k < idx);
      });
    }

    function frame() {
      raf = 0;
      var L = 0.8 * H, S = 0.65 * H;                       /* durée de l'ouverture / d'une photo */
      target = -gal.getBoundingClientRect().top;
      cur += (target - cur) * 0.14;                        /* lissage (« scrub ») */
      if (reduce || Math.abs(target - cur) < 0.5) cur = target;
      var g = reduce ? 1 : clamp(cur / L, 0, 1);           /* ouverture de la première photo */
      var touch = mqTouch.matches;

      /* 1. première photo : fenêtre qui s'ouvre au centre de son emplacement, avec zoom arrière */
      gal.classList.toggle("is-growing", g < 1);
      if (g < 1) {
        var w0 = slide0.offsetWidth, h0 = slide0.offsetHeight;
        var ww = w0 * 0.3, wh = Math.min(ww * 1.3, h0 * 0.8);
        slide0.style.clipPath = "inset(" + ((h0 - lerp(wh, h0, g)) / 2).toFixed(1) + "px " + ((w0 - lerp(ww, w0, g)) / 2).toFixed(1) + "px)";
        slide0.style.opacity = clamp(g / 0.06, 0, 1).toFixed(3);
        slide0Img.style.scale = lerp(1.45, 1, g).toFixed(4);
        texts[0].style.opacity = clamp((g - 0.6) / 0.4, 0, 1).toFixed(3);
      } else {
        slide0.style.clipPath = ""; slide0.style.opacity = ""; slide0Img.style.scale = ""; texts[0].style.opacity = "";
      }
      gal.style.setProperty("--bga", clamp((g - 0.5) / 0.5, 0, 1).toFixed(2));   /* fond du bandeau photo (mobile) */

      /* 2. photo affichée : chaque photo remplace la précédente, à la même place */
      var next = 0;
      if (g >= 1) {
        if (mqPin.matches) {
          next = clamp(Math.floor((cur - L) / S), 0, N - 1);
        } else {                                           /* texte qui défile sous la photo collée en haut */
          var mb = media.getBoundingClientRect().bottom, line = mb + (H - mb) * 0.35;
          var tops = texts.map(function (t) { return t.getBoundingClientRect().top; });
          tops.forEach(function (top, k) { if (top <= line) next = k; });
        }
      }
      setIndex(next);

      /* 3. photos du collage : parallaxe + passage en fond + écartement */
      var moving = false;
      if (!reduce) {
        var op = lerp(1, 0.1, clamp(g / (touch ? 0.1 : 0.4), 0, 1));
        var spread = touch ? 0 : clamp(g / 0.5, 0, 1) * Math.min(320, W * 0.16);
        var rects = items.map(function (it) { return it.el.getBoundingClientRect(); });   /* lectures groupées */
        items.forEach(function (it, i) {
          var r = rects[i], k = (mqGrid.matches ? 0 : DRIFT[it.size]) * H, top0 = r.top - it.ty;
          var t = clamp((H + k - top0) / (H + r.height + 2 * k), 0, 1);
          it.ty = lerp(-k, k, t);
          it.tx = touch ? 0 : (it.cx < W / 2 ? -spread : spread);
          it.el.style.translate = it.tx.toFixed(1) + "px " + it.ty.toFixed(1) + "px";
          it.el.style.opacity = op.toFixed(3);
        });
        if (title) title.style.opacity = (1 - clamp(g / 0.35, 0, 1)).toFixed(3);

        /* 4. parallaxe à la souris */
        if (mqMouse.matches && visible) {
          mouse.x += (mouse.tx - mouse.x) * 0.09; mouse.y += (mouse.ty - mouse.y) * 0.09;
          moving = Math.abs(mouse.tx - mouse.x) > 0.001 || Math.abs(mouse.ty - mouse.y) > 0.001;
          items.forEach(function (it) {
            var a = AMP[it.size] || 0;
            it.img.style.translate = (a * mouse.x).toFixed(2) + "% " + (a * mouse.y).toFixed(2) + "%";
          });
        }
      }
      if (target !== cur || moving) request();
    }
    function request() { if (!raf) raf = requestAnimationFrame(frame); }

    window.addEventListener("scroll", request, { passive: true });
    if (!reduce) {
      window.addEventListener("mousemove", function (ev) {
        mouse.tx = 1 - 2 * ev.clientX / window.innerWidth;
        mouse.ty = 1 - 2 * ev.clientY / window.innerHeight;
        if (visible) request();
      }, { passive: true });
    }
    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { measure(); request(); }, 150); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { measure(); request(); }).observe(sec);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; request(); }).observe(sec);
    } else { visible = true; }

    measure();
    cur = -gal.getBoundingClientRect().top;
    request();
  })();

  /* ---------- Visionneuse « Nos espaces » ---------- */
  var dialog = document.querySelector(".lightbox");
  var big = dialog.querySelector("img");
  var thumbs = Array.prototype.slice.call(document.querySelectorAll(".collage .zoom img"));
  var current = 0;

  function show(i) {
    current = (i + thumbs.length) % thumbs.length;
    big.src = thumbs[current].currentSrc || thumbs[current].src;
    big.alt = thumbs[current].alt;
  }
  if (typeof dialog.showModal === "function") {
    thumbs.forEach(function (img, i) {
      img.parentElement.addEventListener("click", function () { show(i); dialog.showModal(); });
    });
    dialog.querySelector(".lightbox__prev").addEventListener("click", function () { show(current - 1); });
    dialog.querySelector(".lightbox__next").addEventListener("click", function () { show(current + 1); });
    dialog.querySelector(".lightbox__close").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
  }

  /* ---------- Localisation : défilement horizontal (ordinateur) ----------
     La carte glisse par-dessus le titre, puis la liste des stations arrive. */
  (function () {
    var sec = document.querySelector(".loc");
    if (!sec) return;
    var track = sec.querySelector(".loc__track"), sticky = sec.querySelector(".loc__sticky");
    var row = sec.querySelector(".loc__row"), rowEl = sec.querySelector(".loc__row-el");
    var heading = sec.querySelector(".loc__heading"), overlay = sec.querySelector(".loc__overlay");
    var empty = sec.querySelector(".loc__card--empty"), stations = sec.querySelector(".stations");
    var mq = window.matchMedia("(min-width: 1101px) and (min-height: 561px) and (prefers-reduced-motion: no-preference)");
    var clamp = function (v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, v)); };
    var range = function (p, a, b) { return clamp((p - a) / (b - a)); };
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

    function update() {
      if (!sec.classList.contains("is-scene")) return;
      var r = track.getBoundingClientRect();
      var H = sticky.offsetHeight;
      var anim = Math.max(1, r.height - 2 * H);                  /* défilement réservé à l'animation */
      var p = clamp(-r.top / anim);
      var cover = clamp((-r.top - anim) / H);                    /* « Nos espaces » monte par-dessus : 0 → 1 */
      var slide = ease(range(p, 0, 0.65));                       /* la carte glisse sur 65 % de l'animation */
      row.style.transform = "translate3d(" + (-empty.offsetWidth * slide).toFixed(1) + "px,0,0)";
      heading.style.transform = "scale(" + (1 - 0.05 * slide).toFixed(4) + ")";
      heading.style.opacity = (1 - 0.6 * slide).toFixed(3);
      rowEl.style.transform = "translate3d(0," + (-40 * cover).toFixed(1) + "px,0)";
      overlay.style.opacity = cover.toFixed(3);                  /* assombrissement quand le calque suivant arrive */
    }
    function apply() {
      sec.classList.toggle("is-scene", mq.matches);
      if (!mq.matches) [row, rowEl, heading, overlay].forEach(function (el) { el.removeAttribute("style"); });
      update();
    }
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); }
    }, { passive: true });
    window.addEventListener("resize", update);
    if (mq.addEventListener) mq.addEventListener("change", apply); else mq.addListener(apply);
    apply();

    /* apparition de la liste, ligne par ligne */
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.intersectionRatio >= 0.4) stations.classList.add("is-in");
          else if (!e.isIntersecting) stations.classList.remove("is-in");
        });
      }, { threshold: [0, 0.4] });
      io.observe(stations);
    } else { stations.classList.add("is-in"); }
  })();

  /* ---------- Pied de page : grand texte animé + formulaire ---------- */
  (function () {
    var year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    var big = document.querySelector(".footer__bigtext");
    if (big) {
      var letters = document.createElement("span");
      letters.className = "footer__letters";
      Array.prototype.forEach.call(big.getAttribute("data-text"), function (ch, i) {
        var wrap = document.createElement("span");
        wrap.className = "footer__letter-wrap";
        var l = document.createElement("span");
        l.className = "footer__letter";
        l.style.setProperty("--i", i);
        l.textContent = ch === " " ? "\u00A0" : ch;
        wrap.appendChild(l);
        letters.appendChild(wrap);
      });
      big.appendChild(letters);

      /* La taille de police est ajustée pour que le mot remplisse toute la largeur, quel que soit l'écran */
      var fit = function () {
        big.style.fontSize = "100px";
        var w = letters.getBoundingClientRect().width;
        if (w) big.style.fontSize = Math.floor(100 * big.clientWidth / w * 10) / 10 + "px";
      };
      fit();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      window.addEventListener("load", fit);
      var t;
      window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fit, 100); });

      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.intersectionRatio >= 0.2) big.classList.add("is-visible");
            else if (!e.isIntersecting) big.classList.remove("is-visible");
          });
        }, { threshold: [0, 0.2] });
        io.observe(big);
      } else {
        big.classList.add("is-visible");
      }
    }

    /* Formulaire « Prendre contact » : renseignez l'adresse de réception ci-dessous.
       Tant qu'elle est vide, le formulaire n'envoie rien et le dit à la personne. */
    var CONTACT_EMAIL = "";
    var form = document.querySelector(".footer__form");
    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var status = form.querySelector(".footer__status");
        var input = form.querySelector("input");
        if (!input.value || !input.checkValidity()) {
          status.textContent = "Merci de saisir une adresse e-mail valide.";
          input.focus();
          return;
        }
        if (!CONTACT_EMAIL) {
          status.textContent = "Le formulaire n’est pas encore connecté. Merci de revenir bientôt.";
          return;
        }
        window.location.href = "mailto:" + CONTACT_EMAIL +
          "?subject=" + encodeURIComponent("Demande d’information – Maison 54") +
          "&body=" + encodeURIComponent("Bonjour,\n\nMerci de me recontacter à : " + input.value);
        status.textContent = "Votre application de messagerie s’ouvre pour finaliser l’envoi.";
      });
    }
  })();
})();
