document.documentElement.classList.add('js');
// A link to a section of another page: be there in the first frame that is drawn. Left alone, the browser shows the top first and then jumps.
addEventListener('pagereveal', () => {
  const to = location.hash.length > 1 && scrollY === 0 && performance.getEntriesByType('navigation')[0]?.type === 'navigate' && document.getElementById(location.hash.slice(1));
  if (to) to.scrollIntoView({ block: 'start', behavior: 'instant' });
}, { once: true });
