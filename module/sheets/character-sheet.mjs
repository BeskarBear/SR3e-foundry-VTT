/**
 * CharacterSheet — Player character actor sheet for Shadowrun 3rd Edition.
 * Built on ApplicationV2 + ActorSheetV2 (Foundry v12+ architecture).
 *
 * ── SHEET LAYOUT — 6 TABS ────────────────────────────────────────────────────
 *   core:   Attributes, derived stats (Reaction, pools), wound tracks
 *           The primary combat reference; everything needed for a fight
 *
 *   skills: Full skill list (SKILL_ATTR map from PoolBuilderDialog),
 *           individual skill ratings, defaulting indicator
 *           Click any skill name to open the Pool Builder dialog
 *
 *   gear:   Weapons (with fire mode / reload buttons), armor, ammo,
 *           cyberware, general gear, contacts list
 *           All item management lives here
 *
 *   matrix: Cyberdeck stats (MPCP, BOD/SENSOR/MASKING/EVASION),
 *           programs list, Hacking Pool, Matrix run notes
 *           Only meaningful for Deckers (characters with a cyberdeck gear item)
 *
 *   magic:  Spells list, adept powers, astral pool, Sorcery/Conjuring pools
 *           Only meaningful for Awakened characters (sys.isAwakened = true)
 *           Adept powers visible when sys.isAdept = true
 *
 *   bio:    Character biography, backstory, contacts notes, GM notes
 *           Long-form text stored as HTML fields
 *
 * ── POOL SYSTEM ──────────────────────────────────────────────────────────────
 * SR3 has five dice pools (CharacterDataModel):
 *   Combat Pool  = floor((Q+I+W)÷2)  — all combat actions
 *   Spell Pool   = Magic×2 / Magic   — spellcasting / drain resist (Awakened only)
 *   Hacking Pool = floor((I+MPCP)÷3) — Matrix operations (Decker only)
 *   Astral Pool  = Magic×2           — astral combat and perception (Awakened only)
 *   Control Pool = Reaction          — vehicle operations (Rigger only)
 *
 * Pools refresh each initiative pass. The "Reset Pool" button sets current=max.
 *
 * ── SKILL ROLLS ──────────────────────────────────────────────────────────────
 * Clicking a skill opens the Pool Builder dialog (PoolBuilderDialog.show()):
 *   - Shows skill rating + linked attribute as dice pool
 *   - Lets player adjust pool dice (Combat Pool allocation, complementary skills)
 *   - Shows current TN (base 4 + wound TN modifier)
 *   - Supports specialization (+2 dice) and defaulting (+TN penalty)
 *
 * ── WEAPON ROLLS ─────────────────────────────────────────────────────────────
 * Ranged weapons first show the Fire Mode dialog (FireModeDialog.show()):
 *   - Player selects fire mode (SS/SA/BF/FA-N/FA-W)
 *   - Dialog shows Power modifier and recoil for the mode
 *   - Result is passed to Pool Builder with damage string in the label
 * Melee weapons skip the fire mode dialog and go directly to Pool Builder.
 *
 * @extends {HandlebarsApplicationMixin(ActorSheetV2)}
 */
import { SR3Roll }                       from "../dice/sr3-roll.mjs";
import { PoolBuilderDialog }             from "../apps/pool-builder.mjs";
import { FireModeDialog, ReloadDialog }  from "../apps/fire-mode-dialog.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const ActorSheetV2                   = foundry.applications.sheets.ActorSheet;

export class CharacterSheet extends HandlebarsApplicationMixin(ActorSheetV2) {

  /**
   * Default application configuration for the PC character sheet.
   *
   * 760×870 px gives enough space for the 6-tab layout with attributes,
   * pools, and item lists without excessive scrolling.
   * submitOnChange: true auto-saves all form inputs on change (no Submit button needed).
   */
  static DEFAULT_OPTIONS = {
    classes:  ["sr3", "sheet", "actor", "character"],
    position: { width: 760, height: 870 },
    window:   { resizable: true },
    form:     { submitOnChange: true }
  };

  /**
   * Single Handlebars template for the sheet.
   * Tab switching is handled client-side; all tab content is in one .hbs file
   * using `{{#if (eq activeTab "core")}}` conditionals (or CSS show/hide).
   */
  static PARTS = {
    sheet: { template: "systems/sr3/templates/actor/character-sheet.hbs" }
  };

  /**
   * Tab configuration. "primary" group controls the main 6-tab navigation.
   * initial: "core" means the core attributes tab shows on first open.
   */
  static TABS = {
    primary: {
      initial: "core",
      tabs: [
        { id: "core" },     // Attributes, derived stats, wound tracks
        { id: "skills" },   // Full skill list with roll buttons
        { id: "gear" },     // Weapons, armor, ammo, cyberware, gear
        { id: "matrix" },   // Cyberdeck, programs, Hacking Pool
        { id: "magic" },    // Spells, adept powers, magical pools
        { id: "bio" }       // Character bio, notes, GM notes
      ]
    }
  };

