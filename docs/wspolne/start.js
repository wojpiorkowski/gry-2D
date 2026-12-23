// Chowa napis „Wczytuję grę…”, gdy grafiki są wczytane i ruszyła pierwsza scena gry.
(() => {
  const t = setInterval(() => {
    if (!window.gra || !gra.scene.getScenes(true).some(s => s.scene.key !== 'boot')) return;
    clearInterval(t);
    document.getElementById('laduje').remove();
  }, 100);
})();
