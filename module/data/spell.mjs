/**
 * SpellDataModel — Spell item data model (Shadowrun 3rd Edition).
 *
 * ── SR3 SPELLCASTING OVERVIEW (SR3 p.147-180) ───────────────────────────────
 * Magic in SR3 is Hermetic (formulaic, from SR3 rulebooks) or Shamanic
 * (intuitive, guided by totem). Both use the same mechanics for casting:
 *
 *   1. CHOOSE FORCE: The mage declares a Force from 1 to their Magic rating
 *      (or up to 2× Magic for some spells — GM discretion / house rule).
 *      Higher Force = more powerful effect AND more drain.
 *
 *   2. SPELLCASTING ROLL: Sorcery skill + Magic vs TN (see below).
 *      Each net success beyond the target's resistance typically:
 *        - For combat spells: stages damage up by one level per success
 *        - For other spells: determines effect potency
 *
 *   3. TARGET NUMBER varies by spell category and type:
 *        - Direct combat (Mana):   TN = target's Willpower
 *        - Direct combat (Phys.):  TN = target's Body
 *        - Indirect combat:        TN = range modifier
 *        - Detection (active):     TN = target's Intelligence (Mana) or 4 (Physical)
 *        - Health:                 TN = target's Body (Mana) or Essence (Physical)
 *        - Illusion:               TN = target's Intelligence (Mana) or body/reaction
 *        - Manipulation:           TN varies by spell
 *
 *   4. TARGET RESISTS: roll their appropriate attribute (see spellType).
 *      Net hits by target reduce effect; ties favor defender.
 *
 *   5. DRAIN: after casting, mage resists with Willpower alone (SR3 p.162).
 *      Drain TN = 4 by default; if mage went over their Magic rating in Force,
 *      drain becomes Physical damage instead of Stun.
 *      Drain resistance is Willpower ONLY.
 *
 * ── MANA vs PHYSICAL (SR3 p.150) ─────────────────────────────────────────────
 * All SR3 spells are either Mana or Physical — this determines what they affect
 * and how they are resisted:
 *
 *   Mana:     Affects living minds and spirits; works in both physical and astral.
 *             Cannot affect non-living matter, drones, or vehicles.
 *             Resistance attribute: Willpower.
 *
 *   Physical: Affects the physical world — living or non-living matter.
 *             Can affect drones, vehicles, and unliving objects.
 *             Resistance attribute: Body.
 *             IMPORTANT: Physical spells do NOT work in astral space.
 *
 * ── DIRECT vs INDIRECT (SR3 p.155-158) ──────────────────────────────────────
 *   Direct:   The spell's energy strikes the target directly — no attack roll.
 *             Cannot be dodged (no Reaction defense). Cannot be blocked by armor.
 *             Resistance: target rolls Willpower (Mana) or Body (Physical) at TN 4.
 *             Most combat spells (Stunbolt, Manabolt) are Direct.
 *
 *   Indirect: The spell manifests as a physical phenomenon (fireball, lightning bolt).
 *             Target can actively dodge (Reaction at TN varies by range).
 *             If not dodged: target resists with Body + Impact armor.
 *             Examples: Fireball (area), Lightning Bolt (single), Acid Stream.
 *
 * ── DETECTION SPELL SUBTYPES (SR3 p.168) ────────────────────────────────────
 *   Active:   The caster actively reaches out; target may notice and resist.
 *             TN = target's Intelligence (Mana) or 4 (Physical). Opposed test.
 *
 *   Passive:  The spell informs the caster passively without reaching out.
 *             No resistance roll from target. Harder to block.
 *             Examples: Detect Enemies, Astral Sight (passive awareness).
 *
 * ── SPELL CATEGORIES (SR3 p.148) ─────────────────────────────────────────────
 *   Combat:        Attack spells — deal damage directly (Mana) or physically (Phys.).
 *                  Direct: Manabolt/Stunbolt, Manaball/Stunball
 *                  Indirect: Fireball, Acid Stream, Ice Sheet
 *
 *   Detection:     Sense-enhancing, clairvoyance, emotion/intention reading.
 *                  Examples: Detect Enemies, Clairvoyance, Mind Probe, Analyze Device
 *
 *   Health:        Healing and harmful biological effects.
 *                  Healing: Treat, Heal (Physical damage), Antidote Patch
 *                  Harmful: Slay, Bone Breaker (damage via biological disruption)
 *
 *   Illusion:      Create false sensory experiences. Single-sense or multi-sense.
 *                  Mana: only affects thinking beings; Physical: can affect sensors too.
 *                  Examples: Confusion, Phantasm, Invisibility, Nightmare
 *
 *   Manipulation:  Control matter, energy, or minds.
 *                  Mental: Control Emotions, Control Thoughts, Compel Truth
 *                  Physical: Levitate, Armor, Chaos (disrupt mechanical actions)
 *
 * ── SUSTAINED SPELLS (SR3 p.164) ─────────────────────────────────────────────
 * A Sustained spell requires the caster's ongoing concentration.
 * While ANY spell is sustained:
 *   - ALL tests the caster makes suffer a +2 TN penalty (not just magic tests).
 *   - Each sustained spell adds another +2 TN penalty (stacking).
 *   - A Sustaining Focus can hold one spell, freeing the caster from that penalty.
 *
 * ── DRAIN FORMULA NOTATION (SR3 p.162-163) ──────────────────────────────────
 * Drain codes are written as "(F÷X)D" where:
 *   F = Force of the spell as cast
 *   X = divisor (usually 2, sometimes 3 for safer spells)
 *   D = damage level code (L, M, S, or D)
 *
 * Examples:
 *   "(F÷2)M"  — Standard drain: Force÷2 at Moderate level
 *   "(F÷2+2)S" — Hard drain: Force÷2+2 at Serious level
 *   "(F÷3)L"  — Easy drain: Force÷3 at Light level
 *
 * If cast Force > caster's Magic rating, drain becomes Physical instead of Stun.
 * If net drain successes = 0, the mage still suffers the full drain damage.
 *
 * ── DAMAGE LEVEL CODING (SR3 p.124) ──────────────────────────────────────────
 * SR3 damage is coded as levels on the wound track:
 *   L = Light (–1 to Reaction for initiative; soakable)
 *   M = Moderate (–2 to Reaction; significant penalty)
 *   S = Serious (–3 to Reaction; severe)
 *   D = Deadly (character incapacitated; may be killed)
 * Combat spells default to Force M or S; high Force can stage up on net hits.
 */
