/**
 * VehicleSheet — Vehicle and Drone actor sheet for Shadowrun 3rd Edition.
 *
 * ── DESIGN PHILOSOPHY ────────────────────────────────────────────────────────
 * Vehicle sheets display the SR3 vehicle stat block (Handling/Speed/Accel/
 * Body/Armor/Sensor/Pilot/Sig), the damage track, mounted weapons, and
 * the current operator (rigged or manual control).
 *
 * Drones share this sheet but conditionally show drone-specific fields
 * (autonomousMode, riggingTN) via the `isDrone` context flag.
 *
 * The sheet is intentionally simple — vehicles don't have skills, attributes
 * in the PC sense, or pools. Complexity lives in the rigger's character sheet
 * and the VehicleDataModel's computed getters.
 *
 * ── VEHICLE DAMAGE ────────────────────────────────────────────────────────────
 * Vehicles use a 10-box damage track (not the L/M/S/D grid of characters).
 * The `takeDamage` action increments boxes by 1; the `repair` action resets to 0.
 * The damageLevel getter on VehicleDataModel derives the level from box count:
 *   1-3=L, 4-6=M, 7-9=S, 10=Destroyed
 *
 * ── DRONE vs VEHICLE ─────────────────────────────────────────────────────────
 * Both use VehicleDataModel and this sheet. Template uses `{{#if isDrone}}`
 * conditionals to show autonomousMode toggle and riggingTN field for drones.
 * Crewed vehicles show the pilot/operator section (actorId, rigged toggle).
 *
 * ── GEAR ON VEHICLES ─────────────────────────────────────────────────────────
 * Gear items can be embedded in a vehicle actor (sensors, smuggling
 * compartments, medical kits installed in the vehicle, etc.).
 * These are passed as context.gear for display on the sheet's equipment section.
 *
 * @extends {HandlebarsApplicationMixin(ActorSheetV2)}
 */
const { HandlebarsApplicationMixin } = foundry.applications.api;
const ActorSheetV2                   = foundry.applications.sheets.ActorSheet;

export class VehicleSheet extends HandlebarsApplicationMixin(ActorSheetV2) {

  /**
   * Default application configuration for the vehicle sheet.
   *
   * Slightly wider and taller than the spirit sheet to accommodate the
   * stat block, weapons table, and damage tracker.
   * submitOnChange: true saves field edits without explicit Submit button.
   */
  static DEFAULT_OPTIONS = {
    classes:  ["sr3", "sheet", "actor", "vehicle"],
    position: { width: 560, height: 620 },
    window:   { resizable: true },
    form:     { submitOnChange: true }
  };

  /**
   * Single-part template — no tab navigation for vehicles.
   * All vehicle data (stats, weapons, damage, operator) on one sheet.
   */
  static PARTS = {
    sheet: { template: "systems/sr3/templates/actor/vehicle-sheet.hbs" }
  };

  // ── DATA PREP ─────────────────────────────────────────────────────────────

  /**
   * Prepare rendering context for the vehicle actor sheet.
   *
   * Resolves derived values (isDrone flag, damage level string) and
   * collects embedded gear items for display on the sheet.
   *
   * @param {object} options - ApplicationV2 render options
   * @returns {Promise<object>} Rendering context containing:
   *   - actor        {SR3Actor}         The vehicle actor document
   *   - system       {VehicleDataModel} All vehicle data fields
   *   - isDrone      {boolean}  True if vehicleType is "drone" (shows drone controls)
   *   - damageLevel  {string}   Current damage severity: "none","L","M","S","D"
   *   - gear         {Item[]}   Embedded gear items (sensors, tools, etc.)
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const sys     = this.actor.system;

    context.actor       = this.actor;
    context.system      = sys;
    context.isDrone     = sys.isDrone;       // controls drone-specific template sections
    context.damageLevel = sys.damageLevel;   // "none"|"L"|"M"|"S"|"D" — for CSS/display
    // Gear items embedded in this vehicle (sensors, medical kits, smuggling compartments)
    context.gear        = this.actor.items.filter(i => i.type === "gear");

    return context;
  }

  // ── ACTIONS ──────────────────────────────────────────────────────────────

  /**
   * Register DOM event listeners after the sheet renders.
   *
   * Two damage management actions:
   *   take-damage: add 1 box to the damage track (manual hit tracking)
   *   repair:      reset damage track to 0 (full repair complete)
   *
   * @param {object} context - Prepared rendering context
   * @param {object} options - ApplicationV2 render options
   */
  _onRender(context, options) {
    super._onRender(context, options);
    const html = this.element;

    // Increment damage by 1 box (represents one hit landing on the vehicle)
    html.querySelectorAll("[data-action='take-damage']").forEach(el => {
      el.addEventListener("click", ev => this._onTakeDamage(ev));
    });

    // Full repair — reset damage.boxes to 0 (vehicle is restored to operational status)
    html.querySelectorAll("[data-action='repair']").forEach(el => {
      el.addEventListener("click", async () => {
        await this.actor.update({ "system.damage.boxes": 0 });
      });
    });
  }

  /**
   * Increment the vehicle's damage track by one box.
   *
   * Called when the GM manually applies damage to the vehicle (e.g. after a
   * weapon hit resolves). Maximum is 10 boxes (Box 10 = Destroyed).
   *
   * Note: this is a simple +1 button for manual tracking. A more complete
   * implementation would include a damage resolution dialog (Power vs Body+Armor).
   * For now, the GM calculates damage externally and clicks to record it.
   *
   * SR3 vehicle damage result:
   *   Boxes 1-3:  Light   — +1 TN to Handling
   *   Boxes 4-6:  Moderate — +2 TN to Handling; performance degraded
   *   Boxes 7-9:  Serious  — +4 TN to Handling; Speed halved
   *   Box 10:     Destroyed — vehicle non-functional; crash if moving
   *
   * @param {MouseEvent} event - Click event from the Take Damage button
   */
  async _onTakeDamage(event) {
    event.preventDefault();
    const sys     = this.actor.system;
    const current = sys.damage.boxes;
    // Cap at 10 — box 10 is "Destroyed"; can't take more structural damage beyond that
    const newVal  = Math.min(10, current + 1);
    await this.actor.update({ "system.damage.boxes": newVal });
  }
}