  // ── DATA PREP ─────────────────────────────────────────────────────────────

  /**
   * Prepare rendering context for the character sheet.
   *
   * Resolves all derived attributes and computed pools from getters on
   * CharacterDataModel, then splits items by type for display in each tab section.
   *
   * @param {object} options - ApplicationV2 render options
   * @returns {Promise<object>} Rendering context containing:
   *   - actor        {SR3Actor}            The character actor document
   *   - system       {CharacterDataModel}  All raw character data fields
   *   - flags        {object}              Actor flags (system-specific and external)
   *   - attrs        {object}  Resolved attribute values (after augmentation):
   *       body, quickness, strength, charisma, intelligence, willpower,
   *       essence (raw float), reaction (derived), magic (current)
   *   - derived      {object}  Computed stats:
   *       reaction        {number} floor((Q+I)÷2) base
   *       initiativeBase  {number} Reaction (+ cyberware bonuses)
   *       initiativeDice  {number} number of d6s to roll for initiative
   *       woundTNMod      {number} TN penalty from damage (0/1/2/3)
   *       combatPoolMax   {number} floor((Q+I+W)÷2)
   *       spellPoolMax    {number} Magic×2 (Awakened only)
   *       hackingPoolMax  {number} floor((I+MPCP)÷3) (Decker only)
   *       astralPoolMax   {number} Magic×2 (Awakened only)
   *       controlPoolMax  {number} Reaction (Rigger only)
   *       effectiveMagic  {number} current usable Magic (affected by Essence)
   *   - weapons       {Item[]}  Weapon items (all weapon types)
   *   - armor         {Item[]}  Armor items
   *   - ammo          {Item[]}  Ammo items
   *   - cyberware     {Item[]}  Cyberware items
   *   - spells        {Item[]}  Spell items (magic tab)
   *   - adeptPowers   {Item[]}  Adept power items (magic tab)
   *   - programs      {Item[]}  Matrix program items (matrix tab)
   *   - edgeFlaws     {Item[]}  Edge and Flaw items
   *   - contacts      {Item[]}  Contact items
   *   - gear          {Item[]}  General gear items
   *   - isAwakened    {boolean} True if character has Magic > 0 (shows magic tab)
   *   - isAdept       {boolean} True if character is a Physical Adept (shows adept powers)
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const sys     = this.actor.system;

    context.actor  = this.actor;
    context.system = sys;
    context.flags  = this.actor.flags;

    // Resolve attribute values (CharacterDataModel.attr() applies augmentations
    // from cyberware; base + augmented are stored in attributes.X.{base,aug})
    context.attrs = {
      body:         sys.attr("body"),
      quickness:    sys.attr("quickness"),
      strength:     sys.attr("strength"),
      charisma:     sys.attr("charisma"),
      intelligence: sys.attr("intelligence"),
      willpower:    sys.attr("willpower"),
      essence:      sys.attributes.essence ?? 6.0,  // raw float (e.g. 5.3 with cyberware)
      reaction:     sys.derivedReaction,
      magic:        sys.attr("magic")
    };

    // Computed derived stats — all computed from attribute getters
    context.derived = {
      reaction:        sys.derivedReaction,      // floor((Q+I)÷2) — base Reaction
      initiativeBase:  sys.initiativeBase,        // effective Reaction (with bonuses)
      initiativeDice:  sys.initiativeDice,        // d6s to roll (1 base + WR/SB/adept levels)
      woundTNMod:      sys.woundTNModifier,       // 0-3 — added to ALL target numbers
      combatPoolMax:   sys.combatPoolMax,          // floor((Q+I+W)÷2)
      spellPoolMax:    sys.spellPoolMax,           // Magic×2 (or 0 for non-Awakened)
      hackingPoolMax:  sys.hackingPoolMax,         // floor((I+MPCP)÷3) (0 without deck)
      astralPoolMax:   sys.astralPoolMax,          // Magic×2 (or 0 for non-Awakened)
      controlPoolMax:  sys.controlPoolMax,         // Reaction (used by riggers)
      effectiveMagic:  sys.effectiveMagic         // current Magic minus Essence-loss penalties
    };

    // Partition items by type for each tab section
    const items = this.actor.items;
    context.weapons     = items.filter(i => i.type === "weapon");
    context.armor       = items.filter(i => i.type === "armor");
    context.ammo        = items.filter(i => i.type === "ammo");
    context.cyberware   = items.filter(i => i.type === "cyberware");
    context.spells      = items.filter(i => i.type === "spell");
    context.adeptPowers = items.filter(i => i.type === "adeptpower");
    context.programs    = items.filter(i => i.type === "program");
    context.edgeFlaws   = items.filter(i => i.type === "edgeflaw");
    context.contacts    = items.filter(i => i.type === "contact");
    context.gear        = items.filter(i => i.type === "gear");

    // Awakened/Adept flags for conditional tab visibility
    context.isAwakened  = sys.isAwakened;  // Magic > 0 → show magic tab
    context.isAdept     = sys.isAdept;     // awakenedType = "adept" → show adept powers

    return context;
  }

  // ── ACTIONS ──────────────────────────────────────────────────────────────

  /**
   * Register all DOM event listeners after the sheet renders.
   *
   * Uses data-action attributes on HTML elements to dispatch to handler methods.
   * This pattern avoids hardcoded selectors and makes template changes safe.
   *
   * @param {object} context - Prepared rendering context (not typically used here)
   * @param {object} options - ApplicationV2 render options
   */
  _onRender(context, options) {
    super._onRender(context, options);
    const html = this.element;

    // Skill roll button — opens Pool Builder dialog with skill context
    html.querySelectorAll("[data-action='roll-skill']").forEach(el => {
      el.addEventListener("click", ev => this._onRollSkill(ev));
    });

    // Weapon roll button — fire mode dialog (ranged) then Pool Builder
    html.querySelectorAll("[data-action='roll-weapon']").forEach(el => {
      el.addEventListener("click", ev => this._onRollWeapon(ev));
    });

    // Reload weapon — opens the ReloadDialog for ammo selection
    html.querySelectorAll("[data-action='reload']").forEach(el => {
      el.addEventListener("click", ev => this._onReload(ev));
    });

    // Toggle equipped/installed state on armor and cyberware items
    html.querySelectorAll("[data-action='toggle-equipped']").forEach(el => {
      el.addEventListener("click", ev => this._onToggleEquipped(ev));
    });

    // Reset a dice pool to its maximum value (new initiative pass)
    html.querySelectorAll("[data-action='reset-pool']").forEach(el => {
      el.addEventListener("click", ev => this._onResetPool(ev));
    });

    // Item CRUD actions
    html.querySelectorAll("[data-action='item-create']").forEach(el => {
      el.addEventListener("click", ev => this._onItemCreate(ev));
    });
    html.querySelectorAll("[data-action='item-edit']").forEach(el => {
      el.addEventListener("click", ev => this._onItemEdit(ev));
    });
    html.querySelectorAll("[data-action='item-delete']").forEach(el => {
      el.addEventListener("click", ev => this._onItemDelete(ev));
    });
  }

