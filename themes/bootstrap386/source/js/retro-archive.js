(function () {
  "use strict";

  var views = document.querySelector(".retro-archive-views");
  if (!views) return;

  var yearView = document.getElementById("retro-archive-year");
  var dosView = document.getElementById("retro-archive-dos");
  var yearButton = views.querySelector('[aria-controls="retro-archive-year"]');
  var dosButton = views.querySelector('[aria-controls="retro-archive-dos"]');

  function showView(dos) {
    yearButton.setAttribute("aria-pressed", String(!dos));
    dosButton.setAttribute("aria-pressed", String(dos));
    yearView.hidden = dos;
    dosView.hidden = !dos;
  }

  function selectView(dos) {
    var url = new URL(window.location.href);
    if (dos) url.searchParams.set("view", "dos");
    else url.searchParams.delete("view");
    window.history.replaceState(window.history.state, "", url);
    showView(dos);
  }

  yearButton.addEventListener("click", function () {
    if (!dosView.hidden) selectView(false);
  });

  dosButton.addEventListener("click", function () {
    if (!dosView.hidden) return;
    selectView(true);
    window.dispatchEvent(new CustomEvent("retro:otter", { detail: { type: "archive" } }));
  });

  var url = new URL(window.location.href);
  showView(url.searchParams.get("view") === "dos");
  views.hidden = false;
})();
