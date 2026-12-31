/* ==========================================================================
   TOMATOES & TRANSISTORS // PRINTABLE RESUME CONTROLS (CSP-STRICT)
   ========================================================================== */
document.getElementById('resume-print-btn')?.addEventListener('click', () => window.print());
document.getElementById('resume-theme-btn')?.addEventListener('click', () => {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  if (isLight) {
    document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('tt_site_theme_v1', 'dark'); } catch (e) {}
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
    try { localStorage.setItem('tt_site_theme_v1', 'light'); } catch (e) {}
  }
});
