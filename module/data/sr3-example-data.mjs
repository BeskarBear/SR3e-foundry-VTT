/**
 * SR3 Foundry VTT — Example Compendium Data
 *
 * These are schema demonstration items that ship with the system.
 * They use placeholder names and approximate stats. Replace or supplement
 * with your own entries from your sourcebooks.
 *
 * Items prefixed with "[Example]" are easy to identify and remove.
 *
 * ─── KEY SR3 NOTATION ────────────────────────────────────────────────────────
 *
 * WEAPONS (Power + DamageLevel notation):
 *   SR3 weapon damage = "9M" = Power 9, Moderate damage level.
 *   Power: compared against target's armor + Body for staging.
 *   DamageLevel: L/M/S/D — the STARTING severity before net successes.
 *     Net successes upgrade the level (L→M→S→D) against the target's resistance.
 *   Armor reduces Power directly (Power - Armor = net Power for staging).
 *
 * AMMO (powerMod + levelChange):
 *   SR3 ammo modifies the weapon's Power and/or DamageLevel:
 *     powerMod: ±number added to weapon Power (e.g. Explosive +1 Power)
 *     levelChange: "upgrade" (L→M→S→D) or "downgrade" (D→S→M→L) or "none"
 *   APDS: reduces armor effectiveness (armor treated as half for Power staging)
 *     — represented by armorPiercing flag, not a numeric Power mod
 *   Gel Rounds: convert damage to Stun — represented by levelChange + explicit flag
 *
 * ARMOR (Ballistic + Impact values):
 *   Ballistic: resists firearms/projectile damage
 *   Impact: resists melee/falling/explosion damage
 *   SR3 allows LIMITED armor stacking (highest value + half all others).
 *
 * SPELLS (Force + DamageLevel notation):
 *   drain: "(F÷2)M" — drain Staging Number = Force÷2, at DamageLevel M.
 *   Cast with chosen Force (up to Magic rating); higher Force = more damage AND more drain.
 *   Drain resisted by Willpower alone.
 *
 * AVAILABILITY format: "TN/time-interval" (e.g. "4/24 hr")
 *   TN: test difficulty to find it in the sprawl
 *   time: how long the search takes
 *   "Always" = no roll needed, freely available
 *
 * ─── SCHEMA QUICK REFERENCE ─────────────────────────────────────────────────
 *
 * weapon  → { weaponType, category, power, damageLevel, mode, recoilComp,
 *             ammo{current,max,type,powerMod,levelChange}, reach, strBased,
 *             linkedSkill, conceal, avail, cost, legalStatus, source,
 *             accessories[], recoilPenalty, equipped, description, notes }
 *
 * ammo    → { ammoType, quantity, powerMod, levelChange, isElectric, noAutofire,
 *             explosive, armorPiercing, avail, cost, perRounds, legalStatus, source }
 *
 * armor   → { armorB, armorI, armorType, mods[], conceal, avail, cost,
 *             legalStatus, source, equipped, description }
 *
 * spell   → { category, spellType, subType, range, damageLevel, duration, drain,
 *             force, sustained, source, description }
 *
 * edgeflaw → { type("edge"|"flaw"), karmaValue, effect, source, description }
 *
 * cyberware → { wareType, grade, essenceCost, category, statBonuses[],
 *               avail, cost, legalStatus, installed, source, description }
 *              Note: Beta grade = ×0.6 Essence multiplier
 *
 * gear    → { category, quantity, rating, avail, cost, legalStatus, source,
 *             isCyberdeck, cyberdeck{mpcp,bod,sensor,masking,evasion,response,signal},
 *             equipped, description }
 *
 * program → { programType, rating, active, linkedAttribute, poolBonus,
 *             avail, cost, source, description }
 *            Note: rating ≤ MPCP; active programs ≤ MPCP
 *
 * contact → { rating, role, affiliation, location, source, description }
 *            Note: single Rating 1-3 representing overall usefulness/reliability
 * ────────────────────────────────────────────────────────────────────────────
 */

