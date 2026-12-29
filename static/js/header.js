(function () {
  var header = document.getElementById("site-header");
  var inner = header && header.querySelector(".site-header-inner");
  var spacer = document.getElementById("header-spacer");
  var nav = header && header.querySelector(".site-nav");
  var nameFirst = header && header.querySelector(".name-first");
  var nameLast = header && header.querySelector(".name-last");
  var writingItem = header && header.querySelector(".writing-item");
  var writingToggle = header && header.querySelector(".writing-toggle");
  var writingMenu = header && header.querySelector(".writing-menu");
  if (!header || !inner || !spacer || !nav) {
    return;
  }

  var MORPH_RANGE = 90;
  var reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  var from = { h: 0, navX: 0, navY: 0, lastW: 0 };
  var to = { h: 0, navX: 0, navY: 0 };
  var navRowH = 0;
  var measured = false;
  var ticking = false;
  var lastP = -1;
  var selectedSection = "";
  var pageType = document.body.getAttribute("data-page") || "";
  var isHome = pageType === "home";
  var sectionIds = ["projects", "activity", "experience"];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function isMobile() {
    return window.innerWidth <= 800;
  }

  function metrics() {
    var w = window.innerWidth;
    if (w <= 570) {
      return {
        avatar0: 50,
        avatar1: 26,
        name0: 25,
        name1: 15,
        namePad0: 15,
        namePad1: 8,
        padTop0: 20,
        padTop1: 8,
        padBot0: 0,
        padBot1: 0,
        navGap0: 22,
        navGap1: 22
      };
    }
    if (w <= 800) {
      return {
        avatar0: 50,
        avatar1: 28,
        name0: 25,
        name1: 16,
        namePad0: 15,
        namePad1: 10,
        padTop0: 50,
        padTop1: 8,
        padBot0: 0,
        padBot1: 0,
        navGap0: 22,
        navGap1: 22
      };
    }
    return {
      avatar0: 50,
      avatar1: 28,
      name0: 30,
      name1: 16,
      namePad0: 20,
      namePad1: 10,
      padTop0: 50,
      padTop1: 10,
      padBot0: 0,
      padBot1: 10,
      navGap0: 22,
      navGap1: 19
    };
  }

  function applyVars(p, m) {
    header.style.setProperty("--p", String(p));
    header.style.setProperty("--avatar-size", lerp(m.avatar0, m.avatar1, p) + "px");
    header.style.setProperty("--name-size", lerp(m.name0, m.name1, p) + "px");
    header.style.setProperty("--name-pad", lerp(m.namePad0, m.namePad1, p) + "px");
    header.style.setProperty("--pad-top", lerp(m.padTop0, m.padTop1, p) + "px");
    header.style.setProperty("--pad-bot", lerp(m.padBot0, m.padBot1, p) + "px");
    header.style.setProperty("--nav-gap", lerp(m.navGap0, m.navGap1, p) + "px");
  }

  function navProgress(p) {
    if (isMobile()) {
      return p;
    }
    var t = clamp((p - 0.12) / 0.78, 0, 1);
    return easeInOut(t);
  }

  function progressFromScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (reduceMq.matches) {
      return y > MORPH_RANGE * 0.45 ? 1 : 0;
    }
    return clamp(y / MORPH_RANGE, 0, 1);
  }

  function setNavAbsolute(x, y) {
    nav.style.position = "absolute";
    nav.style.top = "0";
    nav.style.left = "0";
    nav.style.right = "auto";
    nav.style.margin = "0";
    nav.style.width = "max-content";
    nav.style.whiteSpace = "nowrap";
    nav.style.paddingLeft = "0px";
    nav.style.paddingTop = "0px";
    nav.style.gridArea = "auto";
    nav.style.gridColumn = "auto";
    nav.style.gridRow = "auto";
    nav.style.webkitTransform = "translate3d(" + x + "px," + y + "px,0)";
    nav.style.transform = "translate3d(" + x + "px," + y + "px,0)";
  }

  function clearNavPosition() {
    nav.style.position = "";
    nav.style.top = "";
    nav.style.left = "";
    nav.style.right = "";
    nav.style.margin = "";
    nav.style.width = "";
    nav.style.whiteSpace = "";
    nav.style.paddingLeft = "";
    nav.style.paddingTop = "";
    nav.style.gridArea = "";
    nav.style.gridColumn = "";
    nav.style.gridRow = "";
    nav.style.webkitTransform = "";
    nav.style.transform = "";
  }

  function snapshotNav() {
    var innerBox = inner.getBoundingClientRect();
    var link = nav.querySelector("a");
    var box = (link || nav).getBoundingClientRect();
    return {
      h: header.offsetHeight,
      navX: box.left - innerBox.left,
      navY: box.top - innerBox.top
    };
  }

  function resetNameLast() {
    if (!nameLast) {
      return;
    }
    nameLast.style.opacity = "";
    nameLast.style.maxWidth = "";
  }

  function measure() {
    var m = metrics();
    header.classList.toggle("is-narrow", isMobile());
    header.classList.add("is-measuring");
    header.classList.remove("is-compact");
    clearNavPosition();
    resetNameLast();
    header.style.height = "";
    header.style.setProperty("--p-nav", "0");
    header.style.setProperty("--p-pad", "0");

    applyVars(0, m);
    header.classList.remove("morph-end");
    void header.offsetHeight;
    from = snapshotNav();
    from.lastW = nameLast ? nameLast.scrollWidth : 0;
    navRowH = nav.offsetHeight;

    applyVars(1, m);
    header.classList.add("morph-end");
    header.style.setProperty("--p-pad", "1");
    header.style.setProperty("--p-nav", isMobile() ? "0" : "1");
    if (nameLast) {
      nameLast.style.opacity = "0";
      nameLast.style.maxWidth = "0px";
    }
    void header.offsetHeight;
    to = snapshotNav();

    header.classList.remove("is-measuring");
    spacer.style.height = from.h + "px";
    header.style.setProperty("--name-last-w", from.lastW + "px");
    header.style.setProperty("--nav-row-h", navRowH + "px");
    measured = true;
    lastP = -1;
    applyMorph(true);
  }

  function applyMorph(force) {
    var p = progressFromScroll();
    if (!force && Math.abs(p - lastP) < 0.001) {
      return p;
    }
    lastP = p;
    var m = metrics();
    applyVars(p, m);

    var np = navProgress(p);
    var mobile = isMobile();
    var atStart = p <= 0.001;
    var atEnd = p >= 0.999;
    header.classList.toggle("is-narrow", mobile);
    header.style.setProperty("--p-nav", mobile || atStart ? "0" : String(np));
    header.style.setProperty("--p-pad", String(atStart ? 0 : atEnd ? 1 : mobile ? p : np));
    header.classList.toggle("is-compact", atEnd);
    header.classList.toggle("is-top", atStart);

    if (nameLast) {
      if (atStart) {
        nameLast.style.opacity = "1";
        nameLast.style.maxWidth = from.lastW ? from.lastW + "px" : "";
      } else {
        var fade = Math.max(0, 1 - p / 0.4);
        nameLast.style.opacity = String(fade);
        nameLast.style.maxWidth =
          p < 0.4
            ? from.lastW + "px"
            : lerp(from.lastW, 0, (p - 0.4) / 0.6) + "px";
      }
    }

    if (atStart) {
      header.classList.remove("morph-end");
      clearNavPosition();
      header.style.height = "";
    } else if (atEnd) {
      header.classList.add("morph-end");
      clearNavPosition();
      header.style.height = "";
    } else if (measured && !mobile) {
      header.classList.remove("morph-end");
      var nx = easeInOut(clamp(p / 0.58, 0, 1));
      var ny = easeInOut(clamp((p - 0.22) / 0.78, 0, 1));
      var x = lerp(from.navX, to.navX, nx);
      var y = lerp(from.navY, to.navY, ny);
      if (nameFirst) {
        var innerBox = inner.getBoundingClientRect();
        var nameBox = nameFirst.getBoundingClientRect();
        var nameBottom = nameBox.bottom - innerBox.top;
        if (y < nameBottom - 6) {
          x = Math.max(x, nameBox.right - innerBox.left + 20);
        }
      }
      setNavAbsolute(x, y);
      header.style.height = lerp(from.h, to.h, ny) + "px";
    } else {
      header.classList.remove("morph-end");
      clearNavPosition();
      header.style.height = measured ? lerp(from.h, to.h, p) + "px" : "";
    }
    header.style.setProperty(
      "--header-h",
      Math.round(header.getBoundingClientRect().height) + "px"
    );
    return p;
  }

  function headerOffset() {
    return Math.round(header.getBoundingClientRect().height) || 0;
  }

  function updateSpy() {
    if (!isHome) {
      return;
    }
    var active = "";
    var offset = Math.max(headerOffset() + 100, window.innerHeight * 0.25);
    var i;
    for (i = 0; i < sectionIds.length; i++) {
      var el = document.getElementById(sectionIds[i]);
      if (el && el.getBoundingClientRect().top <= offset) {
        active = sectionIds[i];
      }
    }
    if (!active) {
      active = "projects";
    }
    if (selectedSection) {
      active = selectedSection;
    }
    var links = header.querySelectorAll("[data-section]");
    for (i = 0; i < links.length; i++) {
      var on = links[i].getAttribute("data-section") === active;
      links[i].classList.toggle("is-active", on);
      if (on) {
        links[i].setAttribute("aria-current", "location");
      } else {
        links[i].removeAttribute("aria-current");
      }
    }
  }

  function closeDropdown() {
    if (!writingMenu || !writingToggle) {
      return;
    }
    writingMenu.hidden = true;
    writingToggle.setAttribute("aria-expanded", "false");
  }

  function onFrame() {
    ticking = false;
    applyMorph(false);
    updateSpy();
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onFrame);
    }
  }

  function onResize() {
    measure();
    updateSpy();
  }

  if (isHome) {
    var hash = (location.hash || "").replace("#", "");
    if (sectionIds.indexOf(hash) !== -1) {
      selectedSection = hash;
    }
    var sectionLinks = header.querySelectorAll("[data-section]");
    for (var s = 0; s < sectionLinks.length; s++) {
      sectionLinks[s].addEventListener("click", function (event) {
        selectedSection = event.currentTarget.getAttribute("data-section") || "";
        window.requestAnimationFrame(function () {
          updateSpy();
        });
      });
    }
    function clearPinned() {
      if (selectedSection) {
        selectedSection = "";
        updateSpy();
      }
    }
    window.addEventListener("wheel", clearPinned, { passive: true });
    window.addEventListener("touchstart", clearPinned, { passive: true });
    window.addEventListener("keydown", function (event) {
      if (
        selectedSection &&
        (event.key === "ArrowDown" ||
          event.key === "ArrowUp" ||
          event.key === "PageDown" ||
          event.key === "PageUp" ||
          event.key === "Home" ||
          event.key === "End" ||
          event.key === " ")
      ) {
        selectedSection = "";
        updateSpy();
      }
    });
  }

  if (writingToggle && writingMenu) {
    writingToggle.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      var open = writingMenu.hidden;
      closeDropdown();
      if (open) {
        writingMenu.hidden = false;
        writingToggle.setAttribute("aria-expanded", "true");
      }
    });
  }

  document.addEventListener("click", function (event) {
    if (writingItem && !writingItem.contains(event.target)) {
      closeDropdown();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" || event.key === "Esc") {
      var focused = document.activeElement && document.activeElement.closest
        ? document.activeElement.closest(".writing-item")
        : null;
      closeDropdown();
      if (focused && writingToggle) {
        writingToggle.focus();
      }
    }
  });

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", onResize);
  function onReduceChange() {
    requestTick();
  }
  if (typeof reduceMq.addListener === "function") {
    reduceMq.addListener(onReduceChange);
  } else if (typeof reduceMq.addEventListener === "function") {
    reduceMq.addEventListener("change", onReduceChange);
  }

  function start() {
    measure();
    updateSpy();
  }

  start();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
  }
  window.addEventListener("load", start);
})();
