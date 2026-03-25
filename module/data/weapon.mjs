/**
 * WeaponDataModel — Weapon item data model (Shadowrun 3rd Edition).
 *
 * ── SR3 DAMAGE NOTATION ─────────────────────────────────────────────────────
 * SR3 weapons use Power + Damage Level notation:
 *
 *   "9M"  — Power 9, Moderate wound level on a hit
 *   "6S"  — Power 6, Serious wound level on a hit
 *   "10L" — Power 10, Light wound level (unusual but valid)
 *
 * Power is the number compared against the target's armor rating (Ballistic
 * for firearms, Impact for melee) after staging. Staged damage:
 *   1. Determine final Power = base Power + fire mode bonus + ammo modifier
 *   2. Defender rolls Body vs (Power - armor): each 2 net successes stages DOWN
 *   3. Starting wound level (L/M/S/D) + staging UP from attacker net successes
 *   4. Final wound level fills boxes in the defender's damage track
 *
 * ── SR3 FIRE MODES ──────────────────────────────────────────────────────────
 * Fire modes affect POWER (added to base Power before staging):
 *   SS  — Single Shot:        +0 Power, 1 round
 *   SA  — Semi-Auto:          +0 Power, 1 round
 *   BF  — Burst Fire:         +2 Power, 3 rounds
 *   FA Narrow — Full Auto:    +5 Power, 6 rounds
 *   FA Wide   — Full Auto:    +9 Power, 10 rounds
 * (Fire mode bonuses are computed in FireModeDialog, not stored permanently.)
 *
 * ── SR3 RECOIL ──────────────────────────────────────────────────────────────
 * Recoil is a TARGET NUMBER PENALTY:
 *   recoilPenalty is ADDED to the base TN for the attack roll.
 *   Recoil accumulates across attacks in a combat turn.
 *   Recoil Compensation (recoilComp) offsets rounds fired per attack:
 *     net recoil = max(0, roundsFired - recoilComp)
 *   Recoil resets at the start of a new combat turn (or when reloading).
 *
 * ── APDS RESTRICTION ────────────────────────────────────────────────────────
 * Armor-Piercing Discarding Sabot (APDS) ammunition halves the target's
 * Impact armor, but is not compatible with burst fire or full auto modes.
 * This restriction is flagged by ammo.noAutofire = true on the weapon
 * after an APDS reload.
 *
 * ── MELEE WEAPONS ───────────────────────────────────────────────────────────
 * Melee weapon power is either fixed (blades, clubs) or Strength-based.
 * When strBased = true, the character's Strength attribute is ADDED to the
 * weapon's base Power at roll time (not stored here).
 */
