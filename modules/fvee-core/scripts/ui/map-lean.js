/**
 * v0.78.0 — «Mappa essenziale» (solo su QUESTO dispositivo, impostazione client "mapLean").
 * Riduce quello che resta sopra la mappa, senza toccare il mondo né le impostazioni di Foundry:
 *  - chat: il campo per scrivere e i suoi pulsanti si riducono a un pulsante; i messaggi in arrivo compaiono come sempre;
 *  - giocatori connessi: solo pallini colorati, nome e ruolo nel suggerimento;
 *  - nome della scena in alto a sinistra: nascosto ai giocatori (il Master lo vede);
 *  - «Gioco in pausa»: etichetta piccola in alto invece della scritta enorme al centro.
 * Tutto via classi su <body> + CSS (in fondo a styles/menus.css). API verificate (v14): hook "renderPlayers"(app, element),
 * li.player[data-user-id][data-tooltip-text], #chat-notifications > #chat-message / #chat-controls, #ui-right-column-1.
 */
import { MODULE_ID } from "../constants.js";

const on = () => { try { return game.settings.get(MODULE_ID, "mapLean"); } catch { return true; } };
let wired = false;

/** Nome e ruolo nel suggerimento di ogni pallino (il nome è nascosto alla vista, resta per i lettori di schermo). */
function tagPlayers(element) {
  const root = element instanceof HTMLElement ? element : document.getElementById("players");
  for (const li of root?.querySelectorAll("li.player[data-user-id]") ?? []) {
    const u = game.users.get(li.dataset.userId);
    if (!u) continue;
    const role = li.dataset.fveeRole ??= li.dataset.tooltipText ?? "";
    li.dataset.tooltipText = on() ? `${u.name}${role ? ` · ${role}` : ""}` : role;
  }
}

function setChatOpen(open) {
  document.body.classList.toggle("fvee-chat-open", open);
  const btn = document.getElementById("fvee-chat-toggle");
  btn?.setAttribute("aria-expanded", String(open));
  if (!open) return;
  // Il campo è un editor ProseMirror: il fuoco va nella sua parte scrivibile
  const box = document.querySelector("#chat-notifications > #chat-message");
  (box?.querySelector("[contenteditable=true]") ?? box)?.focus?.();
}

function ensureChatButton() {
  if (document.getElementById("fvee-chat-toggle")) return;
  const col = document.getElementById("ui-right-column-1");
  if (!col) return;
  const btn = document.createElement("button");
  btn.type = "button"; btn.id = "fvee-chat-toggle"; btn.className = "fvee-chat-toggle";
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-label", game.i18n.localize("FVEE.MapLean.Chat"));
  btn.dataset.tooltip = game.i18n.localize("FVEE.MapLean.Chat");
  btn.innerHTML = '<i class="fa-solid fa-comment" inert></i>';
  btn.addEventListener("click", () => setChatOpen(!document.body.classList.contains("fvee-chat-open")));
  col.append(btn);
}

export const MapLean = {
  init() {
    if (!wired) {
      wired = true;
      Hooks.on("renderPlayers", (_app, element) => tagPlayers(element));
      // Esc nel campo della chat la richiude
      document.addEventListener("keydown", ev => {
        if (ev.key === "Escape" && document.body.classList.contains("fvee-chat-open") && ev.target?.closest?.("#chat-notifications")) {
          ev.preventDefault(); ev.stopPropagation();   // Foundry ascolta Esc su window: così non apre anche il menu principale
          setChatOpen(false); document.getElementById("fvee-chat-toggle")?.focus();
        }
      }, true);
    }
    this.apply();
  },
  apply() {
    const lean = on();
    document.body.classList.toggle("fvee-maplean", lean);
    document.body.classList.toggle("fvee-user-gm", !!game.user?.isGM);
    if (lean) ensureChatButton(); else { document.getElementById("fvee-chat-toggle")?.remove(); setChatOpen(false); }
    tagPlayers();
  }
};
