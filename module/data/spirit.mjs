/**
 * SpiritDataModel — Spirit actor data model (Shadowrun 3rd Edition).
 *
 * ── SR3 SPIRIT OVERVIEW ──────────────────────────────────────────────────────
 * Spirits in SR3 are astral entities summoned and bound by Awakened characters.
 * Force is the primary stat — most attributes equal Force:
 *   Body = Force, Quickness = Force, Strength = Force, Charisma = Force,
 *   Intelligence = Force, Willpower = Force, Essence = Force, Reaction = Force,
 *   Magic = Force
 *
 * Some spirit types modify base attributes (City Spirit: Reaction = Force+2, etc.)
 * — set these overrides directly in the attributes sub-schema.
 *
 * ── SPIRIT TYPES (SR3 p.249, Shaman Companion) ───────────────────────────────
 * Two main categories in SR3:
 *
 *   nature:    Shamanic spirits — tied to a totem's domain or a nature domain.
 *              Types depend on shaman's totem and the spirit's environment:
 *              City spirits, Forest spirits, Land spirits, Sky spirits, Water spirits,
 *              Wind spirits, Plains spirits, etc.
 *              Nature spirits cannot leave their domain type.
 *
 *   elemental: Hermetic spirits — summoned by ritual (Hermetic Elementals).
 *              Fire, Earth, Air, Water, Man elementals.
 *              Bound to the mage's will; can operate in any environment.
 *              Ritual drain: Body resist → (Force÷2) drain code.
 *
 *   guardian:  Guardian Spirits — protect a specific location (Watcher spirits
 *              are weak guardians; bound guardian spirits are more powerful).
 *
 *   mentor:    Mentor Spirits (SR3 Companion) — provide guidance and bonuses
 *              to shamans; they don't fight but give dice pool modifiers.
 *
 *   toxic:     Toxic spirits — corrupted nature spirits; serve toxic shamans.
 *
 *   shadow:    Shadow spirits / Toxic variants from polluted environments.
 *
 *   insect:    Insect spirits (Bug City / SR3 lore) — alien entities that
 *              possess humans; extremely dangerous.
 *
 *   other:     Custom, unique, or setting-specific spirits.
 *
 * ── SERVICES (SR3 p.256) ─────────────────────────────────────────────────────
 * When a spirit is summoned, it owes a number of services to the summoner.
 * Each task the spirit performs (combat, skill test, spell aid, patrol, etc.)
 * costs 1 service. When services run out, the spirit is free (and may leave
 * or attack the summoner, depending on its nature and the summoner's reputation).
 *
 * Summoning drain: summoner resists (Force÷2, rounded up) Stun drain.
 * The spirit's services = successes on the Conjuring test.
 *
 * ── MATERIALIZATION (SR3 p.258) ──────────────────────────────────────────────
 * Spirits exist in astral space unless they materialize to the physical world.
 * In astral form: invisible, intangible to physical beings, can pass through walls.
 * Materialized: fully physical, can interact with physical world, visible.
 * Taking damage in materialized form reduces Force (reflected in attribute changes).
 * Transition costs 1 service.
 *
 * ── DAMAGE TRACK ─────────────────────────────────────────────────────────────
 * Spirits use a simplified damage track — only one track (not physical/stun split).
 * SR3 p.260: spirits are destroyed when they fill their damage track.
 * Track size = 10 boxes (L=3, M=3, S=3, D=1) — same as PC characters.
 * Damage to spirits heals when they dematerialize; at Force÷2 boxes per day.
 */