  /**
   * Open the Pool Builder dialog for a skill roll.
   *
   * The Pool Builder (PoolBuilderDialog.show) handles the full SR3 dice math:
   *   - Skill rating + linked attribute as base pool
   *   - Wound TN modifier applied automatically to the TN
   *   - Player can adjust pool dice (Combat Pool allocation, complementary skills)
   *   - Defaulting (no skill) adds +4 to TN and uses attribute alone
   *   - Specialization bonus (+2 dice) handled inside the dialog
   *
   * Element data-attributes:
   *   data-skill: key matching CharacterDataModel.skills (e.g. "pistols")
   *   data-attr:  linked attribute key (e.g. "quickness")
   *
   * @param {MouseEvent} event - Click event from a roll-skill button
   */
  async _onRollSkill(event) {
    event.preventDefault();
    const el    = event.currentTarget;
    const skill = el.dataset.skill;
    const attr  = el.dataset.attr;

    await PoolBuilderDialog.show({
      actor:     this.actor,
      skill,
      attribute: attr,
      label:     skill,
    });
  }

  /**
   * Open the fire mode dialog (ranged) then Pool Builder for a weapon attack roll.
   *
   * Process for ranged weapons (ranged/thrown/grenade types):
   *   1. FireModeDialog.show() — player selects fire mode (SS/SA/BF/FA-N/FA-W)
   *      Returns { opt: { dmgStr, powerMod, recoilPenalty, ... } } or null if cancelled.
   *   2. PoolBuilderDialog.show() — pre-filled with weapon's linked skill and Quickness.
   *      The label includes the damage code string from the fire mode for reference.
   *
   * Process for melee weapons (no fire mode selection needed):
   *   1. PoolBuilderDialog.show() — directly with weapon's linked skill.
   *
   * The weapon's `linkedSkill` field (e.g. "pistols", "blades") determines which
   * skill to look up in the character's skill list for the pool calculation.
   *
   * @param {MouseEvent} event - Click event from a roll-weapon button
   */
  async _onRollWeapon(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    const weapon = this.actor.items.get(itemId);
    if (!weapon) return;

    // Ranged weapons need fire mode selection before building the pool
    const isRanged = ["ranged", "thrown", "grenade"].includes(weapon.system.weaponType);

    let fireModeResult = null;
    if (isRanged) {
      fireModeResult = await FireModeDialog.show(weapon, this.actor);
      if (!fireModeResult) return;  // player cancelled the dialog — abort roll
    }

    // Open Pool Builder; label shows damage code if fire mode was selected
    const skillName = weapon.system.linkedSkill || "pistols";
    await PoolBuilderDialog.show({
      actor:     this.actor,
      skill:     skillName,
      attribute: "quickness",
      label:     fireModeResult
        ? `${weapon.name} [${fireModeResult.opt.dmgStr}]`
        : weapon.name,
    });
  }

