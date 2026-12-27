/**
 * v0.96.0: «Le mie preferenze EE» come primo pulsante della sezione della scheda Impostazioni (barra laterale destra).
 * Sostituisce il pulsante EE flottante. Si aggancia a renderSettings (anche nella scheda staccata) e non si duplica.
 */
import { MODULE_ID } from "../constants.js";
import { ClientProfile } from "../client-profile.js";
import { QuickSettingsApp } from "../apps/quick-settings.js";
import { callApi } from "../api.js";

const CLS = "fvee-settings-btn";

Hooks.on("renderSettings", (app, element) => {
  const root = element instanceof HTMLElement ? element : element?.[0];
  const section = root?.querySelector?.("section.settings");
  if (!section || callApi("isTableClient")) return;   // il Tavolo non mostra pulsanti del modulo
  section.querySelectorAll(`.${CLS}`).forEach(b => b.remove());
  const label = game.i18n.localize("FVEE.Launcher.Preferences");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = CLS;
  btn.classList.toggle("is-a11y", !!ClientProfile.get().a11yEnabled);
  btn.innerHTML = `<i class="fa-solid fa-universal-access" inert></i> `;
  btn.append(label);
  btn.addEventListener("click", () => QuickSettingsApp.open());
  const divider = section.querySelector("h4.divider");
  if (divider) divider.after(btn); else section.prepend(btn);
});

// Se cambia l'accessibilità mentre la scheda è aperta, il pulsante si adegua senza ridisegnare
Hooks.on(`${MODULE_ID}.profileChanged`, () => {
  const a11y = !!ClientProfile.get().a11yEnabled;
  document.querySelectorAll(`.${CLS}`).forEach(b => b.classList.toggle("is-a11y", a11y));
});
