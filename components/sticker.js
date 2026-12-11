/* Theme toggle shared by every component sticker sheet.
 * Toggles `dark` on <html>, which drives Tailwind's `dark:` variants.
 * The choice persists across sheets via localStorage.
 */
(function () {
  var KEY = 'smart-milk-sticker-theme';
  var root = document.documentElement;

  try {
    if (localStorage.getItem(KEY) === 'dark') root.classList.add('dark');
  } catch (e) {
    /* localStorage may be unavailable on file:// in some browsers. */
  }

  function render() {
    var dark = root.classList.contains('dark');
    toggle.innerHTML =
      '<span class="material-symbols-outlined text-[18px]">' +
      (dark ? 'light_mode' : 'dark_mode') +
      '</span><span>' +
      (dark ? 'Light' : 'Dark') +
      '</span>';
    toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className =
    'fixed bottom-lg right-lg z-50 inline-flex items-center gap-xs px-md py-sm rounded-full ' +
    'border border-light-outline-variant dark:border-dark-outline-variant ' +
    'bg-light-surface-container-lowest dark:bg-dark-surface-container ' +
    'text-light-on-surface dark:text-dark-on-surface font-label text-label-sm shadow-lg ' +
    'transition-colors duration-state-change ease-state-change ' +
    'hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary';

  toggle.addEventListener('click', function () {
    root.classList.toggle('dark');
    try {
      localStorage.setItem(KEY, root.classList.contains('dark') ? 'dark' : 'light');
    } catch (e) {
      /* no-op */
    }
    render();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      document.body.appendChild(toggle);
      render();
    });
  } else {
    document.body.appendChild(toggle);
    render();
  }
})();
