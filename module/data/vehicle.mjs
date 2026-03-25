/**
 * VehicleDataModel — Vehicle and Drone actor data model (Shadowrun 3rd Edition).
 *
 * ── SR3 VEHICLE OVERVIEW (SR3 p.155-165, Rigger 3 Revised) ──────────────────
 * Vehicles in SR3 are major assets for smugglers, riggers, and street samurai.
 * Every vehicle has a set of ratings that determine its combat/chase viability:
 *
 *   Handling:  Skill TN modifier for driving/piloting tests.
 *              Lower = better (easier to control). Most cars: 3-5.
 *              Sports cars: 2-3; junkers: 6+.
 *
 *   Speed:     Maximum speed in meters per combat turn.
 *              Divided by 30 for approximate km/h.
 *              Also determines the "speed class" for chase tests.
 *
 *   Accel:     Maximum acceleration per combat turn.
 *              Limits how quickly the vehicle can reach max speed.
 *              Impacts chase and evasion tests.
 *
 *   Body:      Structural integrity — like a character's Body.
 *              Used in vehicle damage resistance tests vs weapon Power.
 *              Also sets the damage track threshold (boxes: see below).
 *
 *   Armor:     Physical protection — subtracted from incoming weapon Power
 *              before damage resistance. Hardened armor halves net hits.
 *              Unlike character armor, vehicle armor is a single value
 *              (not separate B/I ratings).
 *
 *   Sensor:    Electronic detection capability — radar, sonar, ultrasound, etc.
 *              Used as the base for detection tests (Sensor + appropriate dice).
 *              Rigger's Electronics Warfare skill relies on this rating.
 *
 *   Pilot:     Autopilot/drone AI rating — how well the vehicle drives itself.
 *              Replaces the rigger's Reaction + Control Pool when:
 *                a) No rigger is jacked in (autopilot mode), or
 *                b) Drone is operating autonomously
 *              Used as the dice pool for all vehicle maneuver tests in auto mode.
 *
 *   Sig:       Signature — how detectable the vehicle is on sensors.
 *              Lower = stealthier. Sensor tests vs target add Sig to the TN.
 *              Fighter aircraft: Sig 1-2; large transports: Sig 8+.
 *
 * ── SR3 VEHICLE DAMAGE TRACK (SR3 p.155-156) ────────────────────────────────
 * Unlike characters (L/M/S/D boxes per severity), vehicles use a simple
 * 10-box track where position determines damage level:
 *
 *   Boxes 1-3:  Light (L)   — minor damage; −1 to Handling tests
 *   Boxes 4-6:  Moderate (M) — structural damage; Handling +2 TN
 *   Boxes 7-9:  Serious (S)  — critical; Handling +4 TN, Speed halved
 *   Box 10:     Destroyed (D) — total loss; vehicle stops functioning
 *
 * Vehicle damage resistance: Body + Armor vs weapon Power.
 * Net attacker hits stage damage up; net defender hits stage damage down.
 * When a Serious/Destroyed box is filled, the vehicle may catch fire, crash, etc.
 *
 * ── RIGGING (SR3 p.137-154, Rigger 3) ──────────────────────────────────────
 * A Rigger (character with Vehicle Control Rig implant) can "jack in" to a
 * vehicle via a DNI connection. While rigged:
 *
 *   - Character's Reaction REPLACES the vehicle's Pilot for all tests.
 *   - Character's Driving/Piloting skill is rolled directly.
 *   - Control Pool (= character's Reaction, refreshed each initiative pass)
 *     can supplement dice in vehicle tests.
 *   - Damage to the vehicle causes biofeedback — rigger can receive Stun damage.
 *
 * Without a rigger:
 *   - Manual control: driver rolls their skill vs Handling TN.
 *   - Autopilot (Pilot rating): vehicle rolls Pilot dice for maneuvers.
 *
 * ── DRONES (SR3 p.138, Rigger 3) ────────────────────────────────────────────
 * Drones are remotely operated or autonomous vehicles:
 *   - Remotely operated: rigger rolls Rigging skill + Electronics
 *   - Autonomous: drone rolls Pilot dice
 *   - Can be enhanced with sensor packages, weapons, and special systems
 *   - Drone Body is typically low (1-4); they are fragile but numerous
 *
 * ── VEHICLE WEAPONS (SR3 p.162-163) ─────────────────────────────────────────
 * Weapons mounted on vehicles:
 *   Fixed:   points only where the vehicle points; turret needed for aiming
 *   Turret:  electrically aimed; covers up to 360° arc
 *   Pintle:  hand-operated mount; requires a dedicated gunner
 *   Remote:  drone-operated weapon system; controlled via Rigging skill
 */