export const EXAMPLE_WEAPONS = [
  {
    name: "[Example] Light Pistol",
    type: "weapon",
    img: "icons/weapons/guns/gun-pistol-brown.webp",
    system: {
      weaponType:  "ranged",
      category:    "pistols",
      power:       6,           // Weapon Power — compared against target's (Armor+Body) for staging
      damageLevel: "L",         // Starting damage level code: L/M/S/D
                                // Net successes in the attack upgrade the level against target
      mode:        "SA",        // Fire mode: SS/SA/BF/FA
                                // In SR3, BF/FA modify Power (+1 per extra round up to 3)
                                // Recoil = TN penalty applied to the attack test
      recoilComp:  0,           // Reduces recoil TN penalty; higher = more stable weapon
      ammo:   { current: 15, max: 15, type: "Regular", powerMod: 0, levelChange: "none" },
                                // powerMod: added to weapon Power when this ammo is loaded
                                // levelChange: "upgrade"/"downgrade"/"none" — shifts damageLevel
      reach:       0,           // Melee reach bonus (0 = default, 1+ = long weapons); 0 for ranged
      strBased:    false,       // Melee weapons: if true, Power = Strength + weapon base
      linkedSkill: "pistols",   // Drives PoolBuilderDialog default skill selection
      conceal:     6,           // Concealability — higher = easier to hide
      avail:       "3/24 hr",   // Availability: "TN/time" format — TN to find it, time to search
      cost:        350,         // Nuyen
      legalStatus: "legal",     // legal / restricted / forbidden / military
      source:      "SR3 p.280",
      accessories:    [],
      recoilPenalty:  0,        // Current accumulated recoil TN penalty (resets each action phase)
      equipped:    true,
      description: "",
      notes:       ""
    }
  },
  {
    name: "[Example] Combat Axe",
    type: "weapon",
    img: "icons/weapons/axes/axe-broad-brown.webp",
    system: {
      weaponType:  "melee",
      category:    "blades",
      power:       4,           // Base Power before Strength addition (strBased=true adds STR)
      damageLevel: "S",         // Serious — heavy melee weapon starts at high severity
      mode:        "SS",        // Melee weapons always "SS" — fire mode not applicable
      recoilComp:  0,
      ammo:   { current: 0, max: 0, type: "Regular", powerMod: 0, levelChange: "none" },
      reach:       1,
      strBased:    true,
      linkedSkill: "blades",
      conceal:     2,
      avail:       "4/24 hr",
      cost:        500,
      legalStatus: "legal",
      source:      "SR3 p.285",
      accessories:    [],
      recoilPenalty:  0,
      equipped:    true,
      description: "",
      notes:       ""
    }
  }
];

export const EXAMPLE_AMMO = [
  {
    name: "[Example] Regular Ammo",
    type: "ammo",
    img: "icons/weapons/ammunition/bullets-cartridge-shell.webp",
    system: {
      ammoType:     "Regular",
      quantity:     30,
      powerMod:     0,          // Added to weapon Power when loaded (0 = no change)
      levelChange:  "none",     // "none" / "upgrade" / "downgrade" — shifts starting damage level
      isElectric:   false,      // Electric discharge on hit (Stick-n-Shock etc.)
      noAutofire:   false,      // Cannot be used in BF/FA modes (APDS restriction)
      explosive:    false,      // Explosive fragmentation round
      armorPiercing: false,     // APDS flag — when true, target armor is halved for damage staging
      avail:        "Always",   // SR3 availability format: "TN/time" or "Always"
      cost:         10,         // Per box of perRounds rounds
      perRounds:    10,
      legalStatus:  "legal",
      source:       "SR3 p.279",
      description:  ""
    }
  },
  {
    name: "[Example] APDS",
    type: "ammo",
    img: "icons/weapons/ammunition/bullets-cartridge-shell.webp",
    system: {
      ammoType:     "APDS",
      quantity:     20,
      powerMod:     0,          // APDS doesn't change Power — armor halving handled by armorPiercing flag
      levelChange:  "none",
      isElectric:   false,
      noAutofire:   true,       // APDS cannot be used in BF/FA modes
      explosive:    false,
      armorPiercing: true,      // SR3 APDS flag: target's armor counted as half when staging damage
      avail:        "10F",      // SR3 format: "TN/time" for restricted; "F" suffix = forbidden
      cost:         70,
      perRounds:    10,
      legalStatus:  "forbidden",
      source:       "SR3 p.280",
      description:  ""
    }
  }
];

export const EXAMPLE_ARMOR = [
  {
    name: "[Example] Armor Jacket",
    type: "armor",
    img: "icons/equipment/chest/vest-leather-armor-black.webp",
    system: {
      armorB:    5,
      armorI:    3,
      armorType: "jacket",
      mods:      [],
      conceal:   5,
      avail:     "4/24 hr",
      cost:      900,
      legalStatus: "legal",
      source:    "SR3 p.287",
      equipped:  true,
      description: ""
    }
  }
];

export const EXAMPLE_SPELLS = [
  {
    name: "[Example] Manabolt",
    type: "spell",
    img: "icons/magic/lightning/bolt-blue.webp",
    system: {
      category:    "Combat",
      spellType:   "Mana",
      subType:     "direct",
      range:       "LOS",
      damageLevel: "M",
      duration:    "Instant",
      drain:       "(F÷2)M",
      force:        0,
      sustained:   false,
      source:      "SR3 p.181",
      description: ""
    }
  },
  {
    name: "[Example] Heal",
    type: "spell",
    img: "icons/magic/life/cross-green-white.webp",
    system: {
      category:    "Health",
      spellType:   "Mana",
      subType:     "passive",
      range:       "Touch",
      damageLevel: "none",
      duration:    "Permanent",
      drain:       "(F÷2-1)S",
      force:        0,
      sustained:   false,
      source:      "SR3 p.197",
      description: ""
    }
  }
];

