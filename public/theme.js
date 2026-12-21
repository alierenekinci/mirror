// İlk boyamadan önce temayı uygula (CSP: satır içi betik yok, bu yüzden ayrı dosya).
(function () {
  try {
    var t = localStorage.getItem("theme");
    var dark = t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    if (dark) document.documentElement.classList.add("dark");
  } catch (e) {}
})();
