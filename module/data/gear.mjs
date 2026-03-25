/**
 * GearDataModel — General equipment item data model (Shadowrun 3rd Edition).
 *
 * ── SR3 GEAR OVERVIEW ────────────────────────────────────────────────────────
 * "Gear" is the catch-all category for equipment that doesn't fit neatly into
 * Weapons, Armor, Cyberware, Ammo, Spells, or Contacts.
 *
 * This includes a wide range of runner essentials:
 *   - Electronics and comm gear (DocWagon, jammers, sensors)
 *   - Medical supplies (stimpatch, trauma kit, DocWagon contract)
 *   - Infiltration tools (sequencer, maglock bypass, gecko tape)
 *   - Surveillance and counter-surveillance equipment
 *   - Forgery and identity documents
 *   - Magical supplies (fetishes, foci, reagents)
 *   - Skillsofts and knowsofts (simsense chips loaded into the skull)
 *   - Cyberdecks — the SR3 hacking hardware (MPCP-based)
 *   - General survival and utility items
 *
 * ── SR3 MATRIX — CYBERDECKS (SR3 p.203-210, Matrix supplement) ───────────────
 * SR3 hacking is radically different from SR4+ Matrix:
 *   - The internet is a physical reality rendered in virtual space ("the Matrix")
 *   - Deckers jack in via a cyberjack and run programs on a CYBERDECK
 *   - The cyberdeck has four PERSONA programs: BOD, SENSOR, MASKING, EVASION
 *     These replace the decker's physical attributes while in the Matrix
 *   - All four persona programs have ratings capped by the deck's MPCP
 *
 * MPCP (Master Program Control Processor):
 *   - The core processing chip of a cyberdeck
 *   - Sets the MAXIMUM rating for all programs loaded on the deck
 *   - Also limits the number of ACTIVE programs that can run simultaneously
 *   - Higher MPCP = better programs, more flexibility, vastly higher cost
 *   - Typical street deck: MPCP 3-4. Corp black decks: MPCP 8+.
 *
 * Deck Persona Attributes (replace physical attributes while decking):
 *   BOD:      resists damage from Black ICE and system attacks (≈ Body)
 *   SENSOR:   detect hidden ICE and system anomalies (≈ Intelligence)
 *   MASKING:  avoid detection by system ICE and security spiders (≈ Charisma)
 *   EVASION:  dodge attacks from ICE during combat (≈ Quickness)
 *   HARDENING: armor rating vs damage — protects BOD (≈ armor)
 *
 * Hacking Pool = floor((Intelligence + MPCP) ÷ 3) — the decker's Combat Pool
 * equivalent for Matrix operations.
 *
 * ── SR3 SKILLSOFTS (SR3 p.296) ───────────────────────────────────────────────
 * Skillsofts are simsense-quality data chips that give temporary skill access:
 *   - Activesoft: provides a skill for physical actions (firearms, driving, etc.)
 *   - Knowsoft: provides knowledge skills (facts, language, lore)
 *   - Linguasoft: language skills (subset of Knowsoft)
 * Rating = effective skill level while chip is loaded (max ≈ 4-6 for quality chips).
 * Requires a Skillwire cyberware implant to use Activesofts.
 *
 * ── SR3 FOCI AND REAGENTS (SR3 p.183-195, Magic in the Shadows) ──────────────
 * Magical gear tracks the physical items that assist Awakened characters:
 *   focus:      bonded magical item that provides dice bonuses or sustaining.
 *               Examples: Sustaining Focus (holds a sustained spell),
 *                         Power Focus (adds to all magic dice pools),
 *                         Weapon Focus (enchanted weapon; damages astral beings)
 *   reagent:    raw magical material used in ritual sorcery and enchanting.
 *               Rating = magical potency of the material.
 *   magicSupplies: general magical components (incense, virgin materials, etc.)
 *                  Used in conjuring and spellcasting rituals.
 *
 * ── AVAILABILITY FORMAT (SR3) ────────────────────────────────────────────────
 * SR3 availability is written as "X/Y" where:
 *   X = Availability target number (roll to find/acquire)
 *   Y = Time interval between attempts (e.g. "24 hr", "1 wk", "2 dy")
 * Example: "4/24 hr" = TN 4 to find, try again every 24 hours if failed.
 * Legal status (legal/restricted/forbidden) affects availability and price.
 */