export class SpellDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── CLASSIFICATION ──────────────────────────────────────────────────────
      // category: the SR3 school of magic this spell belongs to.
      // Determines base TN, resistance attribute, and available subtypes.
      // See the SR3 category overview in the file-level JSDoc.
      category: new fields.StringField({ initial: "Combat",
        choices: ["Combat", "Detection", "Health", "Illusion", "Manipulation"] }),

      // spellType: whether the spell affects the mental/spiritual (Mana) or
      // physical/material (Physical) world.
      //   Mana:     resisted by Willpower; only affects living beings; works on astral
      //   Physical: resisted by Body; affects matter (including unliving); NO astral effect
      spellType: new fields.StringField({ initial: "Mana",
        choices: ["Mana", "Physical"] }),

      // subType: refinement within the category — determines attack/defense mechanics.
      //
      // For Combat spells:
      //   direct:   no dodge; bypasses armor; resist with Willpower (Mana) or Body (Phys.)
      //   indirect: can be dodged via Reaction; if hit, resists with Body + Impact armor
      //
      // For Detection spells:
      //   active:   caster probes target; opposed by target's Intelligence (Mana) or 4 (Phys.)
      //   passive:  caster receives information without probing; no resistance roll
      //
      // Health, Illusion, Manipulation use "active"/"passive" loosely to distinguish
      // targeted-vs-untargeted effects. Check spell description for exact mechanics.
      subType: new fields.StringField({ initial: "direct",
        choices: ["direct", "indirect", "active", "passive"] }),

      // ── RANGE ──────────────────────────────────────────────────────────────
      // range: how far the spell can be targeted.
      //   LOS:    Line of Sight — target must be visible to caster (most common)
      //   Touch:  caster must physically contact the target (healing spells, some Combat)
      //           Touch spells: TN = 4 for attack roll (the touch itself is resisted)
      //   LOS(A): Area effect centered on any point within LOS
      //           (Fireball, Stunball, etc.) — affects all within radius
      //           Radius = 1 meter per Force; damage falls off for non-center targets
      //   Self:   affects caster only (Armor, Deflection, personal buff spells)
      //   Special: unusual or spell-specific range (see spell description)
      range: new fields.StringField({ initial: "LOS",
        choices: ["LOS", "Touch", "LOS(A)", "Self", "Special"] }),

      // ── DAMAGE LEVEL ───────────────────────────────────────────────────────
      // damageLevel: the base wound category this spell inflicts before staging.
      // Only relevant for Combat spells; other categories use "none".
      //
      // SR3 damage resolution for combat spells:
      //   1. Caster rolls Sorcery vs TN; target rolls resistance attribute
      //   2. Net caster hits STAGE the damage up (M → S → D per extra hit)
      //   3. Net target hits STAGE the damage down (M → L → none)
      //
      //   none: not a damage spell (Detection/Health/Illusion/Manipulation)
      //   L:    Light (rare for direct spells; some passive indirect)
      //   M:    Moderate — standard for most combat spells (Manabolt, Stunbolt)
      //   S:    Serious — reserved for high-Force or especially lethal spells
      //   D:    Deadly — extreme spells only; very high drain cost
      damageLevel: new fields.StringField({ initial: "M",
        choices: ["none", "L", "M", "S", "D"] }),

      // ── DURATION ───────────────────────────────────────────────────────────
      // duration: how long the spell's effect persists after casting.
      //   Instant:   effect is immediate and ends — cannot be maintained.
      //              Combat spells (Manabolt) and Heal are Instant.
      //
      //   Sustained: caster must concentrate to maintain the effect.
      //              While sustained: ALL tests suffer +2 TN per sustained spell.
      //              Caster can drop sustaining as a free action on their turn.
      //              A Sustaining Focus removes the TN penalty for one held spell.
      //              Examples: Armor, Levitate, Invisibility, Confusion
      //
      //   Permanent: effect persists indefinitely without concentration.
      //              Usually requires a higher base drain cost.
      //              Examples: Detox, Repair spells at sufficient Force
      duration: new fields.StringField({ initial: "Instant",
        choices: ["Instant", "Sustained", "Permanent"] }),

      // ── DRAIN ──────────────────────────────────────────────────────────────
      // drain: the drain formula string, stored exactly as it appears in SR3 sourcebooks.
      // Format: "(F÷X±Y)D" where:
      //   F = Force (replaced by actual value at cast time)
      //   X = divisor (2 for most spells; 3 for easier-drain spells)
      //   Y = optional modifier (negative = easier drain, positive = harder)
      //   D = damage level code: L, M, S, or D
      //
      // Common examples:
      //   "(F÷2)M"    Manabolt, Stunbolt — standard combat drain
      //   "(F÷2)S"    Powerball — serious combat drain
      //   "(F÷2+2)S"  Some Manipulation spells — extra punishing drain
      //   "(F÷3)L"    Minor Detection spells — very easy drain
      //   "(F÷2-2)L"  Easy Detection — almost no drain
      //
      // Drain resistance roll: Willpower (alone) at TN 4.
      // If Force cast > caster's Magic rating → drain becomes PHYSICAL (deadly risk).
      // The sheet displays this string verbatim; the roll dialog evaluates the formula.
      drain: new fields.StringField({ initial: "(F÷2)M" }),

      // ── FORCE ──────────────────────────────────────────────────────────────
      // force: the Force level this spell instance is set to.
      // 0 = not yet configured; non-zero = ready to cast at this Force.
      //
      // Force affects:
      //   - Raw power: staging speed, effect duration for some spells
      //   - Drain: (Force÷X)D — higher Force → higher drain number
      //   - Ceiling: caster CANNOT cast at Force above their Magic rating
      //     without converting drain to Physical damage (very dangerous)
      //
      // For combat spells: Force does NOT directly set damage level.
      // Damage level is set by the spell formula (damageLevel field).
      // Net successes on the spellcasting/resistance contest stage damage up or down.
      force: new fields.NumberField({ initial: 0, min: 0, integer: true }),

      // ── STATUS ─────────────────────────────────────────────────────────────
      // sustained: whether the caster is currently sustaining this spell.
      // When true, the character sheet should add +2 to the caster's TN for
      // all tests (this stacks with other sustained spells).
      // Toggled by the spell card UI — not auto-calculated (GM/player tracks this).
      //
      // Note: Sustained spells with a Sustaining Focus do NOT impose this penalty
      // (the focus concentrates so the caster doesn't have to). The focus item
      // handles this separately on the character sheet.
      sustained: new fields.BooleanField({ initial: false }),

      // ── GENERAL ────────────────────────────────────────────────────────────
      source:      new fields.StringField({ initial: "SR3" }),
      description: new fields.HTMLField({ initial: "" })
    };
  }
}
