/** Parte di gm-screen.js, divisa in v0.88.0: funzioni chiamate con this = finestra della scheda. */
import { MODULE_ID, TEMPLATE_PATH, CORE_TEMPLATE_PATH } from "../../constants.js";
import { ClientProfile } from "../../../../fvee-core/scripts/client-profile.js";
import { API } from "../../../../fvee-core/scripts/api.js";
import { COMBAT_ACTIONS, combatContext, isCombatActor, combatState, noticesFor } from "../gm-combat.js";
import { getPartyActors, getPartyMember } from "../../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { partySummary } from "../gm-party.js";
import { getPrefs, patchPrefs, pushRecent } from "../gm-prefs.js";
import { wireRules, renderSearchStart, renderSecretHistory } from "../gm-general.js";
import { RULES_IT } from "../../../../fvee-core/scripts/data/rules-it.js";
import { SEARCH_KINDS, search, describe, sendToChat, searchIndex } from "../../../../fvee-core/scripts/apps/gm-search.js";
import { DC_TABLE, NAME_STYLES, TREASURE_TIERS, rollChoices, secretGroupRoll, randomNames, rollTreasure } from "../gm-tools.js";
import { ALL_SIDES, ApplicationV2, COLUMNS, HandlebarsApplicationMixin, L, MODES, RULES, TP, hideRuler, modesNow, norm, secretHistory, sidesNow } from "./shared.js";
import { applyLayout, sWireRules, watchNarrow, wireSearch, wireTools, wireTurnStrip } from "./wire.js";
import { GmScreen } from "../gm-screen.js";

export function onHide() { hideRuler(); this.hide(); }

export function onScreenMode(event, target) { this.setMode(target.dataset.mode); }

export function onSideCol(event, target) {
  // Secondo clic sullo stesso pulsante: il pannello si chiude e il combattimento torna a tutta larghezza
  this.side = this.side === target.dataset.col ? null : target.dataset.col;
  for (const b of this.element.querySelectorAll("[data-action='sideCol']")) b.setAttribute("aria-pressed", String(b.dataset.col === this.side));
  applyLayout.call(this);
}

/** Pulsante scacchiera sul combattente: inquadra il Tavolo su di lui. */
export function onCombatTable(event, target) {
  const c = game.combats.active?.combatants.get(target.closest("[data-combatant-id]")?.dataset.combatantId);
  if (c?.token) TP()?.showToken(c.token);
}

export async function onToggleHeight() {
  const tall = !GmScreen.tall;
  await game.settings.set(MODULE_ID, GmScreen.tallKey, tall);
  this.element.classList.toggle("is-tall", tall);
  const btn = this.element.querySelector("[data-action='toggleHeight']");
  btn?.setAttribute("aria-pressed", String(tall));
}

export function onSelectCol(event, target) {
  this.col = target.dataset.col;
  for (const b of this.element.querySelectorAll("[data-action='selectCol']")) {
    b.setAttribute("aria-selected", String(b.dataset.col === this.col));
  }
  for (const c of this.element.querySelectorAll(".fvee-gm-col")) c.classList.toggle("is-active", c.dataset.col === this.col);
}

export function onOpenActor(event, target) {
  const actor = game.actors.get(target.closest("[data-actor-id]")?.dataset.actorId);
  actor?.sheet?.render(true);
}

/** Gruppo: apre/chiude i dettagli di un personaggio (ricordato su questo dispositivo, senza ridisegnare). */
export async function onPartyMore(event, target) {
  const card = target.closest("[data-actor-id]");
  if (!card) return;
  const open = target.getAttribute("aria-expanded") !== "true";
  target.setAttribute("aria-expanded", String(open));
  card.classList.toggle("is-open", open);
  const more = card.querySelector(".fvee-gm-pc__more");
  if (more) more.hidden = !open;
  await patchPrefs(p => { (p.partyOpen ??= {})[card.dataset.actorId] = open; });
}

/** Gruppo: Ispirazione sì/no sul personaggio della scheda. */
export async function onPartyInsp(event, target) {
  const actor = game.actors.get(target.closest("[data-actor-id]")?.dataset.actorId);
  if (actor?.isOwner) await actor.update({ "system.attributes.inspiration": !actor.system.attributes?.inspiration });
}

/** Gruppo: Indebolimento −1 / +1 (0–6). */
export async function onPartyExh(event, target) {
  const actor = game.actors.get(target.closest("[data-actor-id]")?.dataset.actorId);
  if (!actor?.isOwner) return;
  const n = Math.clamp((Number(actor.system.attributes?.exhaustion) || 0) + Number(target.dataset.step || 1), 0, 6);
  await actor.update({ "system.attributes.exhaustion": n });
}

export async function onPartyRest(event, target) {
  if (!game.user.isGM) return;
  const type = target.dataset.type === "long" ? "long" : "short";
  const party = game.actors.party;
  if (party?.type === "group") return type === "long" ? party.longRest() : party.shortRest();
  const actors = getPartyActors();
  if (!actors.length) return;
  const names = actors.map(a => a.name).join(", ");
  const ok = await foundry.applications.api.DialogV2.confirm({
    window: { title: L(type === "long" ? "FVEE.GM.Party.LongRest" : "FVEE.GM.Party.ShortRest") },
    content: `<p>${foundry.utils.escapeHTML(game.i18n.format(type === "long" ? "FVEE.GM.Party.LongAsk" : "FVEE.GM.Party.ShortAsk", { names }))}</p>`,
    rejectClose: false
  });
  if (!ok) return;
  for (const a of actors) {
    try { await (type === "long" ? a.longRest({ dialog: false }) : a.shortRest({ dialog: false })); }
    catch (err) { console.warn("FVEE | riposo non riuscito per", a.name, err); }
  }
  ui.notifications.info(game.i18n.format("FVEE.GM.Party.Done", { names }));
}
