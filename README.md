# Shadowrun 3rd Edition — Foundry VTT System

An unofficial Foundry VTT game system for **Shadowrun 3rd Edition** (FanPro).

Provides the dice engine, character sheets, actor/item types, and compendium structure. Compendium packs ship with schema example items only — users populate them from their own sourcebooks.

> **Shadowrun** is a registered trademark of The Topps Company, Inc. This project is not affiliated with or endorsed by Topps, Catalyst Game Labs, Hasbro, or FanPro.

---

## Features

- **SR3Roll** — TN-based dice engine with Rule of Six (always on), Rule of One (all-dice botch), and Open Test support
- **4 Actor types**: Character (full PC sheet), NPC (streamlined), Spirit, Vehicle/Drone
- **10 Item types**: Weapon, Armor, Ammo, Spell, Adept Power, Cyberware/Bioware, Edge/Flaw, Contact, Gear, Program
- **SR3 specialty pools**: Combat, Spell, Hacking, Astral Combat, Control, Karma Pool — all derived from attributes
- **Staged damage tracks**: L/M/S/D boxes for Physical and Stun; wound TN modifiers auto-applied
- **Matrix system**: MPCP-based cyberdeck stats, Security Tally, persona programs
- **Priority chargen** support (A–E)
- **20 compendium packs**: 10 core + 10 supplement packs (Arsenal, Man & Machine, Magic in the Shadows, Rigger 3, Matrix, Cannon Companion, SR3 Companion)
- Cyberpunk dark/amber CSS theme

---

## Installation

### Manual
1. Download the [latest release](https://github.com/BeskarBear/SR3e-foundry-VTT/releases)
2. Unzip to your Foundry `Data/systems/sr3/` directory
3. Launch Foundry and activate the system for your world

### Manifest URL
```
https://raw.githubusercontent.com/BeskarBear/SR3e-foundry-VTT/main/system.json
```

---

## Compendium Packs

All packs ship empty (except [Example] schema items). See [docs/COMPENDIUM_GUIDE.md](docs/COMPENDIUM_GUIDE.md) for full schema reference and how to populate them from your sourcebooks.

**Core packs:**
| Pack | Contents |
|---|---|
| Weapons - SR3 Core | `weapon` items |
| Ammunition - SR3 Core | `ammo` items |
| Armor - SR3 Core | `armor` items |
| Spells - SR3 Core | `spell` items |
| Adept Powers - SR3 Core | `adeptpower` items |
| Cyberware - SR3 Core | `cyberware` items |
| Gear - SR3 Core | `gear` items |
| Programs - SR3 Core | `program` items |
| Edges & Flaws - SR3 Core | `edgeflaw` items |
| Contacts - SR3 Core | `contact` items |

**Supplement packs (empty, for your own data):**
Cannon Companion, Man & Machine, Magic in the Shadows, Rigger 3 Revised, Matrix

---

## SR3 Dice Mechanics

- **Target Number**: default 4. Wound modifiers add to TN (+0/+1/+2/+3 for L/M/S/D)
- **Successes**: dice ≥ TN
- **Rule of Six**: always on — a 6 is rerolled and its result added (e.g. 6+4=10 vs TN 8 = success). Chain until no more 6s
- **Botch**: all dice in the initial pool show 1
- **Defaulting**: no skill = roll Attribute alone at TN+4

---

## Compatibility

| Foundry VTT | Status |
|---|---|
| v12 | Minimum supported |
| v13 | Verified |

---

## License

Licensed under the MIT License. See [LICENSE](LICENSE).

This system contains no copyrighted Shadowrun game content.
