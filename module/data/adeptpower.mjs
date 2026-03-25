/**
 * AdeptPowerDataModel — Physical Adept power item (Shadowrun 3rd Edition).
 *
 * ── SR3 PHYSICAL ADEPT OVERVIEW (SR3 p.163-170) ──────────────────────────────
 * Physical Adepts (Adepts) are Awakened characters who channel Magic directly
 * into physical enhancement rather than spellcasting. They cannot cast spells
 * (unless they are Aspected Magicians, a separate type) but can push their
 * physical capabilities far beyond metahuman limits.
 *
 * Key mechanic: every Adept has a number of POWER POINTS equal to their
 * Magic attribute. These are spent on powers — each power has a fixed PP cost.
 * Power Points are PERMANENT purchases (unlike Karma points); lost only if
 * Magic attribute drops (e.g. from Essence loss due to cyberware).
 *
 *   Power Points available = Magic rating
 *   Total PP spent ≤ Magic (at all times)
 *
 * If an Adept installs cyberware that reduces Essence → Magic may drop →
 * powers may exceed available PP → GM adjudicates which powers are lost.
 *
 * ── POWER POINT COSTS (SR3 p.164-170) ────────────────────────────────────────
 * Powers cost between 0.25 and 2.0 Power Points:
 *   0.25 PP: Minor sensory and detection abilities (Astral Perception: 1 PP;
 *            but some low-grade awareness powers: 0.25 PP per level)
 *   0.5 PP:  Standard physical enhancements (Killing Hands base, Improved Ability 1)
 *   1.0 PP:  Major powers (Penetrating Strike, Mystic Armor 1, Pain Resistance 1)
 *   2.0 PP:  Elite/rare powers (limited to specific traditions or rare paths)
 *
 * LEVELED POWERS: many powers can be taken multiple times for stacking effect.
 *   Cost = ppCost × level.
 *   Example: Improved Ability adds +1 die per level to a single skill.
 *            Each level costs 0.5 PP. Level 3 = 1.5 PP total.
 *            Maximum level = 6 for most powers (SR3 p.165).
 *
 * NON-LEVELED: flat cost powers with binary on/off effect.
 *   Example: Killing Hands (1.0 PP), Adept Centering (1.0 PP),
 *            Magic Resistance (0.25 PP per die of resistance)
 *
 * ── POWER CATEGORIES (SR3 p.164) ─────────────────────────────────────────────
 *   combat:     Powers that enhance physical fighting ability.
 *               Examples: Killing Hands, Penetrating Strike, Killing Hands (Adv.)
 *               Wired Reflexes equivalent: Increased Reflexes (1-3 PP levels)
 *
 *   physical:   Movement and body enhancement.
 *               Examples: Athletics (swim/run/jump bonus), Traceless Walk,
 *               Skimming (walk on liquids), Wall Running
 *
 *   mental:     Cognitive and memory enhancement.
 *               Examples: Analytic Mind, Eidetic Memory, Enhanced Perception
 *
 *   social:     Social skill enhancements.
 *               Examples: Empathic Healing, Facial Sculpt (limited shapeshifting)
 *
 *   detection:  Sensory perception powers.
 *               Examples: Astral Perception (1 PP — see astral space!),
 *               Spatial Sense, Thermographic Vision (if not otherwise possessed)
 *
 *   other:      Unusual, tradition-specific, or custom adept powers.
 *
 * ── ACTIVATION TYPES ─────────────────────────────────────────────────────────
 *   passive:    Always active as long as the Adept has Magic > 0.
 *               No action required. Most physical enhancement powers are passive.
 *               Example: Mystic Armor (passive protection boost),
 *                        Improved Physical Attribute (permanent attribute boost)
 *
 *   active:     Must be declared active by the Adept — usually a free action.
 *               Effect lasts for the declared duration/turn.
 *               Example: Killing Hands (must declare "killing" before strike)
 *
 *   sustained:  Like spells — requires ongoing concentration.
 *               While sustained: +2 TN to all tests (same as spell sustaining!).
 *               A sustaining focus can hold one sustained power penalty-free.
 *               Example: Mystic Armor (some forms), Enhanced Strength (temporary)
 *
 * ── CYBERWARE INTERACTION ────────────────────────────────────────────────────
 * Physical Adept powers and cyberware STACK — an Adept CAN have both.
 * However, Essence loss from cyberware reduces Magic, which reduces available PP.
 * Most power builds avoid cyberware for this reason (going "Burnout" Adept is
 * a notable exception — sacrifice Magic for cyber power).
 */
export class AdeptPowerDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── CLASSIFICATION ──────────────────────────────────────────────────────
      // category: SR3 school of adept power. Used for sheet grouping/display.
      // See category overview in the file-level JSDoc.
      category: new fields.StringField({ initial: "combat",
        choices: ["combat", "physical", "mental", "social", "detection", "other"] }),

      // ── POWER POINT COST ────────────────────────────────────────────────────
      // ppCost: Power Point cost PER LEVEL (if leveled) or total flat cost.
      // Common values: 0.25, 0.5, 1.0, 1.5, 2.0
      // Non-leveled example: Killing Hands = 1.0 PP total
      // Leveled example: Improved Ability = 0.5 PP/level (level 3 = 1.5 PP)
      ppCost: new fields.NumberField({ initial: 0.5, min: 0 }),

      // isLeveled: whether this power can be purchased multiple times for
      // stacking bonuses. If true, total PP = ppCost × level.
      // If false, the power is binary (owned or not); PP = ppCost flat.
      isLeveled: new fields.BooleanField({ initial: false }),

      // level: current level of this power (only meaningful if isLeveled = true).
      // Most leveled powers cap at 6 (SR3 p.165), though some are lower.
      // The totalPP getter uses this to compute actual PP expenditure.
      level: new fields.NumberField({ initial: 1, min: 1, max: 6, integer: true }),

      // ── EFFECT ──────────────────────────────────────────────────────────────
      // effect: free-form description of what this power does mechanically.
      // Write it as a quick-reference for the GM: stat changes, dice pools,
      // TN modifications, or behavioral rules.
      // Example: "+1 die per level to Athletics (Running, Swimming, Jumping)"
      //          "Melee/unarmed attacks deal Deadly damage to spirits/astral forms"
      //          "+1 Initiative Die per level (max +3d6 total with cyberware)"
      effect: new fields.StringField({ initial: "" }),

      // ── ACTIVATION ──────────────────────────────────────────────────────────
      // activation: when/how the power is active. See activation overview above.
      activation: new fields.StringField({ initial: "passive",
        choices: ["passive", "active", "sustained"] }),

      // active: for "active" and "sustained" powers — is this power currently on?
      // Toggled by the player during play. Passive powers ignore this field.
      // For sustained powers, the sheet adds +2 TN when this is true.
      active: new fields.BooleanField({ initial: false }),

      // ── GENERAL ─────────────────────────────────────────────────────────────
      source:      new fields.StringField({ initial: "SR3" }),
      description: new fields.HTMLField({ initial: "" })
    };
  }

  // ── COMPUTED GETTERS ───────────────────────────────────────────────────────

  /**
   * Total Power Points spent on this power.
   *
   * For leveled powers: totalPP = ppCost × level.
   * For flat powers: totalPP = ppCost (level is ignored).
   *
   * The character sheet sums totalPP across all adept powers and compares
   * to the character's current Magic attribute. If total > Magic, the
   * character has too much augmentation (Essence/Magic loss scenario).
   *
   * @returns {number} Total Power Points consumed by this power at its current level
   */
  get totalPP() {
    return this.isLeveled ? this.ppCost * this.level : this.ppCost;
  }
}
