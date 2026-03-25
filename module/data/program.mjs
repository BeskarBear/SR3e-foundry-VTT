/**
 * ProgramDataModel — Matrix program item data model (Shadowrun 3rd Edition).
 *
 * ── SR3 MATRIX PROGRAMS OVERVIEW (SR3 p.207-218, Matrix supplement) ──────────
 * Programs are the software tools that define a decker's capabilities in the
 * Matrix. They run on a cyberdeck and have ratings capped by the deck's MPCP.
 * Every program in the Matrix is a digital weapon or tool for navigating
 * the virtual reality of the global telecommunications grid.
 *
 * ── PROGRAM CATEGORIES ───────────────────────────────────────────────────────
 *
 * PERSONA PROGRAMS (core four — always running):
 *   BOD:       The persona's structural integrity; resists damage from IC/ICE.
 *              Active in all Matrix combat: used like Body for soak rolls.
 *   SENSOR:    Detection and analysis; used to detect hidden IC and probe systems.
 *              Equivalent to Perception in the physical world.
 *   MASKING:   Disguises the persona's true nature; evades security detection.
 *              The primary stealth tool — low Masking = easy to flag as an intruder.
 *   EVASION:   Dodge rating against IC attacks in Matrix combat.
 *              Unlike other combat forms, all IC attacks require this to dodge.
 *
 *   All four persona programs: rating ≤ MPCP. Changing a persona program
 *   requires a brief "persona rebuff" action (minor delay).
 *
 * COMBAT PROGRAMS (offensive, used in IC combat):
 *   Attack:    The primary offensive tool — damages IC and SAN security.
 *              Roll Attack program rating + Hacking Pool vs target's BOD.
 *   Slow:      Reduces IC initiative and action frequency.
 *   Armor:     Boosts BOD for soak purposes — defensive supplement.
 *   Medic:     Restores BOD damage taken in Matrix combat (IC-first aid).
 *   Spoof:     Fakes system commands — tricks IC into ignoring the decker.
 *   Smoke:     Confounds sensors — imposes TN penalties on IC attacking the persona.
 *
 * UTILITY PROGRAMS (non-combat Matrix actions):
 *   Analyze:   Identifies IC types, system architecture, and trap programs.
 *   Browse:    Searches data stores — equivalent of a library search in the Matrix.
 *   Decrypt:   Breaks data encryption locks (TN based on encryption rating).
 *   Edit:      Modifies data files — alters records, adds/removes information.
 *   Read/Write: Standard data operations; most passive data access.
 *   Deception:  Makes false data look legitimate; fake SINs, forged records.
 *   Relocate:  Moves files across the Matrix; used in data theft runs.
 *   Track:     Follows a persona or data packet to its physical origin.
 *   Validate:  Verifies data integrity; counter to Deception programs.
 *
 * COMMUNICATIONS:
 *   Commlink:  Manages the decker's communication channels while jacked in.
 *   Encrypt:   Secures outgoing transmissions — prevents eavesdropping.
 *   Stealth:   Masks the cyberdeck's signal from passive scans.
 *
 * IC (Intrusion Countermeasures) — NPC matrix threats:
 *   IC are automated defense programs that protect hosts. They are listed
 *   as programType: "ic" and can be placed on NPC/encounter actors.
 *   Examples: Passive Alert IC, Blaster (damages BOD), Killer (deadly attack),
 *             Probe (detects intruders), Tar Baby (slows movement)
 *
 * AGENT PROGRAMS:
 *   Autonomous programs that act independently in the Matrix.
 *   They roll their own skills (stored in agentSkills) and have their own
 *   persona attributes. Agents are like drone programs — set them loose
 *   to do a task while the decker focuses elsewhere.
 *   Illegal (Forbidden) in most jurisdictions.
 *
 * OTAKU PROGRAMS (SR3 p.296-300, Matrix supplement):
 *   Otaku are technomancer precursors — humans who can access the Matrix
 *   without a cyberdeck using biological "Threads" called Complex Forms.
 *   Their programs are called Threads and work differently from deck programs.
 *   Tracked as programType: "otaku" for Otaku NPC/character support.
 *
 * ── HACKING POOL (SR3 p.207) ─────────────────────────────────────────────────
 * The decker's equivalent of Combat Pool for Matrix operations:
 *   Hacking Pool = floor((Intelligence + MPCP) ÷ 3)
 *
 * Used to add dice to any Matrix action — offensive, defensive, or utility.
 * Refreshes each initiative pass (deckers act in Matrix time, not real time).
 * This makes high-MPCP decks and high-Intelligence deckers significantly
 * more capable in extended Matrix combat.
 *
 * ── PROGRAM LIMITS ───────────────────────────────────────────────────────────
 * Max simultaneously active programs ≤ MPCP (some GMs allow MPCP÷2 for realism).
 * Swapping programs mid-run requires a Complex Action.
 * Hardcopy programs (on chips) can be hot-swapped faster than transmitted programs.
 */
