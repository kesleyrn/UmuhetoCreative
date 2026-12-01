/* ============================================================
   Umuheto Creative — shared behaviour
   Page transitions, scroll reveals, hero entrance, parallax,
   gallery filter + lightbox, nav, forms.
   ============================================================ */

(function () {
  "use strict";

  var doc = document;

  function ready(fn) {
    if (doc.readyState !== "loading") fn();
    else doc.addEventListener("DOMContentLoaded", fn);
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- html class helper ---------- */
  doc.documentElement.classList.remove("no-js");
  doc.documentElement.classList.add("js");

  ready(function () {

    var movedImagePrefix = "ISHEMA%20ALL%20PHOTOS/Umuheto_Creative/";
    var collectionImagePrefix = "Collection/Inyota/ISHEMA/Umuheto_Creative/";
    var galleryGrid = doc.getElementById("gallery-grid");
    var galleryManifest = doc.getElementById("gallery-images");
    if (galleryGrid && galleryManifest) {
      JSON.parse(galleryManifest.textContent).forEach(function (photo) {
        var imageUrl = "../Images/Collection/Garelly/" + encodeURIComponent(photo.image);
        var item = doc.createElement("button");
        var caption = doc.createElement("span");
        var title = doc.createElement("strong");
        var kind = doc.createElement("span");
        item.type = "button";
        item.className = "gallery-item";
        item.setAttribute("data-cat", "collaboration");
        item.setAttribute("data-title", photo.title);
        item.setAttribute("data-kind", photo.kind);
        item.setAttribute("data-image-url", imageUrl);
        item.setAttribute("aria-label", photo.title + ", " + photo.kind);
        item.setAttribute("data-lazy-background", "url('" + imageUrl + "')");
        caption.className = "gallery-item__cap";
        title.textContent = photo.title;
        kind.textContent = photo.kind;
        caption.appendChild(title);
        caption.appendChild(kind);
        item.appendChild(caption);
        galleryGrid.appendChild(item);
      });
    }

    doc.querySelectorAll('a[href*="category=hat"]').forEach(function (link) {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
    });

    var shopGrid = doc.querySelector("[data-shop-grid]");
    var recommendationSection = doc.getElementById("shop-recommendations");
    var recommendationGrid = recommendationSection && recommendationSection.querySelector("[data-shop-recommendations]");
    var requestedCategory = new URLSearchParams(window.location.search).get("category");
    var shopCategoryViews = {
      jacket: { title: "Jackets", recommendation: "shirt", recommendationTitle: "Recommended shirts" },
      shirt: { title: "Shirts", recommendation: "t-shirt", recommendationTitle: "Recommended T-shirts" },
      "t-shirt": { title: "T-shirts", recommendation: "shirt", recommendationTitle: "Recommended shirts" }
    };
    var shopCategoryView = shopCategoryViews[requestedCategory];
    if (shopGrid && recommendationSection && recommendationGrid && shopCategoryView) {
      var shopCards = Array.prototype.slice.call(shopGrid.querySelectorAll(":scope > .card"));
      shopCards.forEach(function (card) {
        var tag = card.querySelector(".card__tag");
        var category = tag ? tag.textContent.trim().toLowerCase() : "";
        card.hidden = category !== requestedCategory;
        if (category !== "jacket" && category !== "shirt" && category !== "t-shirt") return;
        card.setAttribute("data-shop-category", category);
        if (category === shopCategoryView.recommendation) {
          var recommendation = card.cloneNode(true);
          recommendation.hidden = false;
          recommendationGrid.appendChild(recommendation);
        }
      });

      var shopHeading = doc.querySelector("#shop-products .shop-intro h1");
      var recommendationHeading = recommendationSection.querySelector("h2");
      if (shopHeading) shopHeading.textContent = shopCategoryView.title;
      if (recommendationHeading) recommendationHeading.textContent = shopCategoryView.recommendationTitle;
      recommendationSection.hidden = recommendationGrid.children.length === 0;
    }

    doc.querySelectorAll("img[src], [data-lazy-background]").forEach(function (element) {
      var sourceAttribute = element.hasAttribute("src") ? "src" : "data-lazy-background";
      var source = element.getAttribute(sourceAttribute);
      if (source && source.indexOf(movedImagePrefix) !== -1) {
        element.setAttribute(sourceAttribute, source.replace(movedImagePrefix, collectionImagePrefix));
      }
    });

    doc.querySelectorAll("img[src]:not([loading])").forEach(function (image) {
      if (image.closest(".brand-lockup, .footer-wordmark")) return;
      if (image.classList.contains("page-hero__brand") ||
          (image.classList.contains("is-active") && image.closest(".page-hero__slides, [data-story-slideshow]"))) {
        image.loading = "eager";
        image.fetchPriority = "high";
      } else {
        image.loading = "lazy";
      }
    });

    function loadLazyBackground(element) {
      var backgroundImage = element.getAttribute("data-lazy-background");
      if (!backgroundImage) return Promise.resolve();
      if (element.backgroundLoadPromise) return element.backgroundLoadPromise;

      var match = backgroundImage.match(/url\((['"]?)(.*?)\1\)/);
      if (!match) {
        element.style.backgroundImage = backgroundImage;
        element.removeAttribute("data-lazy-background");
        element.setAttribute("data-background-loaded", "");
        return Promise.resolve();
      }

      element.backgroundLoadPromise = new Promise(function (resolve) {
        var image = new Image();
        function applyBackground() {
          element.style.backgroundImage = backgroundImage;
          element.removeAttribute("data-lazy-background");
          element.setAttribute("data-background-loaded", "");
          resolve();
        }
        image.onload = applyBackground;
        image.onerror = applyBackground;
        image.src = match[2];
      });
      return element.backgroundLoadPromise;
    }

    var lazyBackgrounds = doc.querySelectorAll(".hero__bg.is-active, .card__media.style-image-card, .feature__media, .gallery-item");
    if ("IntersectionObserver" in window) {
      var backgroundObserver = new IntersectionObserver(function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          loadLazyBackground(entry.target);
          observer.unobserve(entry.target);
        });
      }, { rootMargin: "250px 0px" });

      lazyBackgrounds.forEach(function (element) {
        var backgroundImage = element.getAttribute("data-lazy-background");
        if (!backgroundImage || backgroundImage === "none") return;
        element.style.backgroundImage = "none";
        backgroundObserver.observe(element);
      });
    } else {
      lazyBackgrounds.forEach(function (element) {
        loadLazyBackground(element);
      });
    }

    /* ============================================================
       VEIL — cinematic page-load entrance + crossfade between pages
       ============================================================ */
    var veil = doc.querySelector(".veil");
    var wasExit = sessionStorage.getItem("umuhetoVeil") === "exit";
    sessionStorage.removeItem("umuhetoVeil");

    function drawVeilLine() {
      var line = veil && veil.querySelector(".veil__line");
      if (line) {
        void line.offsetWidth;
        line.classList.add("is-drawn");
      }
    }

    function hideVeil(delay) {
      if (!veil) return;
      setTimeout(function () {
        veil.classList.remove("is-visible");
      }, delay || 0);
    }

    function veilIntro() {
      if (!veil) return;
      if (reduceMotion) return;
      veil.classList.add("is-visible");
      if (wasExit) {
        hideVeil(160); // quick crossfade continuation
      } else {
        drawVeilLine();
        hideVeil(1150);
      }
    }

    /* cover the page instantly during crossfades so nothing flashes */
    if (wasExit && veil && !reduceMotion) {
      veil.classList.add("is-visible");
      hideVeil(120);
    } else {
      setTimeout(veilIntro, 40);
    }

    setTimeout(veilIntro, 40);

    /* ============================================================
       HEADER — scroll state, mobile menu
       ============================================================ */
    var header = doc.querySelector(".site-header");
    var toggle = doc.querySelector(".nav-toggle");
    var menu = doc.querySelector(".mobile-menu");
    var body = doc.body;

    function onScroll() {
      var y = window.pageYOffset || 0;
      if (header) {
        header.classList.toggle("is-scrolled", y > 10);
        header.classList.toggle("is-min", y > 60);
      }
      if (progress) {
        var h = doc.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = "scaleX(" + (h > 0 ? y / h : 0) + ")";
      }
      if (heroMedia && !reduceMotion) {
        heroMedia.style.transform = "scale(1.12) translate3d(0," + y * 0.22 + "px,0)";
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (toggle && menu) {
      toggle.addEventListener("click", function () {
        var open = menu.classList.toggle("is-open");
        toggle.classList.toggle("is-open", open);
        body.classList.toggle("no-scroll", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) {
          menu.querySelectorAll(".mobile-menu__link").forEach(function (l, i) {
            l.style.transitionDelay = (120 + i * 70) + "ms";
          });
        } else {
          menu.querySelectorAll(".mobile-menu__link").forEach(function (l) {
            l.style.transitionDelay = "0ms";
          });
        }

      });
    }

    var dropdownItems = doc.querySelectorAll(".nav-item--dropdown");
    dropdownItems.forEach(function (item) {
      var link = item.querySelector(".nav-dropdown-toggle");
      if (!link) return;

      link.setAttribute("aria-haspopup", "true");
      link.setAttribute("aria-expanded", "false");

      link.addEventListener("click", function (event) {
        if (window.matchMedia("(min-width: 1025px)").matches) {
          event.preventDefault();
          var willOpen = !item.classList.contains("is-open");
          dropdownItems.forEach(function (other) {
            other.classList.remove("is-open");
            var otherLink = other.querySelector(".nav-dropdown-toggle");
            if (otherLink) otherLink.setAttribute("aria-expanded", "false");
          });
          item.classList.toggle("is-open", willOpen);
          link.setAttribute("aria-expanded", willOpen ? "true" : "false");
        }
      });
    });

    doc.addEventListener("click", function (event) {
      dropdownItems.forEach(function (item) {
        if (!item.contains(event.target)) {
          item.classList.remove("is-open");
          var link = item.querySelector(".nav-dropdown-toggle");
          if (link) link.setAttribute("aria-expanded", "false");
        }
      });
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        dropdownItems.forEach(function (item) {
          item.classList.remove("is-open");
          var link = item.querySelector(".nav-dropdown-toggle");
          if (link) link.setAttribute("aria-expanded", "false");
        });
      }
    });

    /* ============================================================
       REVEAL ON SCROLL — staggered fade + slide
       ============================================================ */
    var revealEls = doc.querySelectorAll("[data-reveal]");

    function staggerGroup(parent) {
      if (!parent) return;
      var kids = parent.querySelectorAll(":scope > [data-reveal]");
      kids.forEach(function (el, i) {
        el.style.transitionDelay = (i * 90) + "ms";
      });
    }

    var groups = doc.querySelectorAll("[data-reveal-group]");
    groups.forEach(staggerGroup);

    if ("IntersectionObserver" in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            entry.target.style.transitionDelay = "";
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

      revealEls.forEach(function (el) { io.observe(el); });

      /* process step rows use their own reveal */
      var stepObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            stepObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.2 });
      doc.querySelectorAll(".step").forEach(function (s) { stepObserver.observe(s); });
    } else {
      revealEls.forEach(function (el) { el.classList.add("is-in"); });
      doc.querySelectorAll(".step").forEach(function (s) { s.classList.add("is-in"); });
    }

    /* ============================================================
       HERO PARALLAX
       ============================================================ */
    var heroMedia = doc.querySelector(".hero__media");

    /* ============================================================
       HOME HERO SLIDESHOW
       ============================================================ */
    var heroSlides = doc.querySelectorAll(".hero__media .hero__bg");
    var heroSlideIndex = 0;

    if (heroSlides.length > 1 && !reduceMotion) {
      function advanceHero() {
        if (doc.visibilityState === "hidden") {
          setTimeout(advanceHero, 2000);
          return;
        }
        var nextIndex = (heroSlideIndex + 1) % heroSlides.length;
        loadLazyBackground(heroSlides[nextIndex]).then(function () {
        heroSlides[heroSlideIndex].classList.remove("is-active");
        heroSlides[heroSlideIndex].setAttribute("aria-hidden", "true");
        heroSlideIndex = nextIndex;
        heroSlides[heroSlideIndex].classList.add("is-active");
        heroSlides[heroSlideIndex].setAttribute("aria-hidden", "false");
          setTimeout(advanceHero, 2000);
        });
      }
      setTimeout(advanceHero, 2000);
    }

    /* ============================================================
       INTERIOR PAGE HERO SLIDESHOW
       ============================================================ */
    var pageHeroSlideshow = doc.querySelector("[data-page-hero-slideshow]");
    if (pageHeroSlideshow && !reduceMotion) {
      var pageHeroSlides = pageHeroSlideshow.querySelectorAll(".page-hero__slide");
      var pageHeroSlideIndex = 0;

      if (pageHeroSlides.length > 1) {
        setInterval(function () {
          if (doc.visibilityState === "hidden") return;
          pageHeroSlides[pageHeroSlideIndex].classList.remove("is-active");
          pageHeroSlideIndex = (pageHeroSlideIndex + 1) % pageHeroSlides.length;
          pageHeroSlides[pageHeroSlideIndex].classList.add("is-active");
        }, 2000);
      }
    }

    /* ============================================================
       ABOUT STORY SLIDESHOW
       ============================================================ */
    var storySlideshow = doc.querySelector("[data-story-slideshow]");
    if (storySlideshow && !reduceMotion) {
      var storySlides = storySlideshow.querySelectorAll(".about-story__slide");
      var storySlideIndex = 0;

      if (storySlides.length > 1) {
        setInterval(function () {
          if (doc.visibilityState === "hidden") return;
          storySlides[storySlideIndex].classList.remove("is-active");
          storySlides[storySlideIndex].setAttribute("aria-hidden", "true");
          storySlideIndex = (storySlideIndex + 1) % storySlides.length;
          storySlides[storySlideIndex].classList.add("is-active");
          storySlides[storySlideIndex].setAttribute("aria-hidden", "false");
        }, 2000);
      }
    }

    /* ============================================================
       SCROLL PROGRESS — a thin gold thread at the very top
       ============================================================ */
    var progress = doc.querySelector(".scroll-progress");
    if (progress) progress.style.transformOrigin = "0 50%";

    /* ============================================================
       COLLECTIONS / GALLERY FILTER
       ============================================================ */
    var filterBars = doc.querySelectorAll(".filter-bar");
    filterBars.forEach(function (bar) {
      var buttons = bar.querySelectorAll(".filter-btn");
      var grid = doc.getElementById(bar.getAttribute("data-target"));
      if (!grid) return;

      function filterTo(value) {
        var visible = [];
        grid.querySelectorAll(".card, .gallery-item").forEach(function (item) {
          if (value === "all") {
            item.classList.remove("is-hidden");
            item.classList.add("is-in");
            visible.push(item);
          } else {
            var cats = (item.getAttribute("data-cat") || "").split(" ");
            if (cats.indexOf(value) !== -1) {
              item.classList.remove("is-hidden");
              item.classList.add("is-in");
              visible.push(item);
            } else {
              item.classList.add("is-hidden");
              item.classList.remove("is-in");
            }
          }
        });
        grid.classList.add("is-filtering");
        visible.forEach(function (item, i) {
          item.style.setProperty("--fd", (i * 60) + "ms");
        });
        setTimeout(function () {
          grid.classList.remove("is-filtering");
          visible.forEach(function (item) {
            item.style.setProperty("--fd", "");
          });
        }, 700);
      }

      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          buttons.forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          filterTo(btn.getAttribute("data-filter"));
        });
      });
    });

    /* ============================================================
       LIGHTBOX
       ============================================================ */
    var lightbox = doc.querySelector(".lightbox");
    var items = Array.prototype.slice.call(doc.querySelectorAll(".gallery-item"))
      .filter(function (item) { return !item.closest("[hidden]"); });
    if (lightbox && items.length) {
      var stage = lightbox.querySelector(".lb-stage");
      var imgBox = lightbox.querySelector(".lb-img");
      var capTitle = lightbox.querySelector(".lb-cap strong");
      var capKind = lightbox.querySelector(".lb-cap span");
      var count = lightbox.querySelector(".lb-count");
      var idx = 0;

      function faceClass(item) {
        var face = item.querySelector(".face");
        return face ? face.className : "tone-paper";
      }
      function faceTitle(item) {
        var s = item.getAttribute("data-title") || "";
        return s;
      }
      function faceKind(item) {
        var s = item.getAttribute("data-kind") || "";
        return s;
      }

      function show(n) {
        idx = (n + items.length) % items.length;
        imgBox.className = "lb-img " + faceClass(items[idx]);
        var image = imgBox.querySelector("img");
        if (!image) {
          image = doc.createElement("img");
          imgBox.appendChild(image);
        }
        image.src = items[idx].getAttribute("data-image-url") || "";
        image.alt = faceTitle(items[idx]);
        capTitle.textContent = faceTitle(items[idx]);
        capKind.textContent = faceKind(items[idx]);
        count.textContent = (idx + 1) + " / " + items.length;
      }

      function open(n, item) {
        items = Array.prototype.slice.call(doc.querySelectorAll(".gallery-item"))
          .filter(function (el) { return !el.classList.contains("is-hidden") && !el.closest("[hidden]"); });
        idx = Math.max(items.indexOf(item), 0);
        show(idx);
        lightbox.classList.add("is-open");
        body.classList.add("no-scroll");
        stage.classList.add("is-switching");
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            stage.classList.remove("is-switching");
          });
        });
      }

      function close() {
        lightbox.classList.remove("is-open");
        body.classList.remove("no-scroll");
      }

      function jump(n) {
        stage.classList.add("is-switching");
        setTimeout(function () {
          show(n);
          stage.classList.remove("is-switching");
        }, 240);
      }

      items.forEach(function (item) {
        item.addEventListener("click", function () { open(0, item); });
      });

      lightbox.querySelector(".lb-close").addEventListener("click", close);
      lightbox.querySelector(".lb-btn--prev").addEventListener("click", function () { jump(idx - 1); });
      lightbox.querySelector(".lb-btn--next").addEventListener("click", function () { jump(idx + 1); });

      doc.addEventListener("keydown", function (e) {
        if (!lightbox.classList.contains("is-open")) return;
        if (e.key === "Escape") close();
        if (e.key === "ArrowLeft") jump(idx - 1);
        if (e.key === "ArrowRight") jump(idx + 1);
      });

      lightbox.addEventListener("click", function (e) {
        if (e.target === lightbox) close();
      });
    }

    /* ============================================================
       CONTACT FORM (MVP messaging)
       ============================================================ */
    var form = doc.querySelector("#contact-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var status = doc.querySelector("#form-status");
        var name = (form.querySelector("#name") && form.querySelector("#name").value.trim()) || "";
        var phone = (form.querySelector("#phone") && form.querySelector("#phone").value.trim()) || "";
        var interest = (form.querySelector("#interest") && form.querySelector("#interest").value) || "";
        var message = (form.querySelector("#message") && form.querySelector("#message").value.trim()) || "";
        var whatsappMessage = [
          "Hello UMUHETO Creative,",
          "",
          "Name: " + name,
          "Phone or WhatsApp: " + phone,
          "Interested in: " + interest,
          "Message: " + message
        ].join("\n");

        window.open(
          "https://wa.me/250799658607?text=" + encodeURIComponent(whatsappMessage),
          "_blank",
          "noopener,noreferrer"
        );
        if (status) {
          status.textContent =
            "Thank you" + (name ? ", " + name : "") +
            ". WhatsApp is opening with your message ready to send.";
          status.hidden = false;
          status.classList.remove("is-in");
          void status.offsetWidth;
          status.classList.add("is-in");
        }
        form.reset();
      });
    }

    /* ============================================================
       FOOTER YEAR
       ============================================================ */
    doc.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });

    /* ============================================================
       BACK TO TOP
       ============================================================ */
    doc.querySelectorAll(".back-top").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      });
    });
  });
})();