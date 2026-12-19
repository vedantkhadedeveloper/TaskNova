// Applies the saved theme before first paint to avoid a flash of the wrong theme.
// Loaded as a blocking external script so the Content-Security-Policy needs no inline scripts.
(function () {
  try {
    var raw = localStorage.getItem('tasknova');
    var theme = raw ? (JSON.parse(raw).state || {}).settings?.theme : 'system';
    var dark =
      theme === 'dark' ||
      ((!theme || theme === 'system') && matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
