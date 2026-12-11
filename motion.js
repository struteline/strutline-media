const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let active = false;

export function initMotion() {
  const g = window.gsap;
  if (!g || reduce) return;
  if (window.ScrollTrigger) g.registerPlugin(window.ScrollTrigger);
  if (window.Lenis && window.ScrollTrigger) {
    try {
      const lenis = new window.Lenis({ lerp: 0.1 });
      lenis.on("scroll", window.ScrollTrigger.update);
      g.ticker.add((t) => lenis.raf(t * 1000));
      g.ticker.lagSmoothing(0);
    } catch (e) { console.warn("Smooth scroll unavailable", e); }
  }
  active = true;
  const hero = document.querySelectorAll("[data-hero]");
  if (hero.length) g.from(hero, { opacity: 0, y: 36, duration: 1, ease: "power3.out", stagger: 0.12, delay: 0.15 });
  reveal(document);
}

/** Scroll-reveal for any [data-reveal] element (call again after rendering dynamic content). */
export function reveal(root = document) {
  if (!active) return;
  const g = window.gsap;
  root.querySelectorAll("[data-reveal]:not([data-revealed])").forEach((el, i) => {
    el.dataset.revealed = "1";
    g.from(el, {
      opacity: 0, y: 34, duration: 0.8, ease: "power3.out", delay: (i % 4) * 0.06,
      scrollTrigger: window.ScrollTrigger ? { trigger: el, start: "top 90%", once: true } : undefined,
      clearProps: "transform,opacity",
    });
  });
}
