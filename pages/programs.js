/**
 * SMZ Coaches V2 — Programs page
 *
 * Schools, classes, the 10-week season of power-up games, and every kid's
 * player card. Built as its own self-contained page (programs.html) and
 * embedded here as an iframe, the same pattern as Power Crystals and the
 * Card Vault, so it can't clash with the rest of the app's styles or code.
 */

function renderPrograms() {
  return `
    <div class="programs-page-frame">
      <iframe
        src="programs.html?embed=1"
        title="Programs"
        class="programs-iframe"
        loading="eager"
        allow="screen-wake-lock"
      ></iframe>
    </div>
  `;
}
