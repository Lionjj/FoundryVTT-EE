/** v0.87.0 — Miniatura fisica: solo la lettura del segno sul token (lo usano economia e Schermo del Master).
 * Il segno lo mette il Master dal menu del token, col modulo «fvee-table». */
import { MODULE_ID } from "./constants.js";
export const isPhysical = tokenDoc => !!tokenDoc?.flags?.[MODULE_ID]?.physical;
