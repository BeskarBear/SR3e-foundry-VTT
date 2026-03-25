# Compendium Guide — SR3 Foundry VTT System

This guide explains how to add your own items to the compendium packs from your Shadowrun 3rd Edition sourcebooks.

The system ships with `[Example]` template items in each core pack demonstrating the schema. You can edit, replace, or delete those and add your own.

---

## How to Add Items

**Method 1 — In Foundry (easiest):**
1. Open the Compendium tab in Foundry VTT
2. Right-click the relevant pack → **Edit**
3. Click **Create Item**, give it a name and type, fill in the fields

**Method 2 — JSON Import:**
1. Create a `.json` file matching the format below
2. In the compendium, click the **Import** button and select your file

**Method 3 — Edit `sr3-example-data.mjs` directly:**
Modify `/module/data/sr3-example-data.mjs` and rebuild. The `populate.mjs`
script runs on first GM load (or when you force a repopulate).

---

## Pack Structure

| Pack Name | Item Type | Sourcebook |
|---|---|---|
| `sr3-weapons` | weapon | SR3 Core |
| `sr3-ammo` | ammo | SR3 Core |
| `sr3-armor` | armor | SR3 Core |
| `sr3-spells` | spell | SR3 Core |
| `sr3-adeptpowers` | adeptpower | SR3 Core |
| `sr3-cyberware` | cyberware | SR3 Core |
| `sr3-gear` | gear | SR3 Core |
| `sr3-programs` | program | SR3 Core |
| `sr3-edgeflaws` | edgeflaw | SR3 Companion |
| `sr3-contacts` | contact | SR3 Core |
| `sr3-weapons-canncompanion` | weapon | Cannon Companion |
| `sr3-armor-canncompanion` | armor | Cannon Companion |
| `sr3-ammo-canncompanion` | ammo | Cannon Companion |
| `sr3-gear-canncompanion` | gear | Cannon Companion |
| `sr3-cyberware-manmachine` | cyberware | Man & Machine |
| `sr3-gear-manmachine` | gear | Man & Machine |
| `sr3-spells-magicshadows` | spell | Magic in the Shadows |
| `sr3-gear-magicshadows` | gear | Magic in the Shadows |
| `sr3-gear-rigger3` | gear | Rigger 3 Revised |
| `sr3-programs-matrix` | program | Matrix |

---

## Item Schemas

All items share a common Foundry wrapper:

```json
{
  "name": "Item Name",
  "type": "weapon",
  "img": "icons/weapons/guns/gun-pistol-brown.webp",
  "system": { }
}
```

The `system` object varies by item type.

---

### weapon

SR3 damage uses **Power + Damage Level** notation: e.g. `9M` = Power 9, Moderate.
Defenders roll Body vs (Power − armor); each 2 net successes stages damage down 1 level.

```json
{
  "weaponType":   "ranged",
  "category":     "pistols",
  "power":        6,
  "damageLevel":  "L",
  "mode":         "SA",
  "recoilComp":   0,
  "ammo": {
    "current":     15,
    "max":         15,
    "type":        "Regular",
    "powerMod":    0,
    "levelChange": "none"
  },
  "reach":        0,
  "strBased":     false,
  "linkedSkill":  "pistols",
  "conceal":      6,
  "avail":        "3/24 hr",
  "cost":         350,
  "legalStatus":  "legal",
  "source":       "SR3 p.280",
  "accessories":  [],
  "recoilPenalty": 0,
  "equipped":     true,
  "description":  "",
  "notes":        ""
}
```

| Field | Type | Notes |
|---|---|---|
| `weaponType` | string | `ranged` / `melee` / `thrown` / `grenade` / `explosive` |
| `category` | string | `pistols` / `smgs` / `rifles` / `blades` / `clubs` / `unarmedCombat` / etc. |
| `power` | integer | Damage Power rating (base, before STR if strBased=true) |
| `damageLevel` | string | `L` / `M` / `S` / `D` |
| `mode` | string | `SS` / `SA` / `BF` / `FA` — or combos like `SA/BF/FA` |
| `recoilComp` | integer | Weapon's built-in recoil compensation |
| `reach` | integer | Melee only: 0 = normal, 1 = long weapon, 2 = very long |
| `strBased` | boolean | If true, add Strength to Power at roll time |
| `linkedSkill` | string | Active skill used to wield this weapon |
| `conceal` | integer | Concealability rating |
| `avail` | string | e.g. `"3/24 hr"` or `"4R"` |
| `legalStatus` | string | `legal` / `restricted` / `forbidden` |

---

### armor

```json
{
  "armorB":    5,
  "armorI":    3,
  "armorType": "jacket",
  "mods": [
    { "name": "Thermal Baffling", "bonusB": 0, "bonusI": 0, "notes": "" }
  ],
  "conceal":     5,
  "avail":       "4/24 hr",
  "cost":        900,
  "legalStatus": "legal",
  "source":      "SR3 p.287",
  "equipped":    true,
  "description": ""
}
```