  /**
   * Open the reload dialog for a ranged weapon.
   *
   * ReloadDialog.show(weapon, actor) lets the player select which ammo item
   * to load, updating the weapon's `currentAmmo` and `ammoRemaining` fields.
   * Also copies ammo stat modifiers (powerMod, levelChange, noAutofire) to
   * the weapon so the fire mode dialog sees them on the next roll.
   *
   * @param {MouseEvent} event - Click event from a reload button
   */
  async _onReload(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    const weapon = this.actor.items.get(itemId);
    if (!weapon) return;
    await ReloadDialog.show(weapon, this.actor);
  }

  /**
   * Toggle equipped/installed state for an item.
   *
   * Detects which field to toggle:
   *   - Cyberware uses `system.installed` (installed vs owned-but-not-yet-implanted)
   *   - Armor and gear use `system.equipped` (worn vs in bag)
   *
   * Only equipped/installed items contribute to stats and damage resistance.
   * Un-equipped cyberware does NOT reduce Essence (useful for tracking owned ware).
   *
   * @param {MouseEvent} event - Click event from a toggle-equipped button
   */
  async _onToggleEquipped(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    const item   = this.actor.items.get(itemId);
    if (!item) return;
    // Use 'installed' for cyberware, 'equipped' for everything else
    const field = item.system.installed !== undefined ? "system.installed" : "system.equipped";
    await item.update({ [field]: !item.system[field.split(".")[1]] });
  }

  /**
   * Reset a dice pool to its maximum value.
   *
   * Called at the start of a new initiative pass (SR3 pools refresh each pass).
   * The pool name comes from `data-pool` attribute on the button element.
   *
   * Supported pool names: "combat", "spell", "hacking", "astral", "control"
   * Each pool's maximum is derived from the character's current attributes.
   *
   * @param {MouseEvent} event - Click event from a reset-pool button
   */
  async _onResetPool(event) {
    event.preventDefault();
    const pool   = event.currentTarget.dataset.pool;
    const sys    = this.actor.system;
    // Build lookup table for pool max getters
    const maxMap = {
      combat:  sys.combatPoolMax,
      spell:   sys.spellPoolMax,
      hacking: sys.hackingPoolMax,
      astral:  sys.astralPoolMax,
      control: sys.controlPoolMax
    };
    const max = maxMap[pool];
    if (max === undefined) return;  // unknown pool name — do nothing
    await this.actor.update({ [`system.pools.${pool}.current`]: max });
  }

  /**
   * Create a new embedded item of the specified type on this actor.
   *
   * The type is read from `data-type` attribute on the button element.
   * Foundry assigns a random ID and shows the new item's sheet automatically
   * (via the Foundry createEmbeddedDocuments lifecycle hook).
   *
   * @param {MouseEvent} event - Click event from an item-create button
   */
  async _onItemCreate(event) {
    event.preventDefault();
    const type = event.currentTarget.dataset.type;
    await this.actor.createEmbeddedDocuments("Item", [{
      name: `New ${type}`,
      type
    }]);
  }

  /**
   * Open an embedded item's sheet for editing.
   *
   * Looks up the item by the `data-item-id` attribute on the nearest ancestor
   * element with that attribute, then calls sheet.render(true) to open/focus it.
   *
   * @param {MouseEvent} event - Click event from an item-edit button
   */
  async _onItemEdit(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    const item   = this.actor.items.get(itemId);
    item?.sheet?.render(true);
  }

  /**
   * Permanently delete an embedded item from this actor, with confirmation.
   *
   * Shows a DialogV2.confirm popup before deleting to prevent accidental loss.
   * The delete is permanent — no undo in Foundry (without a backup/undo plugin).
   *
   * @param {MouseEvent} event - Click event from an item-delete button
   */
  async _onItemDelete(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    const item   = this.actor.items.get(itemId);
    if (!item) return;
    await foundry.applications.api.DialogV2.confirm({
      window:  { title: `Delete ${item.name}?` },
      content: `<p>Delete <strong>${item.name}</strong>? This cannot be undone.</p>`,
      yes:     { callback: async () => await item.delete() }
    });
  }
}
