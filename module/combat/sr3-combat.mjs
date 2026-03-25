/**
 * SR3Combat — Custom combat tracker for Shadowrun 3rd Edition.
 *
 * ── SR3 INITIATIVE SYSTEM ───────────────────────────────────────────────────
 * Unlike D&D-style combat where each creature acts once per round, SR3 uses
 * an initiative pass system within a single combat turn:
 *
 *   1. Roll initiative: Score = Reaction + sum(initiative dice, 1d6 each)
 *      Example: Reaction 5, 2 init dice → 5 + [4] + [2] = 11
 *   2. All combatants act in descending score order (highest first).
 *   3. After everyone acts: subtract 10 from all scores.
 *   4. Anyone still above 0 gets another action (next pass).
 *   5. Continue until all scores ≤ 0, then re-roll for the next turn.
 *
 * Initiative dice (extra d6s beyond the base 1):
 *  - Wired Reflexes 1 → +1 die (+1 Reaction)
 *  - Wired Reflexes 2 → +2 dice (+2 Reaction)
 *  - Wired Reflexes 3 → +3 dice (+3 Reaction)
 *  - Boosted Reflexes → +1d6 (no Reaction bonus)
 *  - Synaptic Booster → similar to wired, from Man & Machine
 *  - Spells (e.g. Increase Reaction, Quickness spells) can also add dice
 *
 * The `initCurrent` flag tracks each combatant's score through the passes,
 * while `initiative` (Foundry's native field) holds the original rolled score
 * for display and re-sort at the start of each pass.
 *
 * ── COMBAT POOL ─────────────────────────────────────────────────────────────
 * SR3 Combat Pool is separate from initiative and refreshes each combat turn
 * (not each pass). Tracking Combat Pool current/max is handled on the
 * CharacterSheet and CharacterDataModel — the combat class only handles
 * initiative pass mechanics.
 */
import { SR3Roll } from "../dice/sr3-roll.mjs";

/**
 * SR3 combat document class — extends Foundry's built-in Combat.
 *
 * Overrides initiative rolling to use SR3Roll.rollInitiative and stores
 * SR3-specific pass tracking in combatant flags (flags.sr3.*).
 *
 * Registered in sr3.mjs:
 *   CONFIG.Combat.documentClass = SR3Combat;
 *
 * @extends {Combat}
 */
export class SR3Combat extends Combat {

  // ── INITIATIVE ────────────────────────────────────────────────────────────

  /**
   * Roll SR3 initiative for one or more combatants.
   *
   * SR3 formula: Initiative Score = Reaction + sum(initiativeDice × d6)
   *
   * Reads from the actor's system data:
   *  - `sys.derivedReaction` — for Characters (computed getter on CharacterDataModel)
   *  - `sys.attributes.reaction` — for NPCs (stored flat value on NpcDataModel)
   *  - `sys.initiativeDice` — extra d6s from wired reflexes, etc. (default: 1)
   *
   * Stores results on the combatant document under `flags.sr3`:
   *  - `initBase`    — Reaction value used as the base
   *  - `initDice`    — number of d6s rolled
   *  - `initRolls`   — array of individual d6 results (e.g. [4, 2])
   *  - `initScore`   — original rolled score (Reaction + sum of dice)
   *  - `initCurrent` — current score after subtracting 10 per pass; decrements
   *                     each time `nextPass()` is called
   *
   * Also sends a chat message showing the roll breakdown.
   *
   * @param {string|string[]} ids     - Combatant IDs to roll initiative for
   * @param {object}          options - Optional Foundry options (formula override, etc.)
   * @returns {Promise<void>}
   */
  async rollInitiative(ids, options = {}) {
    // Normalize to array — Foundry can call this with a single ID string
    if (!Array.isArray(ids)) ids = [ids];

    const updates = [];
    for (const id of ids) {
      const combatant = this.combatants.get(id);
      if (!combatant?.actor) continue;

      const sys  = combatant.actor.system;
      let base   = 0;
      let dice   = 1;

      // Determine base Reaction and number of initiative dice.
      // PC characters use the `derivedReaction` getter (floor((QUI+INT)/2) + augmented).
      // NPC actors store a flat `attributes.reaction` number for simplicity.
      if (sys.derivedReaction !== undefined) {
        // Character (PC) — use the computed derived Reaction
        base = sys.derivedReaction ?? sys.attributes?.reaction ?? 1;
        dice = sys.initiativeDice ?? 1;  // Extra dice from wired reflexes etc.
      } else if (sys.attributes?.reaction !== undefined) {
        // NPC — flat Reaction attribute
        base = sys.attributes.reaction;
        dice = sys.initiativeDice ?? 1;
      } else {
        // Fallback for actor types without Reaction (spirits use Force, etc.)
        base = 1;
      }

      // Roll: base + sum(dice × d6)
      const { score, rolls } = await SR3Roll.rollInitiative(base, dice);

      updates.push({
        _id:        id,
        initiative: score,     // Foundry's native sort field — set to initial score
        flags: {
          sr3: {
            initBase:    base,   // Reaction used
            initDice:    dice,   // How many d6 were rolled
            initRolls:   rolls,  // Individual d6 results for display
            initScore:   score,  // Original score (never decremented)
            initCurrent: score   // Current score — decremented by 10 each pass
          }
        }
      });

      // Post initiative roll to chat so all players can see it
      // Format: "Shadowrunner Initiative: 5 + [4] + [2] = 11"
      const diceStr = rolls.map(r => `[${r}]`).join(" ");
      await ChatMessage.create({
        content: `<strong>${combatant.name}</strong> Initiative: ${base} + ${diceStr} = <strong>${score}</strong>`,
        speaker: { alias: combatant.name }
      });
    }

    // Batch update all combatants in one call for efficiency
    if (updates.length) {
      await this.updateEmbeddedDocuments("Combatant", updates);
    }
  }

