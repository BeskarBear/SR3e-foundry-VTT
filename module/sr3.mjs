/**
 * @file sr3.mjs — Shadowrun 3rd Edition system entry point.
 *
 * ── SYSTEM OVERVIEW ──────────────────────────────────────────────────────────
 * SR3 is a Target Number (TN) based system: roll a pool of d6s, count successes
 * (rolls ≥ TN), apply Rule of Six (6s re-roll and add, always — not just with Edge).
 * TN is typically 4 (range 2–12+); modifiers ADD to TN (harder = higher TN).
 *
 * Key SR3 mechanics this system implements:
 *   - Target Number 4: base TN for most tests
 *   - Rule of Six: 6s always re-roll and add to the result; chain until no 6s remain
 *   - Wound TN modifiers: Light +0 / Moderate +1 / Serious +2 / Deadly +3 added to TN
 *   - Staged damage: L (Light) → M (Moderate) → S (Serious) → D (Deadly), 3 boxes each
 *   - Combat Pool: separate dice pool for combat; refreshes each combat turn
 *   - Karma Pool: spendable dice for rerolls and automatic successes
 *   - Initiative: score = attribute(s) + dice roll; subtract 10 after each pass
 *   - Recoil: adds to TN for subsequent ranged attacks
 *   - Armor: single value resists weapon Power
 *   - Cyberdecks: MPCP-based hardware; all persona attributes capped by MPCP
 *   - Contacts: single Rating 1-3
 *   - Priority chargen: assign A/B/C/D/E across five categories
 *
 * ── ARCHITECTURE ─────────────────────────────────────────────────────────────
 * Four Actor types:  character / npc / spirit / vehicle
 * Ten Item types:    weapon / armor / ammo / spell / adeptpower / cyberware /
 *                    edgeflaw / contact / gear / program
 * Three App types:   CharacterWizard / PoolBuilderDialog / FireModeDialog+ReloadDialog
 * One roll engine:   SR3Roll (Rule of Six always, success counting ≥ TN)
 * One combat engine: SR3Combat + SR3CombatTracker
 *
 * @module sr3
 */

// ── DATA MODELS ─────────────────────────────────────────────────────────────
import {
  CharacterDataModel,
  NpcDataModel,
  SpiritDataModel,
  VehicleDataModel,
  WeaponDataModel,
  ArmorDataModel,
  AmmoDataModel,
  SpellDataModel,
  AdeptPowerDataModel,
  CyberwareDataModel,
  EdgeFlawDataModel,
  ContactDataModel,
  GearDataModel,
  ProgramDataModel
} from "./data/_module.mjs";

// ── SHEETS ──────────────────────────────────────────────────────────────────
import { CharacterSheet } from "./sheets/character-sheet.mjs";
import { NpcSheet }       from "./sheets/npc-sheet.mjs";
import { SpiritSheet }    from "./sheets/spirit-sheet.mjs";
import { VehicleSheet }   from "./sheets/vehicle-sheet.mjs";
import { SR3ItemSheet }   from "./sheets/item-sheet.mjs";

// ── COMBAT ──────────────────────────────────────────────────────────────────
import { SR3Combat, SR3CombatTracker } from "./combat/sr3-combat.mjs";

// ── COMPENDIUMS ──────────────────────────────────────────────────────────────
import { populateCompendiums } from "./compendiums/populate.mjs";

// ── APPS ────────────────────────────────────────────────────────────────────
import { PoolBuilderDialog }           from "./apps/pool-builder.mjs";
import { FireModeDialog, ReloadDialog } from "./apps/fire-mode-dialog.mjs";
import { CharacterWizard }             from "./apps/character-wizard.mjs";

// ── DICE ────────────────────────────────────────────────────────────────────
import { SR3Roll } from "./dice/sr3-roll.mjs";

/* ────────────────────────────────────────────────────────────────────────────
   INIT HOOK
   ──────────────────────────────────────────────────────────────────────── */

