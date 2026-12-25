// Keep native anchors usable offline and let the browser own fragment navigation.
for (const nav of document.querySelectorAll('nav[data-nkzw-report-nav]')) {
  const sections = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')).flatMap(
    (link) => {
      const target = document.getElementById(link.hash.slice(1));
      return target ? [{ link, target }] : [];
    },
  );
  if (!sections.length) {
    continue;
  }

  function update() {
    const end =
      window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
    const current = end
      ? sections.at(-1)
      : (sections.findLast(({ target }) => target.getBoundingClientRect().top <= 40) ??
        sections[0]);
    if (current && current.link.getAttribute('aria-current') !== 'location') {
      nav.querySelector('[aria-current]')?.removeAttribute('aria-current');
      current.link.setAttribute('aria-current', 'location');
    }
  }

  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  new ResizeObserver(update).observe(document.body);
}