export class GearDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── CATEGORY ────────────────────────────────────────────────────────────
      // category: the item's type/function for sheet display grouping.
      //   electronics:   sensors, jammers, comm links, radios, recorders
      //   commlink:      personal communication devices (SR3 era: phones, PDAs)
      //   cyberdeck:     Matrix hacking hardware — see isCyberdeck subtype
      //   medical:       stimpatch, trauma kit, DocWagon contract, antidote
      //   disguise:      clothing, synthskin, SIN documentation, makeup
      //   explosives:    grenades, det cord, shaped charges, gas grenades
      //   survival:      respirators, gecko tape, rope, ration packs, grapple gun
      //   docsForgery:   false SINs, fake licenses, forged corporate IDs
      //   credstick:     electronic currency — named or anonymous nuyen carrier
      //   weaponMod:     accessories that don't change the weapon's core damage
      //                  (silencer, laser sight, smartgun adaptor, etc.)
      //   security:      security systems, locks, ID chips, motion sensors
      //   drone:         stand-alone drone item (not a drone actor); microdrone, spy bot
      //   skillsoft:     simsense chip for temporary skill access (Activesoft/Knowsoft)
      //   focus:         bonded magical item (Sustaining, Power, Weapon, Spellcasting focus)
      //   reagent:       raw magical material for rituals and enchanting
      //   magicSupplies: non-bonded ritual components (herbs, blood, symbolic items)
      //   surveillance:  microphones, optical bugs, tap detectors, signal scanners
      //   breaking:      infiltration tools (sequencer, maglock bypass, monofilament saw)
      //   misc:          anything else not covered by the above categories
      category: new fields.StringField({ initial: "electronics",
        choices: ["electronics", "commlink", "cyberdeck", "medical", "disguise",
                  "explosives", "survival", "docsForgery", "credstick",
                  "weaponMod", "security", "drone", "skillsoft", "focus",
                  "reagent", "magicSupplies", "surveillance", "breaking",
                  "misc"] }),

      // quantity: how many of this item the character has.
      // Tracked separately so a single gear entry can represent a stack.
      // Example: "3× Stimpatch" rather than three separate stimpatch items.
      quantity: new fields.NumberField({ initial: 1, min: 0, integer: true }),

      // rating: general-purpose quality/power rating for items that have one.
      // Meaning depends on category:
      //   Electronics: signal strength or detection quality (1-10)
      //   Medical: trauma kit rating (effectiveness of stabilization attempts)
      //   Skillsoft: effective skill level while loaded (1-6 typically)
      //   Focus: magical rating (bonus dice = focus rating; determines Force cap for Power Foci)
      //   Reagent/Magic Supplies: potency/purity
      //   Explosives: blast rating
      //   0 = no relevant rating
      rating: new fields.NumberField({ initial: 0, min: 0, integer: true }),

      // ── CYBERDECK SUBTYPE ────────────────────────────────────────────────────
      // isCyberdeck: true = treat this gear item as an SR3 cyberdeck with persona stats.
      // When true, the cyberdeck SchemaField fields are active and displayed.
      // All cyberdeck stats below are capped by the MPCP rating.
      isCyberdeck: new fields.BooleanField({ initial: false }),
      cyberdeck: new fields.SchemaField({
        // mpcp: Master Program Control Processor rating.
        // Sets the maximum rating for ALL programs on this deck.
        // Also caps number of simultaneously active programs.
        // The core bottleneck for a deck's power — higher = exponentially more expensive.
        mpcp: new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // bod: persona attribute — resists damage from ICE attacks and Matrix combat.
        // Equivalent to Body for Matrix purposes. Max = MPCP.
        bod: new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // sensor: persona attribute — detecting hidden ICE and scanning systems.
        // Equivalent to Intelligence/Perception for Matrix purposes. Max = MPCP.
        sensor: new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // masking: persona attribute — avoiding detection by ICE and security spiders.
        // Equivalent to Charisma/Stealth for Matrix purposes. Max = MPCP.
        masking: new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // evasion: persona attribute — dodging ICE attacks in Matrix combat.
        // Equivalent to Quickness/Dodge for Matrix purposes. Max = MPCP.
        evasion: new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // hardening: damage resistance for the persona — acts like armor vs ICE attacks.
        // Each point of Hardening reduces damage dice by 1. Max = MPCP.
        hardening: new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // activeSlots: number of programs currently loaded and running.
        // Maximum simultaneously active programs = MPCP (some interpretations allow MPCP÷2).
        // Tracked here for display; not auto-enforced.
        activeSlots: new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // model: manufacturer and model name of the cyberdeck.
        // Examples: "Fairlight Excalibur", "Novatech Navigator", "CMT Avatech"
        model: new fields.StringField({ initial: "" })
      }),

      // ── AVAILABILITY & LEGALITY ──────────────────────────────────────────────
      // avail: SR3 availability string "TN/time-interval".
      // Example: "4/24 hr" = TN 4, try every 24 hours; "10/1 wk" = rare, weekly tries.
      avail: new fields.StringField({ initial: "4/24 hr" }),
      cost:  new fields.NumberField({ initial: 0, min: 0, integer: true }),

      // legalStatus: SR3 legal classification.
      //   legal:      no special licensing required; openly bought/sold
      //   restricted: license or corporate ID required; police may investigate
      //   forbidden:  possession itself is illegal; black market only
      legalStatus: new fields.StringField({ initial: "legal",
        choices: ["legal", "restricted", "forbidden"] }),
      source: new fields.StringField({ initial: "SR3" }),

      // equipped: whether the character currently has this item on their person.
      // Cyberdecks, foci, and some gear only function when equipped/active.
      equipped:    new fields.BooleanField({ initial: true }),
      description: new fields.HTMLField({ initial: "" }),
      notes:       new fields.StringField({ initial: "" })
    };
  }
}
