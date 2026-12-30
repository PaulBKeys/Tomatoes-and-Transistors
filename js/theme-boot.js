try {
  if (localStorage.getItem('tt_site_theme_v1') === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  }
} catch (e) {}