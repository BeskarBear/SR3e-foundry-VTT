/**
 * NpcSheet — NPC actor sheet for Shadowrun 3rd Edition.
 *
 * Streamlined compared to the PC CharacterSheet — NPCs in SR3 don't need the
 * full priority chargen UI, skill specialization editors, magic/matrix tabs,
 * or pool reset buttons that players use during play. GMs need quick access
 * to stats and gear, not a full character management interface.
 *
 * Three-tab layout:
 *  - stats: Core attributes (Body/QUI/STR/CHA/INT/WIL/Essence/Reaction),
 *           damage track (Physical + Stun), and weapon list with roll buttons
 *  - gear:  Generic gear and cyberware list
 *  - notes: GM notes / background text
 *
 * NPC rolls:
 *  - Attribute rolls: roll flat attribute value at TN 4 + wound modifier
 *  - Uses SR3Roll.rollPool(0, attrVal, tn) — skill=0 triggers defaulting mode
 *    but the TN is NOT further modified for defaulting (NPCs always "default")
 */
import { SR3Roll } from "../dice/sr3-roll.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const ActorSheetV2                   = foundry.applications.sheets.ActorSheet;

/**
 * NPC sheet — simplified actor sheet for non-player characters.
 *
 * Provides 3 tabs (stats / gear / notes) vs the PC's 6 tabs.
 * Derived combat values (Reaction, Combat Pool, wound TN modifier) are
 * computed from the NpcDataModel getters and displayed read-only.
 *
 * @extends {HandlebarsApplicationMixin(ActorSheetV2)}
 */
export class NpcSheet extends HandlebarsApplicationMixin(ActorSheetV2) {

  // ── FOUNDRY CONFIGURATION ─────────────────────────────────────────────────

  /**
   * Default display options:
   *  - 600×650 is narrower/shorter than the PC sheet (760×870) — NPCs don't
   *    need as much vertical real estate without the skill list
   *  - submitOnChange: any field edit auto-saves immediately
   */
  static DEFAULT_OPTIONS = {
    classes:  ["sr3", "sheet", "actor", "npc"],
    position: { width: 600, height: 650 },
    window:   { resizable: true },
    form:     { submitOnChange: true }
  };

  /**
   * Single Handlebars template for the entire NPC sheet.
   * Uses `{{tabs}}` partial to switch between stats/gear/notes panels.
   */
  static PARTS = {
    sheet: { template: "systems/sr3/templates/actor/npc-sheet.hbs" }
  };

  /**
   * Tab definition:
   *  - "primary" tab group with three tabs: stats, gear, notes
   *  - initial: "stats" — opens on stats tab by default
   */
  static TABS = {
    primary: {
      initial: "stats",
      tabs: [
        { id: "stats" },   // Attributes, damage, and weapon rolls
        { id: "gear"  },   // Generic gear and cyberware
        { id: "notes" }    // GM background text
      ]
    }
  };

  // ── DATA PREP ─────────────────────────────────────────────────────────────