export class VehicleDataModel extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const fields = foundry.data.fields;

    return {

      // ── CLASSIFICATION ──────────────────────────────────────────────────────
      // vehicleType: determines which rules apply (speed limits, terrain, etc.)
      //   groundcraft:  cars, trucks, bikes, tanks — road/off-road vehicles
      //   aircraft:     fixed-wing, rotary, and VTOL vehicles; SR3 Rigger 3
      //   watercraft:   surface vessels and submarines; Rigger 3
      //   drone:        remotely controlled or autonomous mini-vehicles
      //                 (vectored thrust drones, crawlers, rotodrones, etc.)
      //   riggedSuit:   exoskeletal suit riggers use for personal use (rare)
      //   other:        custom, alien, or setting-specific vehicle types
      vehicleType: new fields.StringField({ initial: "groundcraft",
        choices: ["groundcraft", "aircraft", "watercraft", "drone",
                  "riggedSuit", "other"] }),

      // make/model: manufacturer and model name for flavor and reference.
      // Example: make="Eurocar", model="Westwind 2000"
      make:  new fields.StringField({ initial: "" }),
      model: new fields.StringField({ initial: "" }),

      // ── VEHICLE STATS ───────────────────────────────────────────────────────
      stats: new fields.SchemaField({

        // handling: TN modifier applied to ALL driving/piloting tests with this vehicle.
        // LOWER = better. SR3 standard car: 4. Sports car: 2-3. Junker: 6-7.
        // Handling 1 = exceptional; Handling 8+ = barely driveable.
        handling: new fields.NumberField({ initial: 3, min: 1, integer: true }),

        // speed: maximum speed in meters per combat turn (or km/h × 30 rough conversion).
        // Used to establish speed class for chase tests.
        // SR3: standard car ~100 = ~3333 m/turn; simplified as Speed rating 3.
        speed:    new fields.NumberField({ initial: 3, min: 1, integer: true }),

        // accel: maximum acceleration per turn (meters/turn²).
        // Low accel = slow to reach top speed; important in short chases.
        accel:    new fields.NumberField({ initial: 3, min: 1, integer: true }),

        // body: structural integrity used in damage resistance tests.
        // Vehicle resists damage with Body + Armor dice vs weapon Power.
        // Also used as the base for vehicle armor vs crash damage.
        body:     new fields.NumberField({ initial: 3, min: 1, integer: true }),

        // armor: vehicle protection rating (single value, no B/I split unlike character armor).
        // Subtracted from incoming weapon Power before calculating damage dice.
        // Hardened armor (milspec): net hits from attacker halved before damage.
        armor:    new fields.NumberField({ initial: 0, min: 0, integer: true }),

        // sensor: electronic detection system rating.
        // Used as dice for detection tests (radar, passive IR, ultrasound, etc.).
        // Rigger's Electronic Warfare skill adds to sensor effectiveness.
        sensor:   new fields.NumberField({ initial: 1, min: 0, integer: true }),

        // pilot: autopilot/drone AI rating.
        // When no rigger is jacked in, Pilot replaces character Reaction for maneuvers.
        // Drones use Pilot for all autonomous actions.
        // Higher Pilot = better autonomous behavior but still limited vs a real rigger.
        pilot:    new fields.NumberField({ initial: 1, min: 0, integer: true }),

        // sig: sensor signature — how easy the vehicle is to detect electronically.
        // LOWER = stealthier. Added to TN when attacker tries to detect/lock on.
        // Civilian vehicles: Sig 5-6; military stealth: Sig 1-2.
        sig:      new fields.NumberField({ initial: 3, min: 1, integer: true })
      }),

      // ── DRONE EXTRAS ───────────────────────────────────────────────────────
      // Only meaningful when vehicleType = "drone". Ignored otherwise.
      drone: new fields.SchemaField({
        // autonomousMode: true = drone using Pilot rating to act independently.
        // false = rigger is providing remote control (uses rigger's Reaction instead).
        autonomousMode: new fields.BooleanField({ initial: false }),

        // riggingTN: base TN for issuing commands to / maintaining control of this drone.
        // Typically 4 (standard); higher for drones with poor signal or EW interference.
        // Rigger's Electronics + Control skill roll vs this TN.
        riggingTN: new fields.NumberField({ initial: 4, min: 2, integer: true })
      }),

      // ── DAMAGE TRACK ───────────────────────────────────────────────────────
      // SR3 vehicles use a 10-box damage track (not the L/M/S/D grid of characters).
      // Damage level is derived from boxes filled (see damageLevel getter below).
      //   1-3 boxes = Light:    Handling +1 TN
      //   4-6 boxes = Moderate: Handling +2 TN; Speed reduced
      //   7-9 boxes = Serious:  Handling +4 TN; Speed halved
      //   10 boxes  = Destroyed: vehicle inoperable; may crash/explode
      damage: new fields.SchemaField({
        // boxes: current number of damage boxes filled (0 = undamaged).
        boxes: new fields.NumberField({ initial: 0, min: 0, max: 10, integer: true }),

        // notes: free-form damage description (engine fire, blown tire, etc.)
        notes: new fields.StringField({ initial: "" })
      }),

      // ── CURRENT OPERATOR ───────────────────────────────────────────────────
      // pilot: reference to the current driver/rigger Actor.
      // actorId: Foundry Actor UUID — used to look up the character's Reaction.
      // name: display name of the operator (shown on vehicle sheet header).
      // rigged: true = VCR-equipped character is jacked in and supplying Reaction.
      //         When rigged, character's damage resistance adds biofeedback risk.
      pilot: new fields.SchemaField({
        actorId:  new fields.StringField({ initial: "" }),
        name:     new fields.StringField({ initial: "" }),
        rigged:   new fields.BooleanField({ initial: false })
      }),

      // ── MOUNTED WEAPONS ────────────────────────────────────────────────────
      // weapons: list of weapon systems mounted on this vehicle.
      // These are simplified summaries for the vehicle sheet display.
      // Full weapon stats are tracked on the linked character/vehicle sheet.
      //   name:       weapon name (e.g. "Ares MP-LMG II", "Anti-vehicle Rocket")
      //   damageCode: SR3 damage code string (e.g. "9M(f)", "12S AP")
      //   mountType:  how the weapon is aimed and fired (see below)
      //   notes:      special rules, ammo counts, linked sensors, etc.
      //
      // Mount types:
      //   fixed:  weapon is fixed to the vehicle frame; aim by pointing the vehicle
      //   turret: motorized 360° arc; can be aimed independently of vehicle direction
      //   pintle: manually operated by a gunner in the vehicle; limited arc
      //   remote: rigger-controlled weapon system (uses Rigging + Gunnery skill)
      weapons: new fields.ArrayField(new fields.SchemaField({
        name:       new fields.StringField({ initial: "" }),
        damageCode: new fields.StringField({ initial: "6M" }),
        mountType:  new fields.StringField({ initial: "fixed",
          choices: ["fixed", "turret", "pintle", "remote"] }),
        notes:      new fields.StringField({ initial: "" })
      })),

      // ── AVAILABILITY & COST ─────────────────────────────────────────────────
      // avail: SR3 availability string — "Number/Time" format (e.g. "6/1 wk").
      // Number = target number for Availability test; Time = wait if test succeeds.
      avail:       new fields.StringField({ initial: "6/1 wk" }),
      cost:        new fields.NumberField({ initial: 0, min: 0, integer: true }),
      // legalStatus: SR3 legal classification for the vehicle itself.
      //   legal:      standard civilian model, no license required
      //   restricted: requires permits/licenses (armed drones, armored vehicles)
      //   forbidden:  military/corp-only; possession is a crime in most jurisdictions
      legalStatus: new fields.StringField({ initial: "legal",
        choices: ["legal", "restricted", "forbidden"] }),
      source: new fields.StringField({ initial: "SR3" }),

      description: new fields.HTMLField({ initial: "" }),
      notes:       new fields.HTMLField({ initial: "" }),
      gmNotes:     new fields.HTMLField({ initial: "" })
    };
  }

  // ── COMPUTED GETTERS ───────────────────────────────────────────────────────

  /**
   * Current damage level based on boxes filled on the vehicle's 10-box track.
   *
   * SR3 vehicle damage thresholds (p.155-156):
   *   0 boxes  → "none"  — fully operational
   *   1-3 boxes → "L"   — Light: minor damage, +1 TN to Handling tests
   *   4-6 boxes → "M"   — Moderate: +2 TN; reduced operational capability
   *   7-9 boxes → "S"   — Serious: +4 TN; Speed halved; risk of critical failure
   *   10 boxes  → "D"   — Destroyed: vehicle inoperable; crash likely
   *
   * @returns {string} Damage level code: "none", "L", "M", "S", or "D"
   */
  get damageLevel() {
    const b = this.damage.boxes;
    if (b >= 10) return "D";
    if (b >= 7)  return "S";
    if (b >= 4)  return "M";
    if (b >= 1)  return "L";
    return "none";
  }

  /**
   * TN modifier to all Handling tests from vehicle damage.
   *
   * SR3: vehicle damage imposes a cumulative penalty to the controlling
   * character's driving/piloting skill tests, in addition to (not replacing)
   * the vehicle's base Handling rating.
   *
   * @returns {number} TN modifier to add to Handling for all driving tests
   */
  get handlingPenalty() {
    switch (this.damageLevel) {
      case "L": return 1;
      case "M": return 2;
      case "S": return 4;
      case "D": return 99;  // destroyed — effectively uncontrollable
      default:  return 0;
    }
  }

  /**
   * Whether this vehicle entry represents a drone (autonomous/remote unit).
   *
   * Convenience accessor for template conditionals. Drones display different
   * sheet sections (autonomousMode toggle, riggingTN) than crewed vehicles.
   *
   * @returns {boolean} True if vehicleType is "drone"
   */
  get isDrone() {
    return this.vehicleType === "drone";
  }
}