export class ProgramDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── PROGRAM TYPE ────────────────────────────────────────────────────────
      // programType: the program's function category (determines what it does in play).
      //   utility:        general-purpose tools (Browse, Edit, Analyze, Decrypt, etc.)
      //   combat:         offensive Matrix combat programs (Attack, Slow, Armor, etc.)
      //   defense:        defensive supplements — NOT persona programs, but supplemental
      //   communications: comm encryption, stealth, signal management
      //   sensor:         SENSOR persona program (always running)
      //   masking:        MASKING persona program (always running)
      //   evasion:        EVASION persona program (always running)
      //   bod:            BOD persona program (always running)
      //   agent:          autonomous program with independent action capability
      //   ic:             Intrusion Countermeasure — enemy/NPC matrix threat
      //   otaku:          Otaku Thread (Complex Form) — special natural talent program
      programType: new fields.StringField({ initial: "utility",
        choices: ["utility", "combat", "defense", "communications",
                  "sensor", "masking", "evasion", "bod", "agent",
                  "ic", "otaku"] }),

      // ── RATING ──────────────────────────────────────────────────────────────
      // rating: the program's power level.
      // CANNOT exceed the cyberdeck's MPCP. Determines effectiveness:
      //   - Persona programs: their rating replaces the relevant attribute
      //   - Combat programs: add rating to attack/defense dice pools
      //   - Utility programs: rating is TN target for opposed operations
      rating: new fields.NumberField({ initial: 1, min: 1, integer: true }),

      // active: whether this program is currently loaded and running.
      // Limited by the deck's MPCP (max active programs ≤ MPCP).
      // Persona programs (BOD/SENSOR/MASKING/EVASION) are always active while decking.
      active: new fields.BooleanField({ initial: false }),

      // ── EFFECTS ─────────────────────────────────────────────────────────────
      // linkedAttribute: which Matrix attribute or action this program affects.
      // For persona programs: the attribute it replaces (e.g. "bod", "sensor").
      // For combat programs: the test it modifies (e.g. "attack", "evasion").
      // For utility programs: the action it enables (e.g. "decrypt", "browse").
      linkedAttribute: new fields.StringField({ initial: "" }),

      // poolBonus: additional dice this program adds when active.
      // Only for supplemental programs (not persona programs, which set the base).
      // Example: Armor +2 vs IC attacks when active.
      poolBonus: new fields.NumberField({ initial: 0, integer: true }),

      // ── AGENT SKILLS (only relevant for programType = "agent") ───────────────
      // agentSkills: list of Matrix skills this agent can perform autonomously.
      // Each entry represents a skill the agent can roll independently.
      //   skill: name of the Matrix skill (e.g. "Attack", "Analyze", "Spoof")
      //   value: the agent's dice pool for that skill
      // Agents act on their own initiative; they are illegal in most jurisdictions.
      agentSkills: new fields.ArrayField(new fields.SchemaField({
        skill: new fields.StringField({ initial: "" }),
        value: new fields.NumberField({ initial: 1, min: 1, integer: true })
      })),

      // ── STORAGE FORMAT ──────────────────────────────────────────────────────
      // isHardcopy: whether this program exists on a physical chip/optical disk.
      // Hardcopy advantages: can be physically swapped into/out of deck quickly
      // (Complex Action instead of Standard Action for transmission-based programs).
      // Also: hardcopy programs can be seized or destroyed physically.
      // Networked/transmitted programs exist only in memory — no physical form.
      isHardcopy: new fields.BooleanField({ initial: false }),

      // ── AVAILABILITY & LEGALITY ──────────────────────────────────────────────
      // avail: SR3 availability string "TN/time" (e.g. "4/24 hr", "8/1 wk").
      // Black market programs and IC are typically Forbidden.
      avail:       new fields.StringField({ initial: "4/24 hr" }),
      cost:        new fields.NumberField({ initial: 0, min: 0, integer: true }),
      legalStatus: new fields.StringField({ initial: "legal",
        choices: ["legal", "restricted", "forbidden"] }),
      source:      new fields.StringField({ initial: "SR3" }),
      description: new fields.HTMLField({ initial: "" })
    };
  }
}