| Field | Type | Notes |
|---|---|---|
| `armorB` | integer | Ballistic rating — vs firearms and projectiles |
| `armorI` | integer | Impact rating — vs melee, explosions, stun |
| `armorType` | string | `clothing` / `jacket` / `coat` / `vest` / `fullbody` / `helmet` / `shield` / `militaryArmor` / `securityArmor` |

---

### ammo

SR3 ammo modifies the weapon's **Power** (not DV as in SR4) and may shift the damage level up or down.

```json
{
  "ammoType":    "APDS",
  "quantity":    20,
  "powerMod":    0,
  "levelChange": "none",
  "isElectric":  false,
  "noAutofire":  true,
  "explosive":   false,
  "armorPiercing": true,
  "avail":       "10F",
  "cost":        70,
  "perRounds":   10,
  "legalStatus": "forbidden",
  "source":      "SR3 p.279",
  "description": ""
}
```

| Field | Type | Notes |
|---|---|---|
| `powerMod` | integer | Added to weapon's Power when loaded (+/−) |
| `levelChange` | string | `none` / `up1` / `up2` / `down1` / `down2` — shifts damage level |
| `noAutofire` | boolean | APDS cannot be used in BF/FA modes |

---

### spell

```json
{
  "category":    "Combat",
  "spellType":   "Mana",
  "subType":     "direct",
  "range":       "LOS",
  "damageLevel": "M",
  "duration":    "Instant",
  "drain":       "(F÷2)M",
  "force":       0,
  "sustained":   false,
  "source":      "SR3 p.181",
  "description": ""
}
```

| Field | Type | Notes |
|---|---|---|
| `spellType` | string | `Mana` (resisted by Willpower) / `Physical` (resisted by Body) |
| `subType` | string | `direct` / `indirect` / `active` / `passive` |
| `drain` | string | Drain code formula, e.g. `"(F÷2)M"` |
| `sustained` | boolean | True = currently sustained (+2 TN to all actions) |
| `force` | integer | Cast at this Force (0 = not currently cast) |

---

### adeptpower

```json
{
  "category":   "combat",
  "ppCost":     0.5,
  "isLeveled":  false,
  "level":      1,
  "effect":     "Unarmed strikes do physical damage",
  "activation": "passive",
  "active":     false,
  "source":     "SR3 p.164",
  "description": ""
}
```

| Field | Type | Notes |
|---|---|---|
| `ppCost` | number | Power Point cost (can be fractional, e.g. 0.5) |
| `isLeveled` | boolean | True if power has multiple levels |
| `level` | integer | Current level 1–6 (totalPP = ppCost × level if leveled) |
| `activation` | string | `passive` (always on) / `active` (declare use) / `sustained` |

---

### cyberware

```json
{
  "wareType":     "cyber",
  "grade":        "standard",
  "essenceCost":  2.0,
  "category":     "bodyware",
  "statBonuses":  [{ "stat": "reaction", "bonus": 2 }],
  "capacityTotal": 0,
  "capacityUsed":  0,
  "avail":        "8R",
  "cost":         55000,
  "legalStatus":  "restricted",
  "source":       "SR3 p.301",
  "installed":    true,
  "description":  "",
  "notes":        ""
}
```

| Field | Type | Notes |
|---|---|---|
| `wareType` | string | `cyber` / `bio` / `nano` / `gene` / `cultured` |
| `grade` | string | `used` (×1.25 Ess) / `standard` (×1.0) / `alpha` (×0.8) / `beta` (×0.6) / `delta` (×0.5) |
| `essenceCost` | number | Base Essence before grade + wareType multipliers |

**Essence calculation (automatic):**
```
actualEssence = essenceCost × gradeMultiplier × (0.5 if bio/cultured/nano, else 1.0)
```

---

### edgeflaw

From the *Shadowrun Companion*. Optional for SR3 games.

```json
{
  "type":       "edge",
  "karmaCost":  5,
  "isLeveled":  false,
  "level":      1,
  "effect":     "Maximum skill rating 9 in one skill",
  "source":     "SR3 Companion p.18",
  "description": ""
}
```

| Field | Type | Notes |
|---|---|---|
| `type` | string | `edge` (beneficial, Karma cost) / `flaw` (detrimental, Karma refund) |
| `karmaCost` | integer | Karma cost (edges) or Karma gain (flaws) — positive for both |

---

### contact

SR3 uses a single **Rating 1–3** for contacts (no split Connection/Loyalty).

```json
{
  "rating":      2,
  "role":        "Street doc",
  "affiliation": "Independent",
  "lastContact": "",
  "description": "",
  "notes":       ""
}
```

| Field | Type | Notes |
|---|---|---|
| `rating` | integer | 1 = casual acquaintance, 2 = reliable contact, 3 = close associate |

---

### gear

```json
{
  "category":    "cyberdeck",
  "quantity":    1,
  "rating":      4,
  "isCyberdeck": true,
  "cyberdeck": {
    "mpcp":      4,
    "bod":       4,
    "sensor":    4,
    "masking":   4,
    "evasion":   4,
    "hardening": 4,
    "activeSlots": 0,
    "model":     ""
  },
  "avail":       "10F",
  "cost":        90000,
  "legalStatus": "forbidden",
  "source":      "SR3 p.224",
  "equipped":    true,
  "description": "",
  "notes":       ""
}
```