Hooks.once("init", async function () {
  console.log("SR3 | Initializing Shadowrun 3rd Edition system");

  // Expose on game.sr3 for macros, other modules, and developer console access.
  // Usage: new game.sr3.SR3Roll(6, { tn: 4, rollLabel: "Pistols" }).evaluate()
  game.sr3 = {
    SR3Roll,           // Dice engine — rolls d6 pool, applies Rule of Six, counts ≥ TN
    PoolBuilderDialog, // General-purpose dice pool builder (sets TN, adds wound modifier)
    FireModeDialog,    // SR3 fire mode dialog (modifies Power/Level, recoil TN penalty)
    ReloadDialog,      // Ammo reload dialog (selects ammo, applies powerMod/levelChange)
    CharacterWizard,   // Priority A-E character creation wizard
    METATYPES:    SR3_CONSTANTS.METATYPES,    // ["human","elf","dwarf","ork","troll"]
    SKILL_GROUPS: SR3_CONSTANTS.SKILL_GROUPS  // Combat/Physical/Social/… → [skill keys]
  };

  // ── REGISTER COMBAT CLASSES ───────────────────────────────────────────
  // SR3Combat extends Combat: initiative = Reaction + initiative dice roll;
  // combat tracker shows score; subtract 10 each pass.
  // Initiative dice count varies by cyberware:
  //   Base: 1d6; Wired Reflexes 1: +1d6; Wired 2: +2d6; Wired 3: +3d6
  //   Synaptic Booster also grants extra dice at different Essence costs.
  CONFIG.Combat.documentClass = SR3Combat;
  CONFIG.ui.combat            = SR3CombatTracker;

  // ── REGISTER DATA MODELS ──────────────────────────────────────────────
  // Actor types:
  //   character — PC runner (9 attrs, priority chargen, Combat/Hacking/Astral/etc. pools)
  //   npc       — GM NPC (same mechanics as PC, streamlined sheet)
  //   spirit    — Bound/Free spirit (all attrs = Force; Physical + Astral CMs)
  //   vehicle   — Ground/air/water/drone (10-box staged damage track, Pilot rating)
  CONFIG.Actor.dataModels = {
    character: CharacterDataModel,
    npc:       NpcDataModel,
    spirit:    SpiritDataModel,
    vehicle:   VehicleDataModel
  };

  // Item types:
  //   weapon     — Power + DamageLevel notation (e.g. "9M"); fire modes modify Power
  //   armor      — Single armor value resists weapon Power
  //   ammo       — powerMod (±number) + levelChange (upgrade/downgrade damage level)
  //   spell      — category/type/drain formula (Force÷2); drain resisted by Willpower alone
  //   adeptpower — PP cost, activation type (passive/active/sustained), leveled flag
  //   cyberware  — wareType/grade/essenceCost; Beta grade multiplier = 0.6
  //   edgeflaw   — Edges (bonuses) and Flaws (penalties) from the Shadowrun Companion
  //   contact    — single Rating 1-3
  //   gear       — general equipment; commlinks are phones/PDAs
  //   program    — MPCP-capped programs; persona programs (BOD/SENSOR/MASKING/EVASION)
  CONFIG.Item.dataModels = {
    weapon:     WeaponDataModel,
    armor:      ArmorDataModel,
    ammo:       AmmoDataModel,
    spell:      SpellDataModel,
    adeptpower: AdeptPowerDataModel,
    cyberware:  CyberwareDataModel,
    edgeflaw:   EdgeFlawDataModel,
    contact:    ContactDataModel,
    gear:       GearDataModel,
    program:    ProgramDataModel
  };

  // ── REGISTER SETTINGS ─────────────────────────────────────────────────
  // compendiumVersion: hidden tracking setting for seeding [Example] items.
  // Cleared and re-seeded when the stored version ≠ CURRENT_VERSION in populate.mjs.
  game.settings.register("sr3", "compendiumVersion", {
    name:    "Compendium Data Version",
    hint:    "Internal version tracking for SR3 compendium population.",
    scope:   "world",
    config:  false,
    type:    String,
    default: ""
  });

  // defaultTN: configurable base Target Number (SR3 core default = 4).
  // The SR3Roll engine reads this when no explicit TN is passed.
  // GMs rarely need to change this — individual tests override it via data-tn.
  // Range: 2-12 (practical); TN > 12 is impossible even with Rule of Six.
  game.settings.register("sr3", "defaultTN", {
    name:    "Default Target Number",
    hint:    "Base TN used when no other modifier applies. SR3 default is 4.",
    scope:   "world",
    config:  true,
    type:    Number,
    default: 4
  });

  // ── REGISTER SHEETS ───────────────────────────────────────────────────

  const { Actors, Items } = foundry.documents.collections;

  Actors.unregisterSheet("core", foundry.appv1.sheets.ActorSheet);

  Actors.registerSheet("sr3", CharacterSheet, {
    types:       ["character"],
    makeDefault: true,
    label:       "SR3.SheetCharacter"
  });

  Actors.registerSheet("sr3", NpcSheet, {
    types:       ["npc"],
    makeDefault: true,
    label:       "SR3.SheetNPC"
  });

  Actors.registerSheet("sr3", SpiritSheet, {
    types:       ["spirit"],
    makeDefault: true,
    label:       "SR3.SheetSpirit"
  });

  Actors.registerSheet("sr3", VehicleSheet, {
    types:       ["vehicle"],
    makeDefault: true,
    label:       "SR3.SheetVehicle"
  });

  Items.registerSheet("sr3", SR3ItemSheet, {
    types:       ["weapon","armor","ammo","spell","adeptpower",
                  "cyberware","edgeflaw","contact","gear","program"],
    makeDefault: true,
    label:       "SR3.SheetItem"
  });

  // ── REGISTER HANDLEBARS HELPERS ───────────────────────────────────────

  Handlebars.registerHelper("eq",  (a, b) => a === b);
  Handlebars.registerHelper("neq", (a, b) => a !== b);
  Handlebars.registerHelper("gt",  (a, b) => a > b);
  Handlebars.registerHelper("lt",  (a, b) => a < b);
  Handlebars.registerHelper("gte", (a, b) => a >= b);

  // Build an array from arguments
  Handlebars.registerHelper("array", (...args) => args.slice(0, -1));

  // Loop N times
  Handlebars.registerHelper("times", function (n, block) {
    let out = "";
    for (let i = 0; i < n; i++) out += block.fn(i);
    return out;
  });

  /**
   * SR3 staged damage track renderer.
   *
   * Generates the L/M/S/D damage boxes for one physical or stun track.
   * SR3 has two tracks (Physical + Stun), each with the same 10-box structure:
   *   Light:    3 boxes — wound level L (+0 TN)
   *   Moderate: 3 boxes — wound level M (+1 TN to all tests)
   *   Serious:  3 boxes — wound level S (+2 TN to all tests; -1 initiative die)
   *   Deadly:   1 box  — wound level D (+3 TN; character is dying or dead)
   *
   * Wound TN modifiers by level: L=+0, M=+1, S=+2, D=+3 added to all test TNs.
   *
   * The `data-level` and `data-idx` attributes are read by _onDamageBoxClick
   * in the character sheet to toggle boxes and recalculate wound level.
   *
   * Usage: {{{sr3DamageBoxes track=damage.physical}}}
   *   - track: { light: 0-3, moderate: 0-3, serious: 0-3, deadly: 0-1 }
   */
  Handlebars.registerHelper("sr3DamageBoxes", function (options) {
    const track = options.hash.track;
    if (!track) return "";
    const levels = ["light", "moderate", "serious", "deadly"];
    const maxes  = { light: 3, moderate: 3, serious: 3, deadly: 1 };
    let out = "";
    for (const level of levels) {
      const filled = track[level] ?? 0;
      const max    = maxes[level];
      out += `<span class="sr3-damage-level-label">${level[0].toUpperCase()}</span>`;
      for (let i = 0; i < max; i++) {
        const cls = i < filled ? "filled" : "";
        out += `<span class="sr3-damage-box ${cls}" data-level="${level}" data-idx="${i + 1}"></span>`;
      }
      if (level !== "deadly") out += `<span class="sr3-damage-sep"></span>`;
    }
    return new Handlebars.SafeString(out);
  });

  /**
   * Attribute pip row renderer — filled/empty dots for SR3 attribute values.
   * Usage: {{{attrPips value=attrs.body max=6}}}
   */
  Handlebars.registerHelper("attrPips", function (options) {
    const { value, max } = options.hash;
    let out = "";
    for (let i = 0; i < (max ?? 6); i++) {
      const filled = i < value ? "filled" : "";
      out += `<span class="attr-pip ${filled}"></span>`;
    }
    return new Handlebars.SafeString(out);
  });

  /**
   * Pool dice row renderer — shows remaining vs spent dice in a pool.
   *
   * SR3 pools and their formulas:
   *   Combat Pool:   floor((Quickness + Intelligence + Willpower) / 2) — refreshes each combat turn
   *   Karma Pool:    carries over between runs; spent for automatic successes or rerolls
   *   Spell Pool:    floor(Magic / 2) — supplements spellcasting/drain tests
   *   Hacking Pool:  floor((Intelligence + MPCP) / 3) — Matrix attack/defense
   *   Astral Pool:   floor(Magic / 2) — astral combat/defense
   *   Control Pool:  floor((Handling + Reaction) / 2) — vehicle handling tests
   *
   * Dice with index ≥ current get "spent" CSS class.
   * Usage: {{{poolDice current=pools.combat.current max=pools.combat.max}}}
   */
  Handlebars.registerHelper("poolDice", function (options) {
    const { current, max } = options.hash;
    let out = "";
    for (let i = 0; i < max; i++) {
      const spent = i >= current ? "spent" : "";
      out += `<span class="pool-die ${spent}"></span>`;
    }
    return new Handlebars.SafeString(out);
  });

  // ── PRELOAD TEMPLATES ─────────────────────────────────────────────────

  return foundry.applications.handlebars.loadTemplates([
    "systems/sr3/templates/actor/partials/attributes.hbs",
    "systems/sr3/templates/actor/partials/damage-track.hbs",
    "systems/sr3/templates/actor/partials/pools.hbs",
    "systems/sr3/templates/actor/partials/skills-list.hbs",
    "systems/sr3/templates/actor/partials/gear-list.hbs",
    "systems/sr3/templates/actor/partials/matrix-panel.hbs",
    "systems/sr3/templates/actor/partials/magic-panel.hbs",
    "systems/sr3/templates/actor/spirit-sheet.hbs",
    "systems/sr3/templates/actor/vehicle-sheet.hbs",
    "systems/sr3/templates/item/item-sheet.hbs",
    "systems/sr3/templates/apps/fire-mode-dialog.hbs",
    "systems/sr3/templates/apps/reload-dialog.hbs",
    "systems/sr3/templates/apps/character-wizard.hbs"
  ]);
});