export const EXAMPLE_ADEPTPOWERS = [
  {
    name: "[Example] Increased Reflexes",
    type: "adeptpower",
    img: "icons/magic/symbols/rune-glowing-blue.webp",
    system: {
      category:   "combat",
      ppCost:      1.5,
      isLeveled:   true,
      level:       1,
      effect:      "+1 initiative die per level",
      activation:  "passive",
      active:      false,
      source:      "SR3 p.164",
      description: ""
    }
  },
  {
    name: "[Example] Killing Hands",
    type: "adeptpower",
    img: "icons/weapons/fists/fist-gauntlet-gray.webp",
    system: {
      category:   "combat",
      ppCost:      0.5,
      isLeveled:   false,
      level:       1,
      effect:      "Unarmed strikes do physical (not stun) damage",
      activation:  "passive",
      active:      false,
      source:      "SR3 p.164",
      description: ""
    }
  }
];

export const EXAMPLE_CYBERWARE = [
  {
    name: "[Example] Wired Reflexes 1",
    type: "cyberware",
    img: "icons/magic/symbols/star-glowing-yellow.webp",
    system: {
      wareType:    "cyber",
      grade:       "standard",
      essenceCost: 2.0,
      category:    "bodyware",
      statBonuses: [{ stat: "reaction", bonus: 2 }],
      capacityTotal: 0,
      capacityUsed:  0,
      avail:       "8R",
      cost:        55000,
      legalStatus: "restricted",
      source:      "SR3 p.301",
      installed:   true,
      description: "",
      notes:       ""
    }
  }
];

export const EXAMPLE_GEAR = [
  {
    name: "[Example] Cyberdeck (Rating 4)",
    type: "gear",
    img: "icons/tools/hand/hand-saw-orange.webp",
    system: {
      category:    "cyberdeck",
      quantity:    1,
      rating:      4,
      isCyberdeck: true,
      cyberdeck: {
        mpcp:      4,
        bod:       4,
        sensor:    4,
        masking:   4,
        evasion:   4,
        hardening: 4,
        activeSlots: 0,
        model:     ""
      },
      avail:       "10F",
      cost:        90000,
      legalStatus: "forbidden",
      source:      "SR3 p.224",
      equipped:    true,
      description: "",
      notes:       ""
    }
  },
  {
    name: "[Example] Medkit",
    type: "gear",
    img: "icons/tools/medical/syringe-needle-red.webp",
    system: {
      category:    "medical",
      quantity:    1,
      rating:      4,
      isCyberdeck: false,
      cyberdeck:   { mpcp: 0, bod: 0, sensor: 0, masking: 0, evasion: 0, hardening: 0, activeSlots: 0, model: "" },
      avail:       "4/24 hr",
      cost:        200,
      legalStatus: "legal",
      source:      "SR3 p.290",
      equipped:    true,
      description: "",
      notes:       ""
    }
  }
];

export const EXAMPLE_PROGRAMS = [
  {
    name: "[Example] Attack (Rating 4)",
    type: "program",
    img: "icons/magic/symbols/rune-glowing-blue.webp",
    system: {
      programType:      "combat",
      rating:           4,
      active:           false,
      linkedAttribute:  "attack",
      poolBonus:        4,
      agentSkills:      [],
      isHardcopy:       false,
      avail:            "8F",
      cost:             2000,
      legalStatus:      "forbidden",
      source:           "SR3 p.225",
      description:      ""
    }
  }
];

export const EXAMPLE_EDGEFLAWS = [
  {
    name: "[Example] Aptitude (Edge)",
    type: "edgeflaw",
    img: "icons/magic/symbols/star-glowing-yellow.webp",
    system: {
      type:       "edge",
      karmaCost:  5,
      isLeveled:  false,
      level:      1,
      effect:     "Maximum skill rating of 9 in one skill instead of 6",
      source:     "SR3 Companion p.18",
      description: ""
    }
  },
  {
    name: "[Example] Allergy (Flaw)",
    type: "edgeflaw",
    img: "icons/magic/symbols/star-glowing-yellow.webp",
    system: {
      type:       "flaw",
      karmaCost:  5,
      isLeveled:  false,
      level:      1,
      effect:     "+2 TN to all actions while in contact with allergen",
      source:     "SR3 Companion p.22",
      description: ""
    }
  }
];

export const EXAMPLE_CONTACTS = [
  {
    name: "[Example] Street Doc",
    type: "contact",
    img: "icons/sundries/documents/document-paper-grey-rolls.webp",
    system: {
      rating:       2,
      role:         "Unlicensed medical professional",
      affiliation:  "Independant",
      lastContact:  "",
      description:  "",
      notes:        ""
    }
  }
];