| Field | Type | Notes |
|---|---|---|
| `category` | string | `electronics` / `commlink` / `cyberdeck` / `medical` / `explosives` / `focus` / `reagent` / etc. |
| `isCyberdeck` | boolean | Shows the cyberdeck stats block when true |
| `cyberdeck.mpcp` | integer | Master Persona Control Program — core deck rating; caps active programs |
| `cyberdeck.bod` | integer | Persona attribute: resists damage in Matrix combat |
| `cyberdeck.sensor` | integer | Persona attribute: detect programs, IC, deckers |
| `cyberdeck.masking` | integer | Persona attribute: avoid detection |
| `cyberdeck.evasion` | integer | Persona attribute: dodge IC attacks |
| `cyberdeck.hardening` | integer | Reduces damage from Matrix attacks |

---

### program

```json
{
  "programType":      "combat",
  "rating":           4,
  "active":           false,
  "linkedAttribute":  "attack",
  "poolBonus":        4,
  "agentSkills":      [],
  "isHardcopy":       false,
  "avail":            "8F",
  "cost":             2000,
  "legalStatus":      "forbidden",
  "source":           "SR3 p.225",
  "description":      ""
}
```

| Field | Type | Notes |
|---|---|---|
| `programType` | string | `utility` / `combat` / `defense` / `bod` / `sensor` / `masking` / `evasion` / `agent` / `ic` / `otaku` |
| `rating` | integer | Dice pool bonus; capped by deck's MPCP |
| `active` | boolean | Currently loaded and running |
| `linkedAttribute` | string | Which persona attribute or action this enhances |

---

## SR3 Mechanics Quick Reference

### Target Numbers

Default TN = 4. Modifiers add to TN (not reduce dice pool):

| Situation | TN Modifier |
|---|---|
| Light wound | +0 |
| Moderate wound | +1 |
| Serious wound | +2 |
| Deadly wound | +3 |
| Running | +2 |
| Prone (attacker) | +2 |
| Darkness | +2 to +6 |
| Smartgun / smartgoggles | −2 |

### Successes

Roll dice pool; count dice ≥ TN. Rule of Six always applies: a 6 is rerolled and added.
Botch = **all** dice show 1.

### Damage Staging

1. Attacker rolls Skill + Attribute vs TN (default 4 + modifiers)
2. Defender rolls Body vs (Power − Armor), same TN framework
3. Net attacker successes stage damage **up** (L→M→S→D)
4. Net defender successes stage damage **down** (D→S→M→L)
5. Each 2 net successes = 1 stage shift

### Priority Chargen Table (SR3 Core)

| Priority | Metatype | Attributes | Magic | Skills | Resources |
|---|---|---|---|---|---|
| A | Any (40 pts) | 30 | 10 Magic (any) | 50 | ¥1,000,000 |
| B | Any (30 pts) | 27 | 6 Magic (any) | 40 | ¥400,000 |
| C | Ork/Troll/Elf/Dwarf/Human (20 pts) | 24 | 6 Magic (one path) | 34 | ¥90,000 |
| D | Ork/Elf/Dwarf/Human (10 pts) | 21 | 6 Magic (aspected) | 30 | ¥20,000 |
| E | Human (0 pts) | 18 | Mundane | 27 | ¥5,000 |

---

## Example JSON File (for import)

```json
[
  {
    "name": "Ares Predator II",
    "type": "weapon",
    "img": "icons/weapons/guns/gun-pistol-brown.webp",
    "system": {
      "weaponType":  "ranged",
      "category":    "pistols",
      "power":       9,
      "damageLevel": "M",
      "mode":        "SA",
      "recoilComp":  0,
      "ammo": { "current": 15, "max": 15, "type": "Regular", "powerMod": 0, "levelChange": "none" },
      "reach":       0,
      "strBased":    false,
      "linkedSkill": "pistols",
      "conceal":     5,
      "avail":       "4/36 hr",
      "cost":        450,
      "legalStatus": "restricted",
      "source":      "SR3 p.280",
      "accessories":    [],
      "recoilPenalty":  0,
      "equipped":    true,
      "description": "",
      "notes":       ""
    }
  }
]
```

---

## Foundry Icon Paths

```
icons/weapons/guns/gun-pistol-brown.webp
icons/weapons/guns/gun-rifle-sniper.webp
icons/weapons/daggers/dagger-curved.webp
icons/weapons/clubs/club-baton-winged.webp
icons/weapons/ammunition/bullets-cartridge-shell.webp
icons/weapons/axes/axe-broad-brown.webp
icons/equipment/chest/vest-leather-armor-black.webp
icons/equipment/chest/breastplate-steel-grey.webp
icons/magic/lightning/bolt-blue.webp
icons/magic/fire/flame-burning-orange.webp
icons/magic/life/cross-green-white.webp
icons/magic/symbols/star-glowing-yellow.webp
icons/magic/symbols/rune-glowing-blue.webp
icons/tools/medical/syringe-needle-red.webp
icons/sundries/documents/document-paper-grey-rolls.webp
```
