/**
 * CharacterDataModel — Player Character (Shadowrun 3rd Edition)
 *
 * SR3 attributes: Body, Quickness, Strength, Charisma, Intelligence,
 * Willpower, Essence (6.0 base), Reaction (derived), Magic (Awakened only).
 *
 * Reaction = floor((Quickness + Intelligence) / 2) + augmentation bonus.
 * Stored as base + augmented to allow manual overrides.
 *
 * Specialty Dice Pools (derived at sheet render time):
 *   Combat Pool = floor((Quickness + Intelligence + Willpower) / 2)
 *   Spell Pool   = floor((Intelligence + Willpower + Magic) / 3)
 *   Hacking Pool = floor((Intelligence + MPCP) / 3)
 *   Astral Pool  = floor((Intelligence + Charisma + Willpower) / 2)
 *   Control Pool = Reaction (riggers/drone operators)
 *   Karma Pool   = current karma pool dice (spendable reserve for rerolls)
 *
 * Wound modifiers are TN additions (not dice penalties):
 *   Light: +0 (no modifier per SR3 — some tables house-rule +1)
 *   Moderate: +1 TN
 *   Serious: +2 TN
 *   Deadly: +3 TN
 */
export class CharacterDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    // Helper: active skill with optional specialization
    const skill = (initial = 0) => new fields.SchemaField({
      value:          new fields.NumberField({ initial, min: 0, max: 12, integer: true }),
      specialization: new fields.StringField({ initial: "" })
    });

    return {

      // ── IDENTITY ──────────────────────────────────────────────────────────
      handle:    new fields.StringField({ initial: "" }),
      metatype:  new fields.StringField({ initial: "human",
        choices: ["human", "elf", "dwarf", "ork", "troll",
                  // Metavariant placeholder — actual metatypes via free text
                  "other"] }),
      archetype: new fields.StringField({ initial: "" }),
      gender:    new fields.StringField({ initial: "" }),
      age:       new fields.StringField({ initial: "" }),
      height:    new fields.StringField({ initial: "" }),
      weight:    new fields.StringField({ initial: "" }),
      ethnicity: new fields.StringField({ initial: "" }),
      // SR3 reputation: Street rep + Notoriety
      reputation: new fields.SchemaField({
        street:     new fields.NumberField({ initial: 0, min: 0, integer: true }),
        notoriety:  new fields.NumberField({ initial: 0, min: 0, integer: true })
      }),

      // ── ATTRIBUTES ────────────────────────────────────────────────────────
      // All natural max 6 (metatype modifiers handled separately).
      // augmented = total bonus from all installed ware.
      attributes: new fields.SchemaField({
        body:          new fields.SchemaField({
          base:      new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        quickness:     new fields.SchemaField({
          base:      new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        strength:      new fields.SchemaField({
          base:      new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        charisma:      new fields.SchemaField({
          base:      new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        intelligence:  new fields.SchemaField({
          base:      new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        willpower:     new fields.SchemaField({
          base:      new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        // Essence: 6.0 base, reduced by cyberware/bioware. Float, 2dp.
        essence:       new fields.NumberField({ initial: 6.0, min: 0, max: 6 }),
        // Reaction: floor((QUI+INT)/2) + augmented. Base stored for display.
        reaction: new fields.SchemaField({
          base:      new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        // Magic: 0 = mundane. Awakened only. Reduced by Essence loss.
        magic: new fields.SchemaField({
          base:      new fields.NumberField({ initial: 0, min: 0, max: 12, integer: true }),
          augmented: new fields.NumberField({ initial: 0, min: 0, integer: true })
        })
      }),

      // ── DAMAGE TRACK ──────────────────────────────────────────────────────
      // SR3 staged damage: L/M/S/D boxes. Physical and Stun separate.
      // Max per track = 10 boxes (divided: L=3, M=3, S=3, D=1).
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

      // ── INITIATIVE ────────────────────────────────────────────────────────
      // Base: Reaction + sum(d6s). Passes: subtract 10 each pass.
      // Extra dice from wired reflexes, boosted reflexes, etc.
      initiativeDice: new fields.NumberField({ initial: 1, min: 1, max: 4, integer: true }),
      // Astral initiative dice (Awakened)
      astralInitDice: new fields.NumberField({ initial: 2, integer: true }),
      // VR initiative dice (deckers in hot-sim)
      matrixInitDice: new fields.NumberField({ initial: 3, integer: true }),

      // ── SPECIALTY POOLS ───────────────────────────────────────────────────
      // Current pool dice remaining for this combat turn (not maximums).
      // Maximums are computed getters. Stored as current allocation.
      pools: new fields.SchemaField({
        combat:  new fields.SchemaField({
          current: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        spell: new fields.SchemaField({
          current: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        hacking: new fields.SchemaField({
          current: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        astral: new fields.SchemaField({
          current: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        control: new fields.SchemaField({
          current: new fields.NumberField({ initial: 0, min: 0, integer: true })
        }),
        // Karma Pool: spendable dice to reroll failed tests
        karma: new fields.SchemaField({
          current: new fields.NumberField({ initial: 0, min: 0, integer: true }),
          max:     new fields.NumberField({ initial: 0, min: 0, integer: true })
        })
      }),

      // ── MATRIX / DECK ─────────────────────────────────────────────────────
      matrix: new fields.SchemaField({
        // Cyberdeck stats (pulled from equipped deck gear item for display)
        mpcp:      new fields.NumberField({ initial: 0, min: 0, integer: true }),
        bod:       new fields.NumberField({ initial: 0, min: 0, integer: true }),
        sensor:    new fields.NumberField({ initial: 0, min: 0, integer: true }),
        masking:   new fields.NumberField({ initial: 0, min: 0, integer: true }),
        evasion:   new fields.NumberField({ initial: 0, min: 0, integer: true }),
        hardening: new fields.NumberField({ initial: 0, min: 0, integer: true }),
        deckModel: new fields.StringField({ initial: "" }),
        // Decking mode: physical/VR/hot-sim
        deckMode:  new fields.StringField({ initial: "physical",
          choices: ["physical", "vr", "hotSim"] }),
        // Security Tally: accumulated over the run (resets on host exit)
        securityTally: new fields.NumberField({ initial: 0, min: 0, integer: true })
      }),

      // ── ACTIVE SKILLS ─────────────────────────────────────────────────────
      skills: new fields.SchemaField({

        // COMBAT
        pistols:          skill(),
        smgs:             skill(),
        rifles:           skill(),
        heavyWeapons:     skill(),
        shotguns:         skill(),
        assaultRifles:    skill(),
        sniperRifles:     skill(),
        machineGuns:      skill(),
        blades:           skill(),
        clubs:            skill(),
        unarmedCombat:    skill(),
        throwingWeapons:  skill(),
        exoticMelee:      skill(),
        exoticRanged:     skill(),
        launchedWeapons:  skill(),

        // PHYSICAL
        athletics:        skill(),   // Running, swimming, climbing in SR3
        stealth:          skill(),
        biotech:          skill(),
        demolitions:      skill(),
        electronics:      skill(),
        etiquette:        skill(),
        forgery:          skill(),
        interrogation:    skill(),
        lockpicking:      skill(),
        magicBackground:  skill(),
        negotiation:      skill(),
        perception:       skill(),
        pilotingGround:   skill(),
        pilotingAir:      skill(),
        pilotingWater:    skill(),
        pilotingAnthro:   skill(),
        rescue:           skill(),
        survival:         skill(),
        technicalSkills:  skill(),

        // SOCIAL
        con:              skill(),
        intimidation:     skill(),
        leadership:       skill(),
        streetEtiquette:  skill(),
        corporateEtiquette: skill(),
        tribEtiquette:    skill(),

        // MAGIC (zero for mundanes)
        sorcery:          skill(),   // Spellcasting + counterspelling
        conjuring:        skill(),   // Summoning + banishing
        enchanting:       skill(),
        assensing:        skill(),
        astralCombat:     skill(),

        // TECHNICAL
        cracking:         skill(),   // Hacking in SR3
        computer:         skill(),
        cybertechnology:  skill(),
        electronicWarfare: skill(),

        // VEHICLE
        riggerDriving:    skill(),

        // BUILD / REPAIR
        armorsmith:       skill(),
        weaponsmith:      skill(),
        mechanicalRepair: skill(),
        electricalRepair: skill(),
        computerRepair:   skill()
      }),

      // Knowledge and language skills (free-form arrays)
      knowledgeSkills: new fields.ArrayField(new fields.SchemaField({
        name:           new fields.StringField({ initial: "" }),
        category:       new fields.StringField({ initial: "street",
          choices: ["street", "academic", "interest", "professional"] }),
        value:          new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
        specialization: new fields.StringField({ initial: "" })
      })),

      languageSkills: new fields.ArrayField(new fields.SchemaField({
        name:   new fields.StringField({ initial: "" }),
        value:  new fields.NumberField({ initial: 1, min: 1, max: 12, integer: true }),
        native: new fields.BooleanField({ initial: false })
      })),

      // ── MAGIC ─────────────────────────────────────────────────────────────
      awakened: new fields.SchemaField({
        type: new fields.StringField({ initial: "none",
          choices: ["none", "fullMage", "physicalAdept", "shaman",
                    "aspectMage", "aspectShaman"] }),
        tradition:   new fields.StringField({ initial: "" }),   // Hermetic / Shaman totem
        totem:       new fields.StringField({ initial: "" }),
        mentor:      new fields.StringField({ initial: "" }),
        // Power Points: Magic attribute's worth, spent on adept powers
        powerPoints: new fields.SchemaField({
          total: new fields.NumberField({ initial: 0, min: 0, integer: true }),
          spent: new fields.NumberField({ initial: 0, min: 0, integer: true })
        })
      }),

      // ── NUYEN / LIFESTYLE ─────────────────────────────────────────────────
      nuyen:     new fields.NumberField({ initial: 0, min: 0, integer: true }),
      lifestyle: new fields.StringField({ initial: "street",
        choices: ["street", "squatter", "low", "middle", "high", "luxury"] }),

      // ── KARMA ─────────────────────────────────────────────────────────────
      karma: new fields.SchemaField({
        current: new fields.NumberField({ initial: 0, min: 0, integer: true }),
        total:   new fields.NumberField({ initial: 0, min: 0, integer: true })
      }),

      // ── PRIORITY CHARGEN (A-E per category) ───────────────────────────────
      priorities: new fields.SchemaField({
        metatype:   new fields.StringField({ initial: "E",
          choices: ["A", "B", "C", "D", "E"] }),
        attributes: new fields.StringField({ initial: "D",
          choices: ["A", "B", "C", "D", "E"] }),
        magic:      new fields.StringField({ initial: "C",
          choices: ["A", "B", "C", "D", "E"] }),
        skills:     new fields.StringField({ initial: "B",
          choices: ["A", "B", "C", "D", "E"] }),
        resources:  new fields.StringField({ initial: "A",
          choices: ["A", "B", "C", "D", "E"] })
      }),

      // ── NOTES ─────────────────────────────────────────────────────────────
      background: new fields.HTMLField({ initial: "" }),
      notes:      new fields.HTMLField({ initial: "" }),
      gmNotes:    new fields.HTMLField({ initial: "" })
    };
  }

  // ── COMPUTED GETTERS ────────────────────────────────────────────────────

  /** Total value of an attribute (base + augmented) */
  attr(name) {
    const a = this.attributes[name];
    if (!a) return 0;
    if (typeof a === "object" && a.base !== undefined) return a.base + (a.augmented ?? 0);
    return a;
  }

  /** Derived Reaction = floor((QUI+INT)/2) + augmented bonus */
  get derivedReaction() {
    return Math.floor((this.attr("quickness") + this.attr("intelligence")) / 2)
      + (this.attributes.reaction.augmented ?? 0);
  }

  /** Combat Pool = floor((QUI+INT+WIL) / 2) */
  get combatPoolMax() {
    return Math.floor((this.attr("quickness") + this.attr("intelligence") + this.attr("willpower")) / 2);
  }

  /** Spell Pool = floor((INT+WIL+MAG) / 3) */
  get spellPoolMax() {
    return Math.floor((this.attr("intelligence") + this.attr("willpower") + this.attr("magic")) / 3);
  }

  /** Hacking Pool = floor((INT+MPCP) / 3) */
  get hackingPoolMax() {
    return Math.floor((this.attr("intelligence") + this.matrix.mpcp) / 3);
  }

  /** Astral Combat Pool = floor((INT+CHA+WIL) / 2) */
  get astralPoolMax() {
    return Math.floor((this.attr("intelligence") + this.attr("charisma") + this.attr("willpower")) / 2);
  }

  /** Control Pool = Reaction */
  get controlPoolMax() {
    return this.derivedReaction;
  }

  /**
   * Wound modifier to TN:
   * SR3: worst damage level taken determines the modifier.
   *   L = +0  M = +1  S = +2  D = +3
   * (Some tables use +1 per level above Light; RAW is tiered as above.)
   */
  get woundTNModifier() {
    if (this.damage.physical.deadly > 0 || this.damage.stun.deadly > 0) return 3;
    if (this.damage.physical.serious > 0 || this.damage.stun.serious > 0) return 2;
    if (this.damage.physical.moderate > 0 || this.damage.stun.moderate > 0) return 1;
    return 0;
  }

  /** Physical damage track: total boxes filled (L×1 + M×2 + S×3 + D×10 conceptually, but count boxes) */
  get physicalDamageBoxes() {
    const d = this.damage.physical;
    return d.light + d.moderate + d.serious + d.deadly;
  }

  /** Stun damage track boxes filled */
  get stunDamageBoxes() {
    const d = this.damage.stun;
    return d.light + d.moderate + d.serious + d.deadly;
  }

  /** Is this character Awakened? */
  get isAwakened() {
    return this.awakened.type !== "none" && this.attr("magic") > 0;
  }

  /** Is this a physical adept? */
  get isAdept() {
    return this.awakened.type === "physicalAdept";
  }

  /** Remaining adept Power Points */
  get powerPointsRemaining() {
    return this.awakened.powerPoints.total - this.awakened.powerPoints.spent;
  }

  /** Effective Magic rating: base - floor(6 - Essence) */
  get effectiveMagic() {
    const essenceLoss = Math.floor(6 - this.attr("essence"));
    return Math.max(0, this.attr("magic") - essenceLoss);
  }

  /** Initiative base (Reaction) */
  get initiativeBase() {
    return this.derivedReaction;
  }
}
