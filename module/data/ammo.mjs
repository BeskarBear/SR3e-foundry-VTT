/**
 * AmmoDataModel — Ammunition item data model (Shadowrun 3rd Edition).
 *
 * ── HOW SR3 AMMO WORKS ──────────────────────────────────────────────────────
 * In SR3, ammo modifies two aspects of the damage code:
 *
 *   1. powerMod: added to the weapon's base Power before comparing to armor.
 *      Example: Explosive rounds (+2 Power) on a 9M pistol → effective Power 11M
 *
 *   2. levelChange: shifts the base wound level up or down the L→M→S→D scale.
 *      Example: APDS on a 9M weapon → still 9M (APDS doesn't change level),
 *               Ex-Explosive on a 5M weapon → becomes 5S (up1)
 *
 * Ammo effects:
 *  - powerMod: Changes Power (e.g. Explosive +2)
 *  - armorPiercing: Halves the relevant armor type (APDS halves Impact armor)
 *  - levelChange: Shifts the base wound level (Ex-Explosive stages up)
 *
 * ── AMMO TYPES (SR3 Core + Cannon Companion) ────────────────────────────────
 *   Regular:         No modification. Standard ball ammo.
 *   Hollow Point:    +1 Power vs unarmored targets; armor effectiveness doubled.
 *                    Great vs unarmored gangers, terrible vs armored targets.
 *   Explosive:       +2 Power; armor standard.
 *   APDS:            Armor-Piercing Discarding Sabot — halves Impact armor rating.
 *                    CANNOT be used in BF or FA modes (manufacturing tolerances).
 *                    noAutofire = true to enforce this.
 *   Flechette:       +2 Power vs unarmored; double Impact armor effectiveness.
 *                    Anti-personnel shotgun loads.
 *   Gel Rounds:      Stun damage instead of Physical; often used by law enforcement.
 *                    isElectric = false, but damageType override applies.
 *   Stick-n-Shock:   Electric stun; stuns the target. isElectric = true.
 *                    Double armor effectiveness but deals Stun not Physical.
 *   Tracer:          Visual marker rounds; minimal ballistic change in SR3.
 *   Subsonic:        Suppressor-friendly; –2 penalty to Perception rolls to hear.
 *   Injection:       Delivers drug/toxin payload; no ballistic damage change.
 *   ExEx:            Ex-Explosive (from Cannon Companion); +2 Power, levelChange up1.
 *                    Illegal in most jurisdictions.
 *   White Phosphorus: Incendiary/napalm; specialized exotic ammo.
 *   Silver:          Anti-critter/anti-shapeshifter; no standard ballistic change.
 *   Capsule:         Chemical agent payload.
 *   Custom:          Homebrewed / unique ammo types.
 *
 * ── COPYING AMMO STATS TO THE WEAPON ON RELOAD ──────────────────────────────
 * When a weapon is reloaded with this ammo type, the following fields are copied
 * directly onto the weapon's `system.ammo` sub-schema so the FireModeDialog
 * can compute final Power without a separate database lookup:
 *   powerMod, levelChange, noAutofire → weapon.system.ammo.powerMod, etc.
 *
 * The quantity on the AmmoDataModel decrements by the number of rounds used.
 */
export class AmmoDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── TYPE ───────────────────────────────────────────────────────────────
      // ammoType: the name/category of the ammo for quick reference.
      // This is a display-only field — actual game effects are driven by
      // powerMod, levelChange, and the boolean flags below.
      ammoType: new fields.StringField({ initial: "Regular",
        choices: ["Regular", "Hollow Point", "Explosive", "APDS", "Flechette",
                  "Gel Rounds", "Stick-n-Shock", "Tracer", "Subsonic",
                  "Injection", "ExEx", "White Phosphorus", "Silver",
                  "Capsule", "Custom"] }),

      // quantity: how many rounds remain in inventory.
      // Decrements by roundsFired (from fire mode) when reloading a weapon.
      quantity: new fields.NumberField({ initial: 10, min: 0, integer: true }),

      // ── POWER MODIFIER ─────────────────────────────────────────────────────
      // powerMod: added to the weapon's base Power for damage resolution.
      // Common values:
      //   Explosive:   +2 (effectively raises the Power before armor comparison)
      //   Hollow Point: +1 vs unarmored (but armor doubles in effectiveness)
      //   ExEx:        +2
      //   APDS:        0 (no Power bonus; armor is halved instead — handled separately)
      //   Regular:     0
      powerMod: new fields.NumberField({ initial: 0, integer: true }),

      // ── DAMAGE LEVEL MODIFIER ──────────────────────────────────────────────
      // levelChange: shifts the base wound level code up or down the L→M→S→D scale.
      //   "none"  — no change to damageLevel (most ammo types)
      //   "up1"   — raises by one level: L→M, M→S, S→D, D→D (capped)
      //   "up2"   — raises by two levels: L→S, M→D, S→D, D→D
      //   "down1" — lowers by one level: D→S, S→M, M→L, L→L (floored)
      //   "down2" — lowers by two levels
      // Example: ExEx ammo on a weapon with "M" damageLevel → final level "S"
      levelChange: new fields.StringField({ initial: "none",
        choices: ["none", "up1", "up2", "down1", "down2"] }),

      // ── SPECIAL FLAGS ──────────────────────────────────────────────────────
      // isElectric: true for Stick-n-Shock rounds — causes electrical Stun damage.
      // Relevant for targets with insulation, HTMF (High-Thermal Micro-Foam), etc.
      isElectric:  new fields.BooleanField({ initial: false }),

      // noAutofire: true for APDS rounds — blocks BF and FA fire modes in FireModeDialog.
      // SR3 core rule: APDS manufacturing tolerances prevent reliable extraction
      // in rapid-fire modes; firing APDS in BF/FA is unsafe and illegal even where APDS is permitted.
      noAutofire:  new fields.BooleanField({ initial: false }),

      // explosive: true for rounds with area effect (grenades, some specialist rounds).
      // Affects scatter rules and environmental damage.
      explosive:   new fields.BooleanField({ initial: false }),

      // armorPiercing: true for APDS — halves the relevant armor rating.
      // For APDS: Impact armor is halved before comparing to Power.
      // This flag is used in roll resolution logic; powerMod handles the additive bonus.
      armorPiercing: new fields.BooleanField({ initial: false }),

      // ── AVAILABILITY & LEGAL ───────────────────────────────────────────────
      avail:       new fields.StringField({ initial: "4/24 hr" }),
      cost:        new fields.NumberField({ initial: 0, min: 0, integer: true }),
      // perRounds: cost unit — "¥X per Y rounds" (e.g. 50¥/10 rounds)
      perRounds:   new fields.NumberField({ initial: 10, min: 1, integer: true }),
      legalStatus: new fields.StringField({ initial: "legal",
        choices: ["legal", "restricted", "forbidden"] }),
      source:      new fields.StringField({ initial: "SR3" }),
      description: new fields.HTMLField({ initial: "" })
    };
  }
}