export class WeaponDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── CLASSIFICATION ──────────────────────────────────────────────────────
      // weaponType: governs whether the weapon goes through FireModeDialog (ranged),
      // uses Strength-based damage (melee), or uses Throwing Weapons skill (thrown).
      weaponType: new fields.StringField({ initial: "ranged",
        choices: ["melee", "ranged", "thrown", "grenade", "explosive"] }),

      // category: determines which active skill is rolled when using this weapon.
      // Must match a key in the character's skills schema (character.mjs) and
      // in SKILL_ATTR (pool-builder.mjs) for pool construction.
      category: new fields.StringField({ initial: "pistols",
        choices: ["blades", "clubs", "unarmedCombat", "exoticMelee",
                  "pistols", "smgs", "rifles", "heavyWeapons", "shotguns",
                  "assaultRifles", "sniperRifles", "machineGuns",
                  "exoticRanged", "throwingWeapons", "grenades", "launchers",
                  "exotic"] }),

      // ── DAMAGE ─────────────────────────────────────────────────────────────
      // power: base Power rating — the number compared against armor after staging.
      // This is the RAW power before fire mode modifier and ammo modifier.
      // Final Power = power + ammo.powerMod + fireModeBonus (computed at roll time)
      power: new fields.NumberField({ initial: 6, min: 0, integer: true }),

      // damageLevel: base wound level — starting level for the staged damage resolution.
      //   L = Light (1 box filled), M = Moderate (up to 3 boxes), S = Serious, D = Deadly
      // Example: "9M" = Power 9, starts at Moderate if Power > effective armor
      // Ammo can shift this up or down via ammo.levelChange.
      damageLevel: new fields.StringField({ initial: "M",
        choices: ["L", "M", "S", "D"] }),

      // ── RANGED SPECIFICS ───────────────────────────────────────────────────
      // mode: which fire modes this weapon supports. Slash-separated = multiple modes.
      // Each supported mode is offered as a button in FireModeDialog.
      //   SS   = single-shot only (bolt-action sniper rifles, some pistols)
      //   SA   = semi-automatic (most pistols, SMGs in restricted mode)
      //   BF   = burst fire (SMGs, assault rifles with BF capability)
      //   FA   = full auto (machine guns, heavy assault weapons)
      //   Combos: "SA/BF" supports both SA and BF modes
      mode: new fields.StringField({ initial: "SA",
        choices: ["SS", "SA", "BF", "FA", "SS/SA", "SA/BF", "SA/BF/FA", "BF/FA"] }),

      // recoilComp: weapon's base Recoil Compensation — number of rounds that can
      // be fired each action without accumulating recoil (before accessories).
      // This is the weapon frame's inherent compensation (stock design, weight, etc.)
      recoilComp: new fields.NumberField({ initial: 0, min: 0, integer: true }),

      // ammo: current ammunition state and loaded ammo type modifiers.
      //   current/max:   rounds remaining / magazine capacity
      //   type:          display name of loaded ammo (e.g. "APDS", "Hollow Point")
      //   powerMod:      added to weapon's base Power when this ammo is loaded
      //                  (COPIED from AmmoDataModel at reload time)
      //   levelChange:   shifts base damageLevel up or down (also COPIED at reload)
      //                    "none"  → no change
      //                    "up1"   → one level higher (e.g. M → S)
      //                    "up2"   → two levels higher (e.g. M → D)
      //                    "down1" → one level lower (e.g. S → M)
      //                    "down2" → two levels lower
      //   noAutofire:    true when APDS is loaded — disables BF/FA in FireModeDialog
      ammo: new fields.SchemaField({
        current:     new fields.NumberField({ initial: 0, min: 0, integer: true }),
        max:         new fields.NumberField({ initial: 15, min: 0, integer: true }),
        type:        new fields.StringField({ initial: "Regular" }),
        powerMod:    new fields.NumberField({ initial: 0, integer: true }),
        levelChange: new fields.StringField({ initial: "none",
          choices: ["none", "up1", "up2", "down1", "down2"] }),
        noAutofire:  new fields.BooleanField({ initial: false })
      }),

      // ── MELEE SPECIFICS ────────────────────────────────────────────────────
      // reach: bonus for determining initiative in SR3 melee combat.
      // Combatant with higher Reach gets +1 die per point of difference (max +2).
      // Reach 0 = bare hands, 1 = blades/short clubs, 2 = long blades, 3 = polearms
      reach: new fields.NumberField({ initial: 0, min: 0, max: 3, integer: true }),

      // strBased: if true, add the wielder's Strength attribute to base Power at roll time.
      // Used for unarmed combat and most melee weapons in SR3.
      // Example: Strength 4 + strBased weapon Power 3 = effective Power 7
      strBased: new fields.BooleanField({ initial: false }),

      // ── SKILL LINK ─────────────────────────────────────────────────────────
      // linkedSkill: the active skill key used when attacking with this weapon.
      // Must match a key in the character's `skills` schema (e.g. "pistols", "blades").
      // Pool Builder uses this to look up the character's skill value and linked attribute.
      linkedSkill: new fields.StringField({ initial: "pistols" }),

      // ── GENERAL ────────────────────────────────────────────────────────────
      // conceal: Concealability rating (SR3 p.280); lower = harder to detect.
      //   2 = pistol, 4 = SMG, 6 = assault rifle, 8 = heavy weapon, 12 = vehicle weapon
      conceal:     new fields.NumberField({ initial: 5, integer: true }),
      avail:       new fields.StringField({ initial: "4/24 hr" }),   // Availability/time
      cost:        new fields.NumberField({ initial: 0, min: 0, integer: true }),
      legalStatus: new fields.StringField({ initial: "legal",
        choices: ["legal", "restricted", "forbidden"] }),
      source:      new fields.StringField({ initial: "SR3" }),

      // ── MODIFICATIONS ──────────────────────────────────────────────────────
      // accessories: weapon add-ons that grant additional Recoil Compensation.
      // Examples: bipod (+2 RC when braced), gas vent (+1 to +3 RC), foregrip (+1 RC)
      // See totalRC getter for how these are summed.
      accessories: new fields.ArrayField(new fields.SchemaField({
        name:        new fields.StringField({ initial: "" }),
        recoilBonus: new fields.NumberField({ initial: 0, integer: true }),  // RC points granted
        notes:       new fields.StringField({ initial: "" })
      })),

      // ── SESSION TRACKING ───────────────────────────────────────────────────
      // recoilPenalty: accumulated uncompensated recoil from this combat turn.
      // Adds to the TARGET NUMBER for the attack roll.
      // FireModeDialog writes to this after each shot; reload resets it to 0.
      // Formula: newRecoil = currentRecoil + max(0, roundsFired - totalRC)
      recoilPenalty: new fields.NumberField({ initial: 0, min: 0, integer: true }),

      equipped:    new fields.BooleanField({ initial: true }),
      description: new fields.HTMLField({ initial: "" }),
      notes:       new fields.StringField({ initial: "" })
    };
  }

  // ── COMPUTED GETTERS ───────────────────────────────────────────────────────

  /**
   * Total Recoil Compensation: weapon base RC + sum of all accessory RC bonuses.
   *
   * RC offsets rounds fired when computing recoil accumulation.
   * Each point of RC means one additional round can be fired before recoil accumulates.
   *
   * @returns {number} Total RC available per shot
   */
  get totalRC() {
    return this.recoilComp + this.accessories.reduce((s, a) => s + (a.recoilBonus ?? 0), 0);
  }

  /**
   * Whether this is a ranged weapon.
   * Thrown weapons and grenades count as ranged (use ranged attack mechanics).
   *
   * @returns {boolean}
   */
  get isRanged() {
    return ["ranged", "thrown", "grenade", "explosive"].includes(this.weaponType);
  }

  /**
   * Whether this is a melee weapon (uses Close Combat skill group).
   *
   * @returns {boolean}
   */
  get isMelee() {
    return this.weaponType === "melee";
  }

  /**
   * Short damage code string in SR3 notation (e.g. "9M", "6S", "3L").
   * This is the BASE code — fire mode bonuses and ammo modifiers are
   * applied at roll time by the FireModeDialog and do not change this field.
   *
   * @returns {string} Power + level code, e.g. "9M"
   */
  get damageString() {
    return `${this.power}${this.damageLevel}`;
  }
}
