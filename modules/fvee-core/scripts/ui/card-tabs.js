/**
 * v0.76.0 — Finestre di impostazioni a schede: ogni riquadro (`fieldset.fvee-card` con `legend`, figlio diretto
 * del contenitore `[data-fvee-tabs]`) diventa una scheda con il nome del riquadro. Una sola scheda visibile alla volta.
 * La scheda scelta resta tale anche quando la finestra si ridisegna (memoria di questa pagina, per finestra).
 * Accessibilità: role tablist/tab/tabpanel, frecce ← → / Home / Fine, focus visibile. Nessun dato salvato.
 */
const chosen = new Map();

export function wireCardTabs(root) {
  const box = root?.matches?.("[data-fvee-tabs]") ? root : root?.querySelector?.("[data-fvee-tabs]");
  if (!box || box.querySelector(":scope > .fvee-cardtabs")) return;
  const key = box.dataset.fveeTabs || "tabs";
  const cards = [...box.querySelectorAll(":scope > fieldset.fvee-card")].filter(f => f.querySelector(":scope > legend"));
  if (cards.length < 2) return;
  const nav = document.createElement("div");
  nav.className = "fvee-cardtabs fvee-pillbar";   // v0.80.3: stesso aspetto della barra della scheda
  nav.setAttribute("role", "tablist");
  const tabs = cards.map((card, i) => {
    const legend = card.querySelector(":scope > legend");
    const id = card.id || (card.id = `${key}-panel-${i}`);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fvee-cardtabs__tab fvee-pillbar__tab";
    b.id = `${id}-tab`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", id);
    // v0.80.3: icona + nome, come le schede del personaggio (il nome resta nel suggerimento se c'è poco posto)
    const tmp = legend.cloneNode(true);
    tmp.querySelectorAll("[class*=badge]").forEach(x => x.remove());   // niente etichette di stato nella linguetta
    const ico = tmp.querySelector("i[class*=fa-]");
    ico?.remove();
    const label = tmp.textContent.replace(/\s+/g, " ").trim();
    const icon = document.createElement("i");
    icon.className = ico?.className || card.dataset.fveeIcon || "fa-solid fa-sliders";
    icon.setAttribute("inert", "");
    const span = document.createElement("span");
    span.className = "fvee-pillbar__label";
    span.textContent = label;
    b.append(icon, span);
    b.dataset.tooltip = label;
    card.setAttribute("role", "tabpanel");
    card.setAttribute("aria-labelledby", b.id);
    card.classList.add("is-tabpanel");
    nav.append(b);
    return b;
  });
  const select = (i, focus = false) => {
    i = (i + tabs.length) % tabs.length;
    chosen.set(key, i);
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle("is-on", on);
      t.classList.toggle("is-active", on);
      cards[k].hidden = !on;
    });
    if (focus) tabs[i].focus({ preventScroll: true });
    // v0.91.0: su schermi stretti il nome della scheda scelta non resta tagliato (scorre solo la barra, non la finestra)
    const reveal = () => {
      const t = tabs[i].getBoundingClientRect(), n = nav.getBoundingClientRect(), gap = 8;
      if (t.right > n.right - gap) nav.scrollLeft += Math.min(t.right - n.right + gap, t.left - n.left - gap);
      else if (t.left < n.left + gap) nav.scrollLeft -= n.left + gap - t.left;
    };
    reveal();
    setTimeout(reveal, 250);   // di nuovo quando la linguetta ha finito di allargarsi
  };
  nav.addEventListener("click", ev => { const t = ev.target.closest(".fvee-cardtabs__tab"); if (t) select(tabs.indexOf(t)); });
  nav.addEventListener("keydown", ev => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
    if (to === undefined) return;
    ev.preventDefault();
    select(to, true);
  });
  cards[0].before(nav);
  select(Math.min(chosen.get(key) ?? 0, tabs.length - 1));
}
