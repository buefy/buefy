/**
 * Theme Initialization Script
 *
 * Runs synchronously before the browser paints the first frame to apply the
 * correct theme without a flash of unstyled content (FOUC).
 *
 * IMPORTANT: This file must be loaded as a plain blocking <script> — no
 * `defer`, no `async`, no `type="module"`. Those attributes delay execution
 * until after the first paint, which defeats the purpose.
 *
 * How it works
 * ------------
 * The theme that the visitor chose is stored under the localStorage key "theme".
 * It is applied by setting `data-theme` on <html> (e.g. <html data-theme="dark">),
 * which both Bulma and src/assets/scss/_tokens.scss use. Without a stored theme the
 * attribute stays unset, and the CSS follows the operating system.
 *
 * After that, the BThemeSwitcher in src/components/ThemeSwitcher.vue takes over. This
 * script is intentionally kept dependency-free and minimal — its only job is to set
 * the attribute as early as possible.
 *
 * Maintenance notes
 * -----------------
 * - localStorage key:  "theme"  (the default of BThemeSwitcher)
 * - Attribute name:    "data-theme"  (must match _tokens.scss selectors)
 * - Valid values:      must match siteThemes in useTheme.ts, except "system"
 */
(function () {
    try {
        var stored = localStorage.getItem('theme');
        if (['light', 'dark', 'ocean', 'night'].indexOf(stored) >= 0) {
            document.documentElement.setAttribute('data-theme', stored);
        }
    } catch (e) {
        // The browser blocks site data: follow the operating system
    }
}());
