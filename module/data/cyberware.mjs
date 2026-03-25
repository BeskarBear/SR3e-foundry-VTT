/**
 * CyberwareDataModel — Cyberware / Bioware item (Shadowrun 3rd Edition)
 *
 * SR3 uses standard/alphaware/betaware/deltaware grades (from Man & Machine).
 * Bioware costs Essence at half the listed rate (0.5×).
 * No grade system in the base SR3 core — grade is set to "standard" by default
 * but alphaware/betaware/deltaware are available for Man & Machine users.
 *
 * Essence loss: essenceCost × gradeMultiplier × (0.5 if bioware/cultured/nano)
 */
export class CyberwareDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      wareType: new fields.StringField({ initial: "cyber",
        choices: ["cyber", "bio", "nano", "gene", "cultured"] }),

      // Standard = ×1.0, Alphaware = ×0.8, Betaware = ×0.6, Deltaware = ×0.5
      // Used grade = ×1.25 (salvaged ware, SR3 Companion)
      grade: new fields.StringField({ initial: "standard",
        choices: ["used", "standard", "alpha", "beta", "delta"] }),

      essenceCost: new fields.NumberField({ initial: 0.5, min: 0 }),

      category: new fields.StringField({ initial: "augmentation",
        choices: ["augmentation", "headware", "eyeware", "earware",
                  "bodyware", "cyberLimb", "bioware", "nanotechnology",
                  "cosmetic"] }),

      // Attribute bonuses provided by this ware (for display/summary)
      statBonuses: new fields.ArrayField(new fields.SchemaField({
        stat:  new fields.StringField({ initial: "quickness" }),
        bonus: new fields.NumberField({ initial: 1, integer: true })
      })),

      // Capacity for cyberware that holds other items (e.g. cyberarm)
      capacityTotal: new fields.NumberField({ initial: 0, min: 0, integer: true }),
      capacityUsed:  new fields.NumberField({ initial: 0, min: 0, integer: true }),

      avail:       new fields.StringField({ initial: "4/48 hr" }),
      cost:        new fields.NumberField({ initial: 0, min: 0, integer: true }),
      legalStatus: new fields.StringField({ initial: "restricted",
        choices: ["legal", "restricted", "forbidden"] }),
      source:      new fields.StringField({ initial: "SR3" }),

      installed:   new fields.BooleanField({ initial: true }),
      description: new fields.HTMLField({ initial: "" }),
      notes:       new fields.StringField({ initial: "" })
    };
  }

  /** Grade multiplier for Essence calculation */
  get gradeMultiplier() {
    return { used: 1.25, standard: 1.0, alpha: 0.8, beta: 0.6, delta: 0.5 }[this.grade] ?? 1.0;
  }

  /** Bioware/cultured halves Essence cost */
  get bioMultiplier() {
    return ["bio", "cultured", "nano", "gene"].includes(this.wareType) ? 0.5 : 1.0;
  }

  /** Actual Essence cost after grade and ware type modifiers */
  get actualEssence() {
    return Math.round(this.essenceCost * this.gradeMultiplier * this.bioMultiplier * 100) / 100;
  }
}