  /**
   * Advance to the next initiative pass.
   *
   * SR3 rule: After all combatants have acted in the current pass, subtract 10
   * from every combatant's current initiative score. Combatants with a score
   * still above 0 take another action; those at ≤ 0 are done for this turn.
   *
   * The GM calls this after everyone with the current highest init has acted,
   * or via a dedicated "Next Pass" button in the combat tracker UI.
   *
   * After updating scores, the turn counter resets to 0 (highest remaining
   * score acts first in the new pass).
   *
   * @returns {Promise<void>}
   */
  async nextPass() {
    const updates = [];
    for (const combatant of this.combatants) {
      // Use flags.sr3.initCurrent for current pass score; fall back to
      // the Foundry `initiative` field if the flag isn't set yet
      const current = combatant.flags?.sr3?.initCurrent ?? combatant.initiative ?? 0;
      const next    = current - 10;   // SR3 p.113: subtract 10 each pass
      updates.push({
        _id: combatant.id,
        flags: { sr3: { initCurrent: next } }
      });
    }

    // Apply all score decrements in one batch update
    await this.updateEmbeddedDocuments("Combatant", updates);

    // Reset turn counter to 0 — the combatant with the highest remaining
    // initCurrent acts first in the new pass (Foundry sorts by `initiative`)
    await this.update({ turn: 0 });

    ui.notifications.info("SR3 | Combat pass: initiative scores reduced by 10.");
  }
}

/**
 * SR3CombatTracker — Custom CombatTracker UI for Shadowrun 3rd Edition.
 *
 * Extends Foundry's built-in CombatTracker sidebar panel to add SR3-specific
 * controls. Currently extends the base class with a hook point for future
 * "Next Pass" button injection into the tracker header.
 *
 * Registered in sr3.mjs:
 *   CONFIG.ui.combat = SR3CombatTracker;
 *
 * @extends {foundry.applications.ui.CombatTracker}
 */
export class SR3CombatTracker extends foundry.applications.ui.CombatTracker {

  /**
   * Extend the right-click context menu options for combatant entries.
   * Base options (Roll Initiative, Remove, etc.) are inherited via super.
   *
   * TODO: Add "Next Pass" context option here to call combat.nextPass().
   * Currently returns unmodified super options.
   *
   * @returns {object[]} Array of context menu option objects
   */
  _getEntryContextOptions() {
    const options = super._getEntryContextOptions();
    // Future: add { name: "Next Pass", icon: "...", callback: ... }
    return options;
  }
}
