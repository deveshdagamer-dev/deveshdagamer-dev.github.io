(function () {
  document.documentElement.classList.add("js-ready");

  const protectedTerms = [
    "Bharat Ratna Prof. C. N. R. Rao, FRS",
    "Bharat Ratna Prof. C.\u00a0N.\u00a0R.\u00a0Rao, FRS",
    "Prof. C. N. R. Rao",
    "Prof. C.\u00a0N.\u00a0R.\u00a0Rao",
    "C. N. R. Rao",
    "D. C. Binwal",
    "Dr. Pratap Vishnoi",
    "JNCASR",
    "MoS\u2082",
    "MoSe\u2082",
    "MoSSe",
    "MoS2-based",
    "Mo-based",
    "Cs\u2082BB\u2032X\u2086",
    "SCXRD",
    "PXRD",
    "UV-Vis",
    "SQUID",
    "VSM",
    "HER",
    "halide double perovskites",
    "single-crystal X-ray diffraction"
  ];

  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const termPattern = new RegExp(`(${protectedTerms.map(escapeRegExp).join("|")})`, "g");

  const protectTerms = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || !termPattern.test(node.nodeValue)) {
          termPattern.lastIndex = 0;
          return NodeFilter.FILTER_REJECT;
        }
        termPattern.lastIndex = 0;
        if (parent.closest("script, style, textarea, input, .nowrap-term, .nowrap-name, .formula")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach((node) => {
      const fragment = document.createDocumentFragment();
      let lastIndex = 0;
      const text = node.nodeValue;
      text.replace(termPattern, (match, _term, index) => {
        if (index > lastIndex) fragment.append(document.createTextNode(text.slice(lastIndex, index)));
        const span = document.createElement("span");
        span.className = "nowrap-term";
        span.textContent = match;
        fragment.append(span);
        lastIndex = index + match.length;
        return match;
      });
      if (lastIndex < text.length) fragment.append(document.createTextNode(text.slice(lastIndex)));
      node.parentNode.replaceChild(fragment, node);
    });
  };

  const setupReveal = () => {
    const targets = document.querySelectorAll(".card, .page-hero, .gallery-item, .research-theme, .contact-panel");
    targets.forEach((target) => target.classList.add("reveal-item"));

    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    targets.forEach((target) => observer.observe(target));
  };

  const setupVideos = () => {
    const videos = document.querySelectorAll(".research-theme-video");
    videos.forEach(video => {
      const fallback = () => {
        const link = document.createElement("a");
        link.href = video.querySelector('source[type="video/mp4"]').src;
        const preview = new Image();
        preview.src = video.poster;
        preview.alt = video.getAttribute("aria-label");
        link.append(preview, "Open MP4 video");
        video.replaceWith(link);
      };
      video.addEventListener("error", fallback, { once: true });
      if (video.error) fallback();
      video.addEventListener("play", () => {
        videos.forEach(other => { if (other !== video) other.pause(); });
      });
    });

    // Start the first theme on load, even when it is below the fold.
    const first = document.querySelector(".research-theme-video[autoplay]");
    if (first && first.paused && !first.played.length) {
      first.muted = true;
      first.play().catch(() => { /* The poster and controls remain available. */ });
    }
  };

  const setupImages = () => {
    document.querySelectorAll("img").forEach((img, index) => {
      if (index > 1 && !img.hasAttribute("loading")) img.loading = "lazy";
      if (!img.hasAttribute("decoding")) img.decoding = "async";
    });
  };

  const setupScrollIndicator = () => {
    const indicators = document.querySelectorAll(".scroll-indicator, .mouse-indicator, .scroll-cue, .hero-scroll, [data-scroll-indicator]");
    if (!indicators.length) return;

    const hideIndicators = () => {
      if (window.scrollY < 64) return;
      indicators.forEach((indicator) => indicator.classList.add("is-hidden"));
      window.removeEventListener("scroll", hideIndicators);
    };

    hideIndicators();
    window.addEventListener("scroll", hideIndicators, { passive: true });
  };

  document.addEventListener("DOMContentLoaded", () => {
    protectTerms();
    setupImages();
    setupReveal();
    setupVideos();
    setupScrollIndicator();
  });
})();

// Paper filtering is optional. The complete bibliography works without JavaScript.
(() => {
  const tools = document.getElementById("paper-tools");
  if (!tools) return;
  const [search, first] = tools.querySelectorAll("input");
  const cards = [...document.querySelectorAll("article[data-year]")];
  const normalise = value => value.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
  const records = cards.map(card => {
    const title = card.querySelector(".pub-title").textContent.trim();
    const authors = card.querySelector(".authors").textContent.trim();
    const journal = card.querySelector(".journal").firstChild.textContent.trim();
    const doi = card.querySelector('a[href^="https://doi.org/"]').href;
    const link = document.createElement("a");
    link.className = "pill";
    link.textContent = "Download citation";
    link.download = "Binwal-" + doi.split("/").pop() + ".ris";
    const lines = ["TY  - JOUR", "TI  - " + title, ...authors.split(", ").map(a => { const parts = a.trim().split(/\s+/); return "AU  - " + parts.pop() + ", " + parts.join(" "); }),
      "JO  - " + journal.split(",")[0], "PY  - " + card.dataset.year,
      "DO  - " + doi.slice(16), "UR  - " + doi, "ER  - "];
    link.href = URL.createObjectURL(new Blob([lines.join("\r\n") + "\r\n"], {type:"application/x-research-info-systems"}));
    card.querySelector(".link-pills").append(link);
    return {card, text: normalise([title, authors, journal, doi, card.dataset.year].join(" "))};
  });
  function filter() {
    const terms = normalise(search.value).split(/\s+/);
    const years = new Set();
    let count = 0;
    for (const {card, text} of records) {
      const show = (!first.checked || card.dataset.first === "1") && terms.every(t => text.includes(t));
      card.style.display = show ? "" : "none";
      if (show) { years.add(card.dataset.year); count++; }
    }
    document.querySelectorAll(".year-heading").forEach(h => h.hidden = !years.has(h.textContent.trim()));
    tools.querySelector("output").textContent = count + (count === 1 ? " paper" : " papers");
  }
  tools.addEventListener("input", filter);
  const requestedAuthor = new URLSearchParams(location.search).get("author");
  if (["Rao", "Kanatzidis", "Seshadri", "Cheetham", "Biswas"].includes(requestedAuthor)) {
    search.value = requestedAuthor;
  }
  tools.hidden = false;
  filter();
})();

// Count only canonical public paths. No third-party code, query strings or referrers.
(() => {
  if (location.origin !== "https://deveshbinwal.com" ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  const pages = ["/", "/research.html", "/publications.html", "/highlights.html",
    "/gallery.html", "/news.html", "/contact.html"];
  const path = location.pathname === "/index.html" ? "/" : location.pathname;
  if (!pages.includes(path)) return;
  const pixel = new Image(1, 1);
  pixel.referrerPolicy = "no-referrer";
  pixel.src = "https://dcbinwal.goatcounter.com/count?p=" + encodeURIComponent(path);
})();
