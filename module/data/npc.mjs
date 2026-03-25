/**
 * NpcDataModel — Non-Player Character actor data model (Shadowrun 3rd Edition).
 *
 * ── SR3 NPC DESIGN PHILOSOPHY ────────────────────────────────────────────────
 * In SR3, NPCs use the same core rulebook mechanics as PCs — the same attributes,
 * the same Combat Pool formula, the same damage track — but GMs rarely need the
 * full depth of a PC character sheet to run an encounter.
 *
 * This model is intentionally streamlined:
 *   - All 9 core attributes (matches CharacterDataModel, enabling pool formulas)
 *   - Pre-computed pools (GM can fill these in directly or let getters derive them)
 *   - No full skill tree — skills tracked as free-form HTML notes for fast lookup
 *   - No cyberware sub-system — Essence tracks implant load, but individual pieces
 *     are only tracked for significant NPCs (bosses, recurring contacts)
 *   - Threat level for encounter management without requiring full stat blocks
 *
 * For major NPCs and recurring villains, consider using CharacterDataModel instead,
 * which supports the full skill list, cyberware, and priority chargen tracking.
 *
 * ── SR3 NPC ATTRIBUTES (SR3 p.35-44) ─────────────────────────────────────────
 * All nine SR3 attributes apply:
 *   Body (B):         physical durability; damage soak and physical tests
 *   Quickness (Q):    agility and reaction speed; initiative and ranged combat
 *   Strength (S):     raw physical power; melee damage and lifting
 *   Charisma (C):     personal magnetism; social tests, conjuring (shamans)
 *   Intelligence (I): perception, memory, and reasoning; default TN modifier
 *   Willpower (W):    mental fortitude; drain resistance, fear tests, morale
 *   Essence (E):      life force; starts at 6.0, reduced by cyberware
 *   Reaction (R):     derived = floor((Q+I)÷2); base initiative; dodge tests
 *   Magic (M):        only for Awakened characters; 0 for mundane NPCs
 *
 * ── SR3 COMBAT POOL (SR3 p.45) ───────────────────────────────────────────────
 * Combat Pool = floor((Quickness + Intelligence + Willpower) ÷ 2)
 * Refreshes each initiative pass. Split between offense and defense each turn:
 *   Offensive: add to attack roll (reduce TN or add dice — player's choice)
 *   Defensive: add to defense roll (dodge/soak)
 * Typical street thug: Q3 I3 W3 → Combat Pool = floor(9÷2) = 4
 *
 * ── SR3 KARMA POOL (SR3 p.244) ───────────────────────────────────────────────
 * Karma Pool is a reserve of dice NPCs can spend to reroll failed tests. Typically 0-3.
 *   - May be spent to re-roll a failed test (keep best result)
 *   - Can "push the limit" (spend for automatic success)
 *   - Boss-level NPCs may have 4-6 Karma Pool for big confrontations
 *
 * ── SR3 WOUND TN MODIFIER (SR3 p.123-124) ────────────────────────────────────
 * Damage ADDS to target numbers for all tests:
 * Wound levels impose TN modifiers on ALL tests:
 *   Light     damage: +0 (no penalty; minor injuries)
 *   Moderate  damage: +1 to all TNs
 *   Serious   damage: +2 to all TNs
 *   Deadly    damage: +3 to all TNs (NPC likely incapacitated)
 *
 * Note: SR3 tracks BOTH Physical and Stun tracks, with the highest filled level
 * determining the TN modifier. A Moderately stunned NPC has the same +1 TN penalty
 * as one who is Moderately wounded.
 *
 * ── INITIATIVE DICE (SR3 p.113) ──────────────────────────────────────────────
 * Base initiative = Reaction + 1d6 for most characters.
 * Cyberware and magic add extra dice:
 *   Wired Reflexes 1: +1d6 (1 extra die)
 *   Wired Reflexes 2: +2d6 (2 extra dice; very fast)
 *   Wired Reflexes 3: +3d6 (3 extra dice; street sam elite)
 *   Synaptic Booster: +1d6 per level
 *   Adept Power:      +1d6 per level (Increased Reflexes)
 * initiativeDice stores total dice rolled (including the base 1d6).
 */
