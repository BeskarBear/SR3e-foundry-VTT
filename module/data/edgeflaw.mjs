/**
 * EdgeFlawDataModel — Edge or Flaw item (Shadowrun 3rd Edition).
 *
 * ── SR3 EDGES AND FLAWS (Shadowrun Companion, optional rules) ────────────────
 * Edges are minor advantages; Flaws are minor disadvantages.
 * Not all tables use them — check with the GM before applying.
 *
 * ── HOW EDGES/FLAWS WORK ─────────────────────────────────────────────────────
 * At chargen (Shadowrun Companion p.17-34):
 *   - Players may take Edges (cost Karma or extra point allocation)
 *   - Players may take Flaws (gain Karma or free point allocation)
 *   - No hard cap on total Edges or Flaws — GM discretion
 *   - Flaws are permanent penalties unless bought off with Karma later
 *
 * In play:
 *   - Edges typically add dice or reduce TN in specific situations
 *   - Flaws typically add TN or remove dice in specific situations
 *   - Some are passive (always active); some require declaration
 *
 * Examples from Shadowrun Companion:
 *   Edges: Ambidextrous (no off-hand penalty), Lightning Reflexes (+1 init die)
 *   Flaws: Bad Reputation (-TN to social rolls), Color Blind (perception TN +2)
 *
 * karmaCost represents the karma spent (Edge) or gained (Flaw) — positive for both.
 */
export class EdgeFlawDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {
      type: new fields.StringField({ initial: "edge",
        choices: ["edge", "flaw"] }),

      // Karma cost (edges) or Karma gain (flaws) — positive for both
      karmaCost: new fields.NumberField({ initial: 1, min: 0, integer: true }),

      // Can this edge/flaw have multiple levels?
      isLeveled: new fields.BooleanField({ initial: false }),
      level:     new fields.NumberField({ initial: 1, min: 1, max: 6, integer: true }),

      // Free-form mechanical effect description
      effect: new fields.StringField({ initial: "" }),

      source:      new fields.StringField({ initial: "SR3 Companion" }),
      description: new fields.HTMLField({ initial: "" })
    };
  }

  /** Total karma cost/gain (karmaCost × level if leveled) */
  get totalKarma() {
    return this.isLeveled ? this.karmaCost * this.level : this.karmaCost;
  }
}
