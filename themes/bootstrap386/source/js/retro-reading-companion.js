(() => {
  const companion = document.querySelector('.post-reading-companion');
  if (!companion) return;

  const link = companion.querySelector('[data-other-posts]');
  if (link) {
    const posts = JSON.parse(link.dataset.otherPosts);
    link.href = posts[Math.floor(Math.random() * posts.length)];
  }

  function rotateMessage() {
    const messages = companion.querySelectorAll('.post-reading-companion-messages p');
    const key = 'retro-otter-reader-message';
    let position;
    try {
      position = Number(window.sessionStorage.getItem(key));
      if (!Number.isInteger(position) || position < 0 || position >= messages.length) position = 0;
      window.sessionStorage.setItem(key, (position + 1) % messages.length);
    } catch {
      position = Math.floor(Math.random() * messages.length);
    }
    messages[0].setAttribute('aria-hidden', 'true');
    messages[position].removeAttribute('aria-hidden');
  }

  // Check the end boundary, including jumps that scroll beyond the entire card.
  const windowEvents = ['scroll', 'resize', 'load', 'pageshow'];
  const viewport = window.visualViewport;
  const viewportEvents = ['scroll', 'resize'];
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(reachEnd) : null;

  function reachEnd() {
    if (companion.hasAttribute('data-reached') || document.hidden) return;
    const bounds = companion.getBoundingClientRect();
    const viewportBottom = viewport ? viewport.offsetTop + viewport.height : document.documentElement.clientHeight;
    if (!bounds.height || bounds.top >= viewportBottom) return;

    windowEvents.forEach(event => window.removeEventListener(event, reachEnd));
    viewportEvents.forEach(event => viewport?.removeEventListener(event, reachEnd));
    document.removeEventListener('visibilitychange', reachEnd);
    resizeObserver?.disconnect();
    rotateMessage();
    companion.setAttribute('data-reached', '');

    const path = new URL(companion.dataset.postPath, window.location.href).pathname;
    window.dispatchEvent(new CustomEvent('retro:otter', { detail: { type: 'read', path } }));
  }

  windowEvents.forEach(event => window.addEventListener(event, reachEnd, { passive: true }));
  viewportEvents.forEach(event => viewport?.addEventListener(event, reachEnd, { passive: true }));
  document.addEventListener('visibilitychange', reachEnd);
  resizeObserver?.observe(companion.parentElement);
  reachEnd();
})();
