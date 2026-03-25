/**
 * SpiritSheet — Spirit actor sheet for Shadowrun 3rd Edition.
 *
 * ── DESIGN PHILOSOPHY ────────────────────────────────────────────────────────
 * Spirit sheets are intentionally minimal compared to the full 6-tab character
 * sheet. A spirit's mechanical complexity is almost entirely captured by its
 * Force rating, which directly sets most attributes (Body = Force, Quickness =
 * Force, etc.), services remaining, and materialized state.
 *
 * Key differences from PC sheets:
 *   - No tabs — single-page layout (all spirit data fits on one screen)
 *   - No skill tree — spirits use Force directly for most tests
 *   - Single damage track (not split Physical/Stun like PCs)
 *   - Services tracker (decrement as spirit acts; 0 = free)
 *   - Powers list (innate abilities, not learned skills)
 *   - Materialized toggle (astral vs physical presence)
 *
 * ── COMBAT ROLL NOTE ────────────────────────────────────────────────────────
 * Spirits roll Quickness at TN 4 for basic combat actions.
 * Since most spirit attributes equal Force, this is effectively Force at TN 4.
 * The Combat Pool max (from combatPoolMax getter) can be added to any combat roll.
 * The sheet exposes a simple "Roll Combat" button rather than the full Pool Builder
 * dialog, since spirits don't have individual skills to reference.
 *
 * ── SERVICE SPENDING ─────────────────────────────────────────────────────────
 * Each meaningful action a spirit takes costs 1 service (SR3 p.256).
 * The sheet provides a "Spend Service" button that decrements services.remaining.
 * When remaining hits 0, the spirit is technically free — the GM should handle
 * the consequences (spirit leaves, or possibly turns on the summoner).
 *
 * @extends {HandlebarsApplicationMixin(ActorSheetV2)}
 */
import { SR3Roll } from "../dice/sr3-roll.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const ActorSheetV2                   = foundry.applications.sheets.ActorSheet;

export class SpiritSheet extends HandlebarsApplicationMixin(ActorSheetV2) {

  /**
   * Default application configuration for the spirit sheet.
   *
   * Position is smaller than the character sheet — spirits don't need tabs.
   * 520×580 fits the Force/attributes, services, damage track, and powers list.
   * submitOnChange: true means any field edit auto-saves without a Submit button.
   */
  static DEFAULT_OPTIONS = {
    classes:  ["sr3", "sheet", "actor", "spirit"],
    position: { width: 520, height: 580 },
    window:   { resizable: true },
    form:     { submitOnChange: true }
  };

  /**
   * Single-part template — no tabs or partial templates required.
   * The spirit sheet renders as one flat layout with all data visible.
   */
  static PARTS = {
    sheet: { template: "systems/sr3/templates/actor/spirit-sheet.hbs" }
  };

  // ── DATA PREP ─────────────────────────────────────────────────────────────

  /**
   * Prepare rendering context for the spirit actor sheet.
   *
   * Exposes derived stats (combatPoolMax, initiativeBase) alongside the raw
   * system data, so templates don't need to call getters directly.
   *
   * @param {object} options - ApplicationV2 render options
   * @returns {Promise<object>} Rendering context containing:
   *   - actor  {SR3Actor}   The spirit actor document
   *   - system {SpiritDataModel} All spirit data fields (Force, attributes, services, etc.)
   *   - derived.combatPoolMax  {number} floor((QUI+INT+WIL)÷2) — pool dice available
   *   - derived.initiativeBase {number} Reaction attribute — base initiative score
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const sys     = this.actor.system;

    context.actor  = this.actor;
    context.system = sys;

    // Pre-compute derived values for template access
    // (Handlebars can't call JS getters directly, so we resolve them here)
    context.derived = {
      combatPoolMax:  sys.combatPoolMax,   // floor((Q+I+W)÷2); same as any SR3 character
      initiativeBase: sys.initiativeBase   // Reaction attribute; spirits roll 2d6 default
    };

    return context;
  }

  // ── ACTIONS ──────────────────────────────────────────────────────────────

  /**
   * Register DOM event listeners after the sheet renders.
   *
   * Two action buttons on the spirit sheet:
   *   roll-combat:    Open a basic SR3 combat roll (Quickness at TN 4)
   *   spend-service:  Decrement services.remaining by 1 (confirms the spirit acts)
   *
   * @param {object} context - Prepared rendering context
   * @param {object} options - ApplicationV2 render options
   */
  _onRender(context, options) {
    super._onRender(context, options);
    const html = this.element;

    // Combat roll button — rolls the spirit's basic attack
    html.querySelectorAll("[data-action='roll-combat']").forEach(el => {
      el.addEventListener("click", ev => this._onRollCombat(ev));
    });

    // Spend Service button — consumes one service from the remaining count
    html.querySelectorAll("[data-action='spend-service']").forEach(el => {
      el.addEventListener("click", async () => {
        const sys = this.actor.system;
        if (sys.services.remaining > 0) {
          await this.actor.update({
            "system.services.remaining": sys.services.remaining - 1
          });
        }
        // If remaining is already 0, clicking does nothing — spirit is free
      });
    });
  }

  /**
   * Roll a basic combat action for this spirit.
   *
   * Spirits attack using Quickness at TN 4 (the standard SR3 default TN).
   * Since most spirits have all attributes equal to Force, this is effectively
   * a Force-dice-at-TN-4 roll for spirits with no attribute overrides.
   *
   * The Combat Pool (combatPoolMax dice) can supplement this roll — the GM
   * decides how many CP dice to add from the spirit's pool.
   * This simple roll uses the base Quickness only (no CP supplement UI here).
   *
   * Rule of Six: SR3Roll.rollPool handles exploding dice automatically.
   * Wound TN modifier: if the spirit has taken damage, the GM manually
   * adjusts TN — this roll always uses TN 4 as the base.
   *
   * @param {MouseEvent} event - Click event from the Roll Combat button
   */
  async _onRollCombat(event) {
    event.preventDefault();
    const sys     = this.actor.system;
    const attrVal = sys.attributes.quickness;  // = Force for most spirits
    const tn      = 4;                          // SR3 default TN

    // rollPool(poolDice, attrDice, tn, options)
    // poolDice=0 — spirits don't have a separate skill pool here; just the attribute
    const roll = await SR3Roll.rollPool(0, attrVal, tn, {
      rollLabel: "Combat",
      actor:     this.actor.name
    });
    await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor: this.actor }) });
  }
}
