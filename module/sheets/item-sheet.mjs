/**
 * SR3ItemSheet — Universal item sheet for all SR3 item types.
 *
 * Rather than maintaining a separate sheet class for each of the 10+ item
 * types (weapon, armor, ammo, cyberware, spell, adeptpower, program,
 * edgeflaw, contact, gear), a single sheet is used. The Handlebars template
 * at `templates/item/item-sheet.hbs` uses `{{#if (eq type "weapon")}}` blocks
 * to render the appropriate section for each type, driven by `context.type`.
 *
 * This keeps the JavaScript layer thin — all type-specific layout logic lives
 * in the template, not in JS subclasses. The trade-off is a slightly larger
 * template file, but it avoids maintaining 10 near-identical sheet classes.
 *
 * Foundry wiring:
 *  - Registered once for ALL item types in sr3.mjs:
 *      Items.registerSheet("sr3", SR3ItemSheet, { types: ["weapon","armor",...] })
 *  - `form: { submitOnChange: true }` means every input change auto-saves via
 *    Foundry's built-in form submission handler — no explicit save button needed.
 *  - `PARTS.sheet` binds to the single shared Handlebars template.
 */
const { HandlebarsApplicationMixin } = foundry.applications.api;
const ItemSheetV2                    = foundry.applications.sheets.ItemSheet;

/**
 * Universal item sheet for all SR3 item types.
 * Routes layout to the shared item template via `context.type`.
 *
 * @extends {HandlebarsApplicationMixin(ItemSheetV2)}
 */
export class SR3ItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {

  // ── FOUNDRY CONFIGURATION ─────────────────────────────────────────────────

  /**
   * Default display options:
   *  - classes: used by CSS to scope `.sr3 .sheet .item` selectors
   *  - position: default pixel dimensions for the item sheet window
   *  - resizable: user can drag-resize the window
   *  - submitOnChange: any change to an input immediately persists to the document
   */
  static DEFAULT_OPTIONS = {
    classes:  ["sr3", "sheet", "item"],
    position: { width: 520, height: 560 },
    window:   { resizable: true },
    form:     { submitOnChange: true }
  };

  /**
   * PARTS maps part IDs to their Handlebars template paths.
   * "sheet" is the single root part for this sheet — the entire UI lives here.
   * The template uses `{{#if (eq type "weapon")}}` conditionals to render
   * the correct fields for each item type.
   */
  static PARTS = {
    sheet: { template: "systems/sr3/templates/item/item-sheet.hbs" }
  };

  // ── DATA PREP ─────────────────────────────────────────────────────────────

  /**
   * Prepare template context for the item sheet.
   * Injects the item document, its system data, flags, and type string.
   *
   * @param {object} options - Render options passed from Foundry lifecycle
   * @returns {object} context - Template data object
   * @returns {Item}   context.item   - The full Item document (access .name, .img, etc.)
   * @returns {object} context.system - Item's system data (the DataModel instance;
   *                                    e.g. for a weapon: .power, .damageLevel, .mode…)
   * @returns {object} context.flags  - Item's flags (module-specific metadata)
   * @returns {string} context.type   - Item type string ("weapon", "armor", "ammo", etc.)
   *                                    Used in the template for conditional rendering.
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);

    context.item   = this.item;
    context.system = this.item.system;
    context.flags  = this.item.flags;

    // context.type drives {{#if (eq type "weapon")}} blocks in the template.
    // Each item type renders its own field subset — no JS per-type logic needed.
    context.type   = this.item.type;

    return context;
  }
}