export class SpiritDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── CLASSIFICATION ──────────────────────────────────────────────────────
      // spiritType: determines which domain the spirit is tied to, available
      // powers, and whether it's a shamanic (nature) or hermetic (elemental) entity.
      spiritType: new fields.StringField({ initial: "nature",
        choices: ["nature", "elemental", "guardian", "mentor", "toxic",
                  "shadow", "insect", "other"] }),

      // domain: the specific spirit domain or element.
      // For nature spirits: "city", "forest", "land", "sky", "water", "plains", etc.
      // For elementals: "fire", "earth", "air", "water", "man"
      // For others: describe the spirit's nature or origin here.
      domain: new fields.StringField({ initial: "" }),

      // ── FORCE ──────────────────────────────────────────────────────────────
      // force: the primary rating driving all spirit statistics.
      // Higher Force = more powerful spirit, higher drain on summoner.
      // All attributes DEFAULT to Force; individual overrides can be set in attributes.
      // Summoner should set force FIRST, then adjust individual attributes if needed.
      force: new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),

      // ── SERVICES ───────────────────────────────────────────────────────────
      // services: tracks how many tasks this spirit will perform for the summoner.
      // total:     services granted at summoning (= successes on Conjuring test)
      // remaining: current services left; decrements as the spirit acts
      // When remaining reaches 0, the spirit is free to leave (or fight).
      services: new fields.SchemaField({
        total:     new fields.NumberField({ initial: 1, min: 0, integer: true }),
        remaining: new fields.NumberField({ initial: 1, min: 0, integer: true })
      }),

      // summoner: reference to the Awakened character who controls this spirit.
      // Free-form text (Actor name or ID) — used for display only, not enforced.
      summoner: new fields.StringField({ initial: "" }),

      // ── ATTRIBUTES ─────────────────────────────────────────────────────────
      // All attributes default to Force. Override specific values for:
      //   - Spirit type bonuses (City Spirit: Reaction = Force+2)
      //   - Damage reduction (taking L/M/S/D damage reduces effective stats)
      //   - Special abilities (Guardian spirits may have higher Willpower)
      // Note: all stored as plain numbers (not {base, augmented} like PC CharacterDataModel)
      // since spirits don't have cyberware and their stats are directly derived from Force.
      attributes: new fields.SchemaField({
        body:         new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),
        quickness:    new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),
        strength:     new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),
        charisma:     new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),
        intelligence: new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),
        willpower:    new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),
        // essence: equals Force for spirits (they are magical beings)
        essence:      new fields.NumberField({ initial: 4.0, min: 0, max: 12 }),
        // reaction: most spirits = Force; City Spirits = Force+2 (set this directly)
        reaction:     new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true }),
        // magic: equals Force — spirits are inherently magical
        magic:        new fields.NumberField({ initial: 4, min: 1, max: 12, integer: true })
      }),

      // ── DAMAGE ─────────────────────────────────────────────────────────────
      // Single damage track (spirits don't separate physical/stun like PCs).
      // SR3: spirits track all damage on one L/M/S/D track.
      // When destroyed (D filled), the spirit is banished back to astral space;
      // if its essence was depleted, it is permanently destroyed.
      damage: new fields.SchemaField({
        light:    new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
        moderate: new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
        serious:  new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),
        deadly:   new fields.NumberField({ initial: 0, min: 0, max: 1, integer: true })
      }),

      // ── INNATE POWERS ──────────────────────────────────────────────────────
      // powers: list of this spirit's innate abilities.
      // All spirits have: Materialization, Astral Form, Elemental Attack (type-specific)
      // Additional powers depend on spiritType, domain, and Force.
      // Examples: Alienation, Animal Control, Armor, Accident, Binding,
      //           Engulf, Fear, Guard, Noxious Breath, Search, Silence.
      powers: new fields.ArrayField(new fields.SchemaField({
        name:  new fields.StringField({ initial: "" }),
        notes: new fields.StringField({ initial: "" })
      })),

      // materialized: whether the spirit is currently manifesting in physical space.
      // false = astral form (invisible, intangible, cannot physically interact)
      // true  = materialized (physical presence, visible, can attack/be attacked)
      // Switching costs 1 service; the Combat Tracker can track this.
      materialized: new fields.BooleanField({ initial: false }),

      description: new fields.HTMLField({ initial: "" }),
      notes:       new fields.StringField({ initial: "" })
    };
  }

  // ── COMPUTED GETTERS ───────────────────────────────────────────────────────

  /**
   * Combat Pool maximum for this spirit.
   *
   * SR3: Combat Pool = floor((Quickness + Intelligence + Willpower) / 2)
   * For most spirits where all attributes = Force:
   *   combatPoolMax = floor((Force + Force + Force) / 2) = floor(3×Force / 2)
   * Example: Force 6 spirit → Combat Pool max = 9
   *
   * @returns {number} Maximum Combat Pool dice available per turn
   */
  get combatPoolMax() {
    const a = this.attributes;
    return Math.floor((a.quickness + a.intelligence + a.willpower) / 2);
  }

  /**
   * Base initiative score for this spirit (Reaction attribute).
   * Initiative = Reaction + nd6 (spirits roll 2d6 initiative by default).
   * The combat tracker adds the d6 rolls; this provides the base.
   *
   * @returns {number} Spirit's Reaction attribute (base initiative component)
   */
  get initiativeBase() {
    return this.attributes.reaction;
  }
}
