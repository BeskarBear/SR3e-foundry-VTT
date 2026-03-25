/**
 * ContactDataModel — Contact item data model (Shadowrun 3rd Edition).
 *
 * ── SR3 CONTACT SYSTEM (SR3 p.93-95, Shadowrun Companion) ────────────────────
 * Contacts are the social network that keeps runners alive and employed.
 * In SR3, contacts are rated 1-3 — a single number that represents the
 * overall depth of the relationship, combining access, loyalty, and capability.
 *
 * This differs from SR4/SR5 which split contacts into Connection (how capable
 * the contact is) and Loyalty (how much they like you). SR3 collapses both
 * into a single Rating for simplicity.
 *
 * ── SR3 CONTACT RATING SCALE ─────────────────────────────────────────────────
 *   Rating 1 — Casual/Acquaintance:
 *     The runner knows this person but the relationship is superficial.
 *     Contact will provide basic information or low-risk favors occasionally.
 *     They won't put themselves out or take risks for the runner.
 *     Typically purchased at 1 point each during chargen (SR3 p.58).
 *     Examples: bartender, shop clerk, low-level corp drone.
 *
 *   Rating 2 — Regular/Associate:
 *     An established working relationship. The contact trusts the runner
 *     and will provide more sensitive info, medium-risk assistance,
 *     and act as a regular resource (fence, fixer, doc, dealer).
 *     Typically worth 2 contact points at chargen.
 *     Examples: street doc, arms dealer, Lone Star detective, fixer.
 *
 *   Rating 3 — Close/Trusted:
 *     A deep, trusted relationship — the contact will go out of their way
 *     for the runner. Will provide high-risk assistance, deep cover,
 *     or access to things not available elsewhere.
 *     Typically 3 contact points at chargen. Rare to start with many at Rating 3.
 *     Examples: corporate insider, high-level gang boss, powerful fixer.
 *
 * ── USING CONTACTS (SR3 p.94) ─────────────────────────────────────────────────
 * To use a contact:
 *   1. Runner calls the contact (SIN required or use secure comm)
 *   2. GM determines a Charisma test TN based on the request difficulty.
 *      Lower TN = contact is more willing. Higher TN = risky/expensive ask.
 *   3. Contact Rating adds to the runner's dice pool for the test.
 *      (Rating acts as a direct bonus, not as TN reduction)
 *
 * Over time, contacts can be "burned" (used for major favors), go unavailable,
 * or increase in Rating through good roleplay and reciprocity.
 *
 * ── CONTACT TYPES (common archetypes) ────────────────────────────────────────
 * SR3 lists common contact types across the sprawl:
 *   Information: journalist, librarian, hacker, corporate insider
 *   Equipment:   fence, arms dealer, blackmarket doc, tech supplier
 *   Services:    street doc, rigger-for-hire, muscle, smuggler
 *   Social:      fixer (match-maker), corporate executive, gang leader
 *   Authority:   Lone Star/Fedpol cop, DocWagon operator, city official
 *   Mystical:    talismonger, free spirit, hermetic lodge member
 *
 * ── CONTACT MAINTENANCE ──────────────────────────────────────────────────────
 * Contacts require regular "upkeep" via roleplay — buying drinks, exchanging favors, checking in.
 * Neglecting a contact for too long reduces their rating by 1 (GM discretion).
 * The `lastContact` field tracks when the runner last interacted with them.
 */
export class ContactDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── RATING ──────────────────────────────────────────────────────────────
      // rating: SR3 contact rating 1-3. Single value capturing both depth of
      // relationship (loyalty) and access to resources (capability).
      //
      // At character creation, each rating level costs 1 contact point.
      // Total contact points available = Charisma attribute.
      // (A Cha 4 character gets 4 points: e.g. four Rating-1 or two Rating-2 contacts)
      //
      //   1 = Casual/Acquaintance — basic info and low-risk favors
      //   2 = Regular/Associate   — medium risk; established working relationship
      //   3 = Close/Trusted       — high-risk assist; significant trust built up
      rating: new fields.NumberField({ initial: 1, min: 1, max: 3, integer: true }),

      // ── IDENTITY ────────────────────────────────────────────────────────────
      // role: what this contact does — their job, specialization, or position.
      // Keep it concise for quick reference during play.
      // Examples: "Street Doc", "Lone Star Sergeant", "Horizon Corp Fixer",
      //           "Ork Underground Arms Dealer", "Talismonger"
      role: new fields.StringField({ initial: "" }),

      // affiliation: the organization, gang, corp, or faction this contact belongs to.
      // Useful for spotting potential conflicts of interest or leveraging connections.
      // Examples: "Lone Star Security", "Aztechnology", "Halloweeners", "Mafia"
      affiliation: new fields.StringField({ initial: "" }),

      // ── RELATIONSHIP TRACKING ────────────────────────────────────────────────
      // lastContact: free-form field for when the runner last interacted with this person.
      // Helps track contact maintenance — neglect too long and the rating may drop.
      // Could be a date, a session note, or a recent event summary.
      // Examples: "Session 3 — paid for medical supplies", "2060-08-12", "Long ago..."
      lastContact: new fields.StringField({ initial: "" }),

      description: new fields.HTMLField({ initial: "" }),
      notes:       new fields.StringField({ initial: "" })
    };
  }
}