export class NpcDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── IDENTITY ────────────────────────────────────────────────────────────
      // archetype: the NPC's role or function (e.g. "Street Samurai", "Fixer", "Cop")
      // Used for display and encounter flavor, not for mechanical lookups.
      archetype:   new fields.StringField({ initial: "" }),

      // metatype: the NPC's species — human, elf, dwarf, ork, or troll.
      // Metatype affects attribute maximums (SR3 p.48-52):
      //   Elf: CHA max 8; ORC: STR max 8, BOD max 8; Troll: STR/BOD max 10, +1 Armor
      // This field is free-form text to allow non-standard entries (drake, free spirit, etc.)
      metatype:    new fields.StringField({ initial: "human" }),

      // affiliation: faction, gang, corporation, or organization this NPC belongs to.
      // e.g. "Lone Star", "Yakuza", "Aztechnology Security", "Halloweeners"
      affiliation: new fields.StringField({ initial: "" }),

      // threat: GM encounter management rating — not a SR3 rules term, GM-facing only.
      //   goon:   cannon fodder; 1-2 cp, low skills — take down quickly
      //   low:    standard guard or street thug; CP 3-5
      //   medium: skilled opponent; CP 5-7; likely has wired reflexes
      //   high:   dangerous professional; CP 7-9; wired reflex 2+, cyberware
      //   elite:  top-tier operative; CP 9+; corp special forces, professional killer
      //   boss:   major encounter centerpiece; 4-6 Karma Pool, exceptional stats
      threat: new fields.StringField({ initial: "low",
        choices: ["goon", "low", "medium", "high", "elite", "boss"] }),

      // ── CORE ATTRIBUTES ─────────────────────────────────────────────────────
      // All 9 SR3 attributes. Reaction is stored directly (set by GM based on Q+I÷2,
      // or overridden for cyberware/magic bonuses).
      // Reaction is also stored here for the NPC to support direct roll lookups.
      attributes: new fields.SchemaField({
        body:         new fields.NumberField({ initial: 3, min: 1, max: 12, integer: true }),
        quickness:    new fields.NumberField({ initial: 3, min: 1, max: 12, integer: true }),
        strength:     new fields.NumberField({ initial: 3, min: 1, max: 12, integer: true }),
        charisma:     new fields.NumberField({ initial: 3, min: 1, max: 12, integer: true }),
        intelligence: new fields.NumberField({ initial: 3, min: 1, max: 12, integer: true }),
        willpower:    new fields.NumberField({ initial: 3, min: 1, max: 12, integer: true }),
        // essence: starts at 6.0; each cyberware piece reduces it (SR3 p.43).
        // Magic maximum = floor(Essence) for Awakened NPCs.
        essence:      new fields.NumberField({ initial: 6.0, min: 0, max: 6 }),
        // reaction: derived = floor((Q+I)÷2), but GM can override for cyberware/spell bonuses.
        // Used as base initiative score and dodge test attribute.
        reaction:     new fields.NumberField({ initial: 3, min: 1, max: 12, integer: true }),
        // magic: 0 for mundane NPCs. Shamans/mages/adepts have Magic = current level.
        magic:        new fields.NumberField({ initial: 0, min: 0, max: 12, integer: true })
      }),

      // ── DICE POOLS ──────────────────────────────────────────────────────────
      // pools.combat: pre-filled Combat Pool for fast reference.
      // Derivable via combatPoolMax getter, but storing explicitly allows GM override
      // for unusual NPCs (spirits, enhanced combatants, etc.)
      //
      // pools.karma: Karma Pool dice — spendable reserve to reroll failed tests.
      // Boss NPCs: 2-4. Elites: 1-2. Goons: 0.
      pools: new fields.SchemaField({
        combat:  new fields.NumberField({ initial: 0, min: 0, integer: true }),
        karma:   new fields.NumberField({ initial: 0, min: 0, integer: true })
      }),

      // ── DAMAGE TRACK ────────────────────────────────────────────────────────
      // SR3 NPCs use the full two-track damage system: Physical and Stun.
      // Both tracks have the same structure (L×3, M×3, S×3, D×1).
      // The worst filled level across BOTH tracks determines the TN modifier.
      //
      // Physical damage: caused by lethal weapons, fire, falling, etc.
      //   When Deadly Physical is filled → NPC is dying (needs stabilization).
      //
      // Stun damage: non-lethal — from blunt weapons, stun bolts, gas, etc.
      //   When Deadly Stun is filled → NPC is unconscious (not dead).
      //   When Stun track overflows → excess converts to Physical damage.
      damage: new fields.SchemaField({
        physical: new fields.SchemaField({
          light:    new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
          moderate: new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
          serious:  new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
          deadly:   new fields.NumberField({ initial: 0, min: 0, max: 1, integer: true })
        }),
        stun: new fields.SchemaField({
          light:    new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
          moderate: new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
          serious:  new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
          deadly:   new fields.NumberField({ initial: 0, min: 0, max: 1, integer: true })
        })
      }),

      // ── INITIATIVE ──────────────────────────────────────────────────────────
      // initiativeDice: total number of d6s rolled for initiative.
      // Base = 1 (everyone rolls 1d6 + Reaction by default).
      // Wired Reflexes, Synaptic Booster, and adept powers add extra dice.
      // Initiative score = Reaction + sum of dice rolled.
      // Each pass, subtract 10 from score; act again if score > 0.
      initiativeDice: new fields.NumberField({ initial: 1, min: 1, max: 4, integer: true }),

      // ── SKILLS (free-form) ──────────────────────────────────────────────────
      // skillNotes: HTML summary of this NPC's relevant skills.
      // Written as "Skill Name: Value" for quick reading during combat.
      // Example: "Pistols: 5, Unarmed: 4, Stealth: 3, Sorcery: 6 (Shamanic)"
      // Full skill tracking with defaulting/complementary/specialization is
      // only on CharacterDataModel; NPCs keep this simple.
      skillNotes: new fields.HTMLField({ initial: "" }),

      // ── GEAR SUMMARY (free-form) ─────────────────────────────────────────────
      // gearNotes: HTML summary of weapons, armor, and key equipment.
      // Example: "Ares Predator IV (heavy pistol 8M, 15 rnds EX-ex), Armor Jacket (5/3)"
      // Full item tracking is left for significant NPCs; goons use this summary.
      gearNotes: new fields.HTMLField({ initial: "" }),

      // ── FINANCES ────────────────────────────────────────────────────────────
      nuyen: new fields.NumberField({ initial: 0, min: 0, integer: true }),

      description: new fields.HTMLField({ initial: "" }),
      notes:       new fields.HTMLField({ initial: "" }),
      gmNotes:     new fields.HTMLField({ initial: "" })
    };
  }

  // ── COMPUTED GETTERS ───────────────────────────────────────────────────────

  /**
   * Derived Reaction: floor((Quickness + Intelligence) ÷ 2).
   *
   * SR3 p.44: Reaction is the only derived attribute in SR3.
   * It serves as both the initiative base score AND the dodge test attribute.
   * This getter provides the base value; Reaction can exceed this with cyberware
   * (e.g. Reaction Enhancers, Synaptic Booster) — in that case, set attributes.reaction
   * directly to the augmented value.
   *
   * @returns {number} Base derived Reaction before cyberware augmentation
   */
  get derivedReaction() {
    return Math.floor((this.attributes.quickness + this.attributes.intelligence) / 2);
  }

  /**
   * Maximum Combat Pool for this NPC.
   *
   * SR3 p.45: Combat Pool = floor((Quickness + Intelligence + Willpower) ÷ 2).
   * Refreshes at the start of each initiative pass.
   * The GM splits available Combat Pool between attack and defense each turn.
   *
   * Example: Typical guard (Q3 I3 W3) → floor(9÷2) = 4 dice
   *          Street sam (Q5 I4 W4)    → floor(13÷2) = 6 dice
   *
   * @returns {number} Total Combat Pool dice available per initiative pass
   */
  get combatPoolMax() {
    const a = this.attributes;
    return Math.floor((a.quickness + a.intelligence + a.willpower) / 2);
  }

  /**
   * TN modifier from wound damage.
   *
   * SR3 p.123-124: Damage adds to target numbers — NOT reduces dice pool.
   * Worst severity across BOTH Physical and Stun tracks determines the penalty.
   *
   * This modifier is added to ALL tests the NPC makes:
   *   +0 for Light or no damage
   *   +1 for Moderate (at least one Moderate box filled on either track)
   *   +2 for Serious (at least one Serious box filled on either track)
   *   +3 for Deadly (NPC is on their last legs — extremely impaired)
   *
   * @returns {number} TN modifier to add to ALL target numbers for this NPC
   */
  get woundTNModifier() {
    const p = this.damage.physical;
    const s = this.damage.stun;
    if (p.deadly > 0 || s.deadly > 0) return 3;
    if (p.serious > 0 || s.serious > 0) return 2;
    if (p.moderate > 0 || s.moderate > 0) return 1;
    return 0;
  }
}