  /**
   * Prepare template context for the NPC sheet.
   * Unlike the PC sheet, NPCs only need core combat-relevant derived values —
   * no skill pool breakdowns, no specialty pools, no chargen data.
   *
   * @param {object} options - Foundry render options
   * @returns {object} context
   * @returns {Actor}  context.actor        - Full Actor document
   * @returns {object} context.system       - NpcDataModel system data
   * @returns {object} context.derived      - Computed combat values for display:
   *   .reaction:       Derived Reaction = floor((QUI+INT)/2) + augmented bonus
   *   .combatPoolMax:  Combat Pool max = floor((QUI+INT+WIL)/2) — split between offense/defense
   *   .woundTNMod:     Current wound TN modifier (0/+1/+2/+3 for None/L/M/S/D)
   * @returns {Item[]} context.weapons      - Equipped weapons (for roll buttons in stats tab)
   * @returns {Item[]} context.gear         - Generic gear items (for gear tab)
   * @returns {Item[]} context.cyberware    - Installed cyberware (for gear tab)
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const sys     = this.actor.system;

    context.actor  = this.actor;
    context.system = sys;

    // Derived combat values — computed from NpcDataModel getters, not stored directly.
    // These are read-only display values; NPCs cannot manually edit Reaction.
    context.derived = {
      reaction:      sys.derivedReaction,    // floor((QUI+INT)/2) + augmented
      combatPoolMax: sys.combatPoolMax,      // floor((QUI+INT+WIL)/2)
      woundTNMod:    sys.woundTNModifier     // 0 at None/L, +1 M, +2 S, +3 D
    };

    // Filtered item lists by type — NPCs only show weapons, gear, and cyberware
    // (no spells, programs, contacts, etc. — GMs can add those via item-sheet if needed)
    context.weapons   = this.actor.items.filter(i => i.type === "weapon");
    context.gear      = this.actor.items.filter(i => i.type === "gear");
    context.cyberware = this.actor.items.filter(i => i.type === "cyberware");

    return context;
  }

  // ── EVENT LISTENERS ───────────────────────────────────────────────────────

  /**
   * Attach DOM event listeners after the sheet renders.
   * Called by Foundry's ApplicationV2 lifecycle after each render.
   *
   * @param {object} context - Template context (same object from _prepareContext)
   * @param {object} options - Foundry render options
   */
  _onRender(context, options) {
    super._onRender(context, options);
    const html = this.element;

    // Attribute roll buttons — click on any attribute label to roll it
    // Template: <button data-action="roll-attr" data-attr="body">Body</button>
    html.querySelectorAll("[data-action='roll-attr']").forEach(el => {
      el.addEventListener("click", ev => this._onRollAttr(ev));
    });

    // Item CRUD — create, edit (open item sheet), delete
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

  // ── ACTION HANDLERS ───────────────────────────────────────────────────────

  /**
   * Roll a flat attribute test for this NPC.
   *
   * SR3 rule: NPCs typically roll attribute at a base TN (usually 4) with
   * any wound TN modifier applied. Skill=0 is passed to SR3Roll.rollPool which
   * would normally add +4 to TN for "defaulting" — but since NPCs roll their
   * attribute directly (not "defaulting" in the PC sense), the TN is pre-set
   * to (4 + woundMod) without the extra defaulting penalty.
   *
   * @param {MouseEvent} event - Click event from attribute button
   */
  async _onRollAttr(event) {
    event.preventDefault();
    const attr    = event.currentTarget.dataset.attr;    // e.g. "body", "quickness"
    const sys     = this.actor.system;

    // NPC attributes may be flat numbers (not {base, augmented} schema like PCs)
    // NpcDataModel stores attributes as plain numbers for simplicity
    const attrVal = sys.attributes[attr] ?? 0;

    // Apply wound TN modifier — wound adds to TN
    const tn = 4 + (sys.woundTNModifier ?? 0);

    // skill=0 → SR3Roll.rollPool uses attribute at TN+4 (defaulting rule)
    // For NPCs this is acceptable since they roll raw attribute anyway
    const roll = await SR3Roll.rollPool(0, attrVal, tn, {
      rollLabel: attr,
      actor:     this.actor.name
    });
    await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor: this.actor }) });
  }

  /**
   * Create a new embedded item of the specified type.
   *
   * @param {MouseEvent} event - Click from [data-action="item-create"][data-type="..."]
   */
  async _onItemCreate(event) {
    event.preventDefault();
    const type = event.currentTarget.dataset.type;
    await this.actor.createEmbeddedDocuments("Item", [{ name: `New ${type}`, type }]);
  }

  /**
   * Open the item sheet for an embedded item.
   *
   * @param {MouseEvent} event - Click from [data-action="item-edit"] inside [data-item-id]
   */
  async _onItemEdit(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    this.actor.items.get(itemId)?.sheet?.render(true);
  }

  /**
   * Delete an embedded item (no confirmation dialog for NPCs — GMs move fast).
   *
   * @param {MouseEvent} event - Click from [data-action="item-delete"] inside [data-item-id]
   */
  async _onItemDelete(event) {
    event.preventDefault();
    const itemId = event.currentTarget.closest("[data-item-id]")?.dataset.itemId;
    const item   = this.actor.items.get(itemId);
    if (!item) return;
    await item.delete();
  }
}