/* ────────────────────────────────────────────────────────────────────────────
   READY HOOK
   ──────────────────────────────────────────────────────────────────────── */

Hooks.once("ready", async function () {
  console.log("SR3 | System ready. The shadows are calling, chummer.");
  await populateCompendiums();
});

/* ────────────────────────────────────────────────────────────────────────────
   CREATE ACTOR HOOK — Priority Chargen Wizard
   ──────────────────────────────────────────────────────────────────────── */

// createActor: when a new blank character actor is created, open the
// priority chargen wizard to set up attributes/skills/resources.
//
// SR3 Priority System (SR3 p.44-52):
//   Player assigns priorities A through E to five categories:
//     Metatype  — unlocks non-human races + racial bonuses
//     Attributes — starting attribute points (A=30, B=27, C=24, D=21, E=18)
//     Magic      — determines magical path available (A=full magic, E=mundane)
//     Skills     — skill points at chargen (A=50, B=40, C=34, D=30, E=27)
//     Resources  — starting nuyen (A=1M¥, B=400K¥, C=90K¥, D=20K¥, E=5K¥)
//   No category can share a priority level. Once assigned, unspent points are lost.
//
// Guards against re-opening the wizard on copy/import by checking existing nuyen.
Hooks.on("createActor", async (actor, options, userId) => {
  // Only for PC characters, only for the creating user
  if (actor.type !== "character") return;
  if (game.userId !== userId) return;
  // Skip if this actor came from a compendium or was created programmatically
  if (options.fromCompendium) return;
  // Skip if the actor already has nuyen set (sign of an import/copy, not a blank new actor)
  if ((actor.system.nuyen ?? 0) > 0) return;

  await CharacterWizard.show(actor);
});

