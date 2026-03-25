/**
 * @file _module.mjs — Barrel export for all SR3 TypeDataModel classes.
 *
 * All data models extend foundry.abstract.TypeDataModel and define their
 * schema via defineSchema(). Foundry validates/coerces all document data
 * through these schemas at load time.
 *
 * Imported wholesale by sr3.mjs, which registers each class in CONFIG.Actor.dataModels
 * or CONFIG.Item.dataModels.
 *
 * Actor models:
 *   CharacterDataModel  character.mjs  — PC runner (9 attrs, pools, priority chargen)
 *   NpcDataModel        npc.mjs        — GM NPC (same mechanics, streamlined)
 *   SpiritDataModel     spirit.mjs     — Bound/Free spirit (all attrs = Force)
 *   VehicleDataModel    vehicle.mjs    — Ground/air/water/drone (10-box staged damage)
 *
 * Item models:
 *   WeaponDataModel     weapon.mjs     — Power + DamageLevel notation ("9M"); fire mode power mods
 *   ArmorDataModel      armor.mjs      — Ballistic + Impact values; limited stacking rules
 *   AmmoDataModel       ammo.mjs       — powerMod (±Power) + levelChange (upgrade/downgrade level)
 *   SpellDataModel      spell.mjs      — Drain formula, category, type (Mana/Physical)
 *   AdeptPowerDataModel adeptpower.mjs — PP costs (0.25-2.0), activation type, leveled
 *   CyberwareDataModel  cyberware.mjs  — wareType/grade/Essence; Beta grade = ×0.6 multiplier
 *   EdgeFlawDataModel   edgeflaw.mjs   — Edges (optional advantages) and Flaws (disadvantages)
 *   ContactDataModel    contact.mjs    — Single Rating 1-3 representing overall usefulness
 *   GearDataModel       gear.mjs       — General gear; phones/PDAs (pre-wireless Matrix era)
 *   ProgramDataModel    program.mjs    — MPCP-capped cyberdeck programs; persona program types
 */

// ── ACTOR DATA MODELS ────────────────────────────────────────────────────────
export { CharacterDataModel } from "./character.mjs";
export { NpcDataModel }       from "./npc.mjs";
export { SpiritDataModel }    from "./spirit.mjs";
export { VehicleDataModel }   from "./vehicle.mjs";

// ── ITEM DATA MODELS ─────────────────────────────────────────────────────────
export { WeaponDataModel }     from "./weapon.mjs";
export { ArmorDataModel }      from "./armor.mjs";
export { AmmoDataModel }       from "./ammo.mjs";
export { SpellDataModel }      from "./spell.mjs";
export { AdeptPowerDataModel } from "./adeptpower.mjs";
export { CyberwareDataModel }  from "./cyberware.mjs";
export { EdgeFlawDataModel }   from "./edgeflaw.mjs";
export { ContactDataModel }    from "./contact.mjs";
export { GearDataModel }       from "./gear.mjs";
export { ProgramDataModel }    from "./program.mjs";

// ── EXAMPLE DATA ─────────────────────────────────────────────────────────────
// Template/example items for compendium seeding (no actual book content)
export * from "./sr3-example-data.mjs";
