(function () {
  'use strict';

  function init() {
    var meter = document.getElementById('retro-reading-progress');
    var article = document.querySelector('.post .mypage');
    if (!meter || !article) return;

    var nav = document.getElementById('main-nav');
    var status = meter.closest('#retro-status-bar');
    var track = document.createElement('span');
    var readout = document.createElement('span');
    var segments = [];
    var frame = 0;
    var previousPercent;

    track.className = 'retro-reading-progress-track';
    track.setAttribute('aria-hidden', 'true');
    readout.className = 'retro-reading-progress-percent';
    readout.setAttribute('aria-hidden', 'true');
    for (var index = 0; index < 10; index++) {
      var segment = document.createElement('span');
      segment.className = 'retro-reading-progress-segment';
      track.appendChild(segment);
      segments.push(segment);
    }
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-label', 'Reading progress');
    meter.appendChild(track);
    meter.appendChild(readout);
    meter.hidden = false;

    function update() {
      frame = 0;
      var bounds = article.getBoundingClientRect();
      var style = window.getComputedStyle(article);
      // Exclude the separator and decorative padding around the post body.
      var top = bounds.top + parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth);
      var bottom = bounds.bottom - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth);
      var height = Math.max(0, bottom - top);
      var viewportTop = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
      var viewportBottom = document.documentElement.clientHeight;
      if (status && status.getClientRects().length) {
        viewportBottom = Math.min(viewportBottom, status.getBoundingClientRect().top);
      }
      var viewportHeight = Math.max(0, viewportBottom - viewportTop);
      var scrollDistance = height - viewportHeight;
      // For short posts, show how much has entered view; a fully visible post is complete.
      var fraction = scrollDistance > 0
        ? (viewportTop - top) / scrollDistance
        : (viewportBottom - top) / Math.max(1, height);
      var percent = bottom <= viewportBottom + 1
        ? 100
        : Math.max(0, Math.min(99, Math.floor(fraction * 100)));
      if (percent === previousPercent) return;
      previousPercent = percent;

      meter.setAttribute('aria-valuenow', String(percent));
      readout.textContent = percent + '%';
      var filled = Math.floor(percent * segments.length / 100);
      segments.forEach(function (segment, index) {
        segment.toggleAttribute('data-filled', index < filled);
      });
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    window.addEventListener('popstate', schedule);
    window.addEventListener('hashchange', schedule);
    window.addEventListener('load', schedule);
    article.addEventListener('load', schedule, true);
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(schedule);
      observer.observe(article);
      observer.observe(document.body);
      if (nav) observer.observe(nav);
      if (status) observer.observe(status);
    }
    update();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