/* ────────────────────────────────────────────────────────────────────────────
   CONSTANTS
   ──────────────────────────────────────────────────────────────────────── */

/**
 * SR3_CONSTANTS — System-level lookup tables for SR3 mechanics.
 *
 * METATYPES (SR3 p.46-52):
 *   Human: Priority E (free, no bonuses)
 *   Elf:   Priority D → bonus Charisma + Quickness
 *   Dwarf: Priority C → bonus Body/Strength/Willpower; thermographic vision; -2 TN for disease
 *   Ork:   Priority C → bonus Body/Strength; low-light vision
 *   Troll: Priority B → bonus Body/Strength; dermal armor; thermographic vision; Reach +1
 *
 * SKILL_GROUPS (display grouping only — SR3 has no formal group mechanics):
 *   Display categories used by the character sheet to organize the skills list.
 *
 * DAMAGE_LEVELS (SR3 p.121-122):
 *   L (Light) → M (Moderate) → S (Serious) → D (Deadly)
 *   Each level occupies 3 boxes (Deadly = 1 box) in the 10-box damage track.
 *   Weapons have a base damage code like "9M" (Power 9, Moderate damage level).
 *
 * WOUND_TN_MOD — added to TN for all tests based on worst current wound level:
 *   L: no modifier; M: +1 TN; S: +2 TN; D: +3 TN
 *
 * PRIORITY_TABLE (SR3 p.44-45, approximate values — verify against your book):
 *   Five priorities A-E, one per category; no two categories share a priority.
 *   Resources = starting nuyen BEFORE lifestyle costs at chargen.
 *   Unspent skill or attribute points are lost.
 */
