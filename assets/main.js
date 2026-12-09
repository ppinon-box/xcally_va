// Small enhancements for the demo page. No dependencies, no build step.
(function () {
  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  var toast = document.querySelector(".toast");
  var timer;

  function show(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("visible");
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove("visible"); }, 2200);
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? resolve() : reject();
    });
  }

  document.querySelectorAll(".prompt").forEach(function (btn) {
    btn.addEventListener("click", function () {
      copy(btn.textContent.trim()).then(
        function () { show("Copied! Paste it into the chat widget."); },
        function () { show("Couldn't copy. Please type it into the chat."); }
      );
    });
  });
})();
