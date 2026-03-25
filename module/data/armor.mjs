/**
 * ArmorDataModel — Armor item data model (Shadowrun 3rd Edition).
 *
 * ── SR3 BALLISTIC/IMPACT DUAL RATING ────────────────────────────────────────
 * SR3 armor uses two separate ratings:
 *
 *   Ballistic (B): protects against firearms (pistols, rifles, SMGs, etc.)
 *                  Compared against weapon Power during ranged attack staging.
 *
 *   Impact (I):    protects against melee weapons, explosions, and some projectiles.
 *                  Compared against weapon Power during melee attack staging.
 *
 * SR3 rule: the attacker's Power is compared against the relevant armor type.
 * Net (Power - Armor) determines the base number of staging successes needed.
 * If Power ≤ Armor, defender needs fewer successes; if Power > Armor, they need more.
 *
 * APDS ammo halves the Impact armor value (not Ballistic) — because APDS are
 * designed to defeat hardened protective clothing, not ballistic resistant material.
 *
 * ── ARMOR LAYERING (SR3 p.281) ──────────────────────────────────────────────
 * Characters can wear multiple pieces of armor, but layering has limits:
 *   - Only one suit/jacket/coat/fullbody armor provides its FULL rating.
 *   - Additional pieces (vest under jacket, etc.) provide only half their rating.
 *   - Any piece worn in addition to full-body armor provides zero protection.
 * The sheet does NOT auto-compute layering — the GM adjudicates.
 *
 * ── HARDENED ARMOR ──────────────────────────────────────────────────────────
 * Some armor types (milspec, security armor) provide HARDENED armor.
 * Hardened armor halves incoming hits rather than being compared directly.
 * This is a GM-level ruling; this data model stores the rating, not the rule.
 *
 * ── ARMOR MODIFICATIONS ─────────────────────────────────────────────────────
 * Common mods (from Man & Machine and SR3 Companion):
 *   Gel Packs:        +1 to both B and I ratings (bonusB: 1, bonusI: 1)
 *   Thermal Baffling: reduces IR signature (no stat bonus — notes field only)
 *   Ruthenium Polymer: optical camo — significant cost increase
 *   Helmet:           can stack with other armor (grants its B and I ratings
 *                     to head hit location separately — notes only in this schema)
 */
export class ArmorDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── RATINGS ────────────────────────────────────────────────────────────
      // armorB: Ballistic protection — applied vs firearms and energy weapons.
      // Typical values: Armor Jacket = 5B, Armor Vest = 3B, Lined Coat = 4B,
      //                 Mortimer Greatcoat = 5B, Full Body Armor = 7B
      armorB: new fields.NumberField({ initial: 0, min: 0, integer: true }),

      // armorI: Impact protection — applied vs melee weapons, explosions, projectiles.
      // Typical values: Armor Jacket = 3I, Armor Vest = 2I, Full Body Armor = 6I,
      //                 Leather Jacket = 2I, Sec Armor = 6I
      armorI: new fields.NumberField({ initial: 0, min: 0, integer: true }),

      // ── ARMOR TYPE ─────────────────────────────────────────────────────────
      // armorType: determines layering behavior and sheet display category.
      //   clothing:      Casual or urban wear; minimal B/I (usually 1/1 or 0/0)
      //   jacket:        Standard armor jacket; single-layer primary armor
      //   coat:          Long coat / trenchcoat; single-layer primary armor
      //   vest:          Concealable vest (wears under clothing); half-rating in layering
      //   fullbody:      Full Body Armor (FBA); best protection, restricts movement
      //   helmet:        Headgear; special layering rules for hit location
      //   shield:        Riot shield / ballistic shield; adds B/I when using cover action
      //   militaryArmor: Combat/milspec hardened armor; may provide hardened rating
      //   securityArmor: Corporate security medium armor; between jacket and FBA
      armorType: new fields.StringField({ initial: "jacket",
        choices: ["clothing", "jacket", "coat", "vest", "fullbody", "helmet",
                  "shield", "militaryArmor", "securityArmor"] }),

      // ── MODIFICATIONS ──────────────────────────────────────────────────────
      // mods: physical modifications to this armor piece.
      // Each mod entry can add to Ballistic and/or Impact ratings.
      // The `notes` field describes non-numeric effects (thermal baffling, etc.)
      // Examples:
      //   Gel Packs:   { name: "Gel Packs", bonusB: 1, bonusI: 1 }
      //   Ruthenium:   { name: "Ruthenium Polymer Coating", bonusB: 0, bonusI: 0,
      //                  notes: "Optical camo; Perception TN +6 vs wearer" }
      mods: new fields.ArrayField(new fields.SchemaField({
        name:    new fields.StringField({ initial: "" }),
        bonusB:  new fields.NumberField({ initial: 0, integer: true }),  // Added to armorB total
        bonusI:  new fields.NumberField({ initial: 0, integer: true }),  // Added to armorI total
        notes:   new fields.StringField({ initial: "" })
      })),

      // ── GENERAL ────────────────────────────────────────────────────────────
      // conceal: how easy the armor is to hide under other clothing.
      // Lower = easier to conceal. A heavy armored coat (conceal 4) is very obvious;
      // a thin concealable vest (conceal 6) is nearly invisible under a jacket.
      conceal:     new fields.NumberField({ initial: 5, integer: true }),
      avail:       new fields.StringField({ initial: "4/24 hr" }),
      cost:        new fields.NumberField({ initial: 0, min: 0, integer: true }),
      legalStatus: new fields.StringField({ initial: "legal",
        choices: ["legal", "restricted", "forbidden"] }),
      source:      new fields.StringField({ initial: "SR3" }),

      // equipped: whether this armor piece is currently being worn.
      // Only equipped armor contributes to damage resistance tests.
      // The character sheet filters items by equipped = true for armor display.
      equipped:    new fields.BooleanField({ initial: true }),
      description: new fields.HTMLField({ initial: "" })
    };
  }

  // ── COMPUTED GETTERS ───────────────────────────────────────────────────────

  /**
   * Total Ballistic protection including all modifications.
   *
   * Used in damage resistance tests vs firearms, energy weapons, and
   * projectiles. Compare against weapon Power during staged damage resolution.
   *
   * @returns {number} Total Ballistic armor rating
   */
  get totalB() {
    return this.armorB + this.mods.reduce((s, m) => s + (m.bonusB ?? 0), 0);
  }

  /**
   * Total Impact protection including all modifications.
   *
   * Used in damage resistance tests vs melee weapons, explosions, and
   * APDS (which halves this value before applying). Also used vs shotguns
   * firing flechette rounds (which doubles Impact armor effectiveness instead).
   *
   * @returns {number} Total Impact armor rating
   */
  get totalI() {
    return this.armorI + this.mods.reduce((s, m) => s + (m.bonusI ?? 0), 0);
  }
}