const SR3_CONSTANTS = {
  METATYPES: ["human", "elf", "dwarf", "ork", "troll"],

  // Display groupings for the skills tab (not formal SR3 group mechanics)
  SKILL_GROUPS: {
    Combat:    ["pistols", "smgs", "rifles", "blades", "clubs", "unarmedCombat",
                "throwingWeapons", "heavyWeapons"],
    Physical:  ["athletics", "stealth", "perception", "demolitions"],
    Social:    ["etiquette", "negotiation", "intimidation", "con", "leadership"],
    Technical: ["electronics", "computer", "cracking", "biotech"],
    Magic:     ["sorcery", "conjuring", "enchanting", "assensing", "astralCombat"],
    Vehicle:   ["pilotingGround", "pilotingAir", "pilotingWater"]
  },

  // SR3 staged damage level codes (10-box track: 3+3+3+1)
  DAMAGE_LEVELS: ["L", "M", "S", "D"],

  // TN penalty added to ALL tests based on worst current wound level
  // Note: L adds +0 (wounds don't hurt yet); D adds +3 (near death)
  WOUND_TN_MOD: { none: 0, L: 0, M: 1, S: 2, D: 3 },

  // Priority chargen table (SR3 p.44-45 — approximate, verify against your book)
  // Assign A-E, one per category; no duplicates allowed.
  PRIORITY_TABLE: {
    metatype:   { A: "human/elf/dwarf/ork/troll",    B: "human/elf/dwarf/ork", C: "human/elf/dwarf", D: "human/elf", E: "human" },
    attributes: { A: 30, B: 27, C: 24, D: 21, E: 18 },   // Points to spend on attributes
    magic:      { A: "10 Magic (any path)", B: "6 Magic (any path)", C: "6 Magic (one path)", D: "6 Magic (aspected)", E: "mundane" },
    skills:     { A: 50, B: 40, C: 34, D: 30, E: 27 },   // Active skill points to spend
    resources:  { A: 1000000, B: 400000, C: 90000, D: 20000, E: 5000 }  // Starting nuyen
  }
};
