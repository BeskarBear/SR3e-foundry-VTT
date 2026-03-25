/**
 * SR3 Dice Pool Builder Dialog
 *
 * Interactive dialog for constructing a dice pool from skill + attribute +
 * modifiers, rolling vs a TN, and applying wound modifiers.
 *
 * SR3-specific behaviour:
 *  - Wound modifier adds to TN (not reduces pool)
 *  - Specialization adds +2 dice
 *  - Defaulting: no skill → roll Attribute at TN+4
 *  - Rule of Six applies on every roll
 *
 * Usage:
 *   const result = await PoolBuilderDialog.show({ actor, skill: "pistols", label: "Attack" });
 *   // Returns SR3Roll result object, or null if cancelled.
 */

import { SR3Roll } from "../dice/sr3-roll.mjs";

// ── SKILL → LINKED ATTRIBUTE ──────────────────────────────────────────────────

const SKILL_ATTR = {
  // Combat
  pistols:            "quickness",
  smgs:               "quickness",
  rifles:             "quickness",
  shotguns:           "quickness",
  assaultRifles:      "quickness",
  sniperRifles:       "quickness",
  heavyWeapons:       "quickness",
  machineGuns:        "quickness",
  blades:             "quickness",
  clubs:              "quickness",
  unarmedCombat:      "quickness",
  throwingWeapons:    "quickness",
  exoticRanged:       "quickness",
  exoticMelee:        "quickness",
  launchedWeapons:    "quickness",
  // Physical / Social
  athletics:          "body",
  stealth:            "quickness",
  perception:         "intelligence",
  demolitions:        "intelligence",
  biotech:            "intelligence",
  electronics:        "intelligence",
  etiquette:          "charisma",
  forgery:            "intelligence",
  interrogation:      "intelligence",
  lockpicking:        "intelligence",
  magicBackground:    "intelligence",
  negotiation:        "charisma",
  con:                "charisma",
  intimidation:       "charisma",
  leadership:         "charisma",
  streetEtiquette:    "charisma",
  corporateEtiquette: "charisma",
  tribEtiquette:      "charisma",
  survival:           "intelligence",
  rescue:             "body",
  // Technical / Magic / Vehicle
  computer:           "intelligence",
  cracking:           "intelligence",
  cybertechnology:    "intelligence",
  electronicWarfare:  "intelligence",
  sorcery:            "magic",
  conjuring:          "magic",
  enchanting:         "magic",
  assensing:          "intelligence",
  astralCombat:       "intelligence",
  pilotingGround:     "reaction",
  pilotingAir:        "reaction",
  pilotingWater:      "reaction",
  pilotingAnthro:     "reaction",
  riggerDriving:      "reaction",
  // Build / Repair
  armorsmith:         "intelligence",
  weaponsmith:        "intelligence",
  mechanicalRepair:   "intelligence",
  electricalRepair:   "intelligence",
  computerRepair:     "intelligence"
};

const ATTR_LABELS = {
  body:         "Body",
  quickness:    "Quickness",
  strength:     "Strength",
  charisma:     "Charisma",
  intelligence: "Intelligence",
  willpower:    "Willpower",
  reaction:     "Reaction",
  magic:        "Magic"
};

const ALL_ATTRS = Object.keys(ATTR_LABELS);

const SKILL_LABELS = {
  pistols:"Pistols", smgs:"SMGs", rifles:"Rifles", shotguns:"Shotguns",
  assaultRifles:"Assault Rifles", sniperRifles:"Sniper Rifles",
  heavyWeapons:"Heavy Weapons", machineGuns:"Machine Guns",
  blades:"Blades", clubs:"Clubs", unarmedCombat:"Unarmed Combat",
  throwingWeapons:"Throwing Weapons", exoticRanged:"Exotic Ranged",
  exoticMelee:"Exotic Melee", launchedWeapons:"Launched Weapons",
  athletics:"Athletics", stealth:"Stealth", perception:"Perception",
  demolitions:"Demolitions", biotech:"Biotech", electronics:"Electronics",
  etiquette:"Etiquette", forgery:"Forgery", interrogation:"Interrogation",
  lockpicking:"Lockpicking", magicBackground:"Magic Background",
  negotiation:"Negotiation", con:"Con", intimidation:"Intimidation",
  leadership:"Leadership", survival:"Survival",
  computer:"Computer", cracking:"Cracking", cybertechnology:"Cybertechnology",
  electronicWarfare:"Electronic Warfare",
  sorcery:"Sorcery", conjuring:"Conjuring", enchanting:"Enchanting",
  assensing:"Assensing", astralCombat:"Astral Combat",
  pilotingGround:"Piloting (Ground)", pilotingAir:"Piloting (Air)",
  pilotingWater:"Piloting (Water)", riggerDriving:"Rigger Driving"
};

// ── HELPERS ───────────────────────────────────────────────────────────────────

function actorAttrValue(actor, attrKey) {
  if (!actor?.system) return 0;
  const sys = actor.system;
  if (typeof sys.attr === "function") return sys.attr(attrKey) ?? 0;
  if (typeof sys.derivedReaction !== "undefined" && attrKey === "reaction") return sys.derivedReaction;
  return sys.attributes?.[attrKey] ?? 0;
}

function actorSkillValue(actor, skillKey) {
  return actor?.system?.skills?.[skillKey]?.value ?? 0;
}

/** Wound TN modifier from actor's current damage state. */
function actorWoundTNMod(actor) {
  if (!actor?.system) return 0;
  if (typeof actor.system.woundTNModifier === "number") return actor.system.woundTNModifier;
  return 0;
}

// ── DIALOG CLASS ──────────────────────────────────────────────────────────────

export class PoolBuilderDialog {

  /**
   * @param {object}     options
   * @param {Actor|null} options.actor     — actor context (optional)
   * @param {string}     options.skill     — initial skill key
   * @param {string}     options.attribute — initial attribute override
   * @param {string}     options.label     — roll label
   * @param {number}     options.tn        — initial target number
   */
  constructor(options = {}) {
    this.actor     = options.actor     ?? null;
    this.skill     = options.skill     ?? "";
    this.attribute = options.attribute ?? (options.skill ? (SKILL_ATTR[options.skill] ?? "quickness") : "quickness");
    this.label     = options.label     ?? "Roll";
    this.tn        = options.tn        ?? 4;
    this.mods      = [];
  }

  static async show(options = {}) {
    return new PoolBuilderDialog(options)._open();
  }

  _open() {
    return new Promise(resolve => {
      const dialog = new Dialog({
        title:   this.label ?? "Dice Pool Builder",
        content: this._buildContent(),
        buttons: {
          roll: {
            icon:  '<i class="fas fa-dice"></i>',
            label: "Roll",
            callback: html => resolve(this._onRoll(html))
          },
          cancel: {
            icon:  '<i class="fas fa-times"></i>',
            label: "Cancel",
            callback: () => resolve(null)
          }
        },
        default: "roll",
        render:  html => this._onDialogRender(html),
        close:   () => resolve(null)
      }, { width: 440, classes: ["sr3", "dialog", "pool-builder-dialog"] });

      dialog.render(true);
    });
  }

  _buildContent() {
    const actor     = this.actor;
    const hasSkills = actor?.type === "character";
    const skillSection = hasSkills ? this._buildSkillSelect() : this._buildManualPool();

    const attrOptions = ALL_ATTRS.map(k => {
      const val = actorAttrValue(actor, k);
      const sel = k === this.attribute ? "selected" : "";
      const disp = actor ? ` [${val}]` : "";
      return `<option value="${k}" ${sel}>${ATTR_LABELS[k]}${disp}</option>`;
    }).join("");

    const attrVal   = actorAttrValue(actor, this.attribute);
    const woundMod  = actorWoundTNMod(actor);

    return `
<div class="pool-builder">
  ${actor ? `<div class="pb-actor-name">${actor.name}</div>` : ""}

  ${skillSection}

  <div class="pb-row">
    <label>Attribute</label>
    <select class="pb-attr-select">
      ${attrOptions}
    </select>
    <span class="pb-attr-val pb-val">${actor ? attrVal : "—"}</span>
  </div>

  <div class="pb-row pb-spec-row">
    <label><input type="checkbox" class="pb-spec-check" /> Specialization (+2 dice)</label>
    <input type="text" class="pb-spec-label" placeholder="Specialization name" />
  </div>

  <div class="pb-modifiers">
    <div class="pb-mod-list"></div>
    <button type="button" class="pb-mod-add">+ Add Modifier (dice)</button>
  </div>

  <div class="pb-total-row">
    <span class="pb-total-label">Pool:</span>
    <span class="pb-total">—</span>
    <span class="pb-total-breakdown"></span>
  </div>

  <div class="pb-tn-section">
    <div class="pb-row">
      <label>Base TN</label>
      <input type="number" class="pb-tn-base" value="${this.tn}" min="2" />
    </div>
    ${woundMod > 0 ? `
    <div class="pb-row pb-wound-row">
      <label>Wound TN Mod</label>
      <input type="number" class="pb-wound-mod" value="${woundMod}" min="0" />
    </div>` : `
    <div class="pb-row pb-wound-row">
      <label>Wound TN Mod</label>
      <input type="number" class="pb-wound-mod" value="0" min="0" />
    </div>`}
    <div class="pb-row pb-tn-mod-row">
      <label>Other TN Mods</label>
      <input type="number" class="pb-tn-other" value="0" />
    </div>
    <div class="pb-row">
      <label><strong>Effective TN</strong></label>
      <span class="pb-tn-effective">—</span>
    </div>
  </div>

  <div class="pb-defaulting-note"></div>
  <input type="hidden" class="pb-roll-label" value="${this.label}" />
</div>`;
  }

  _buildSkillSelect() {
    const actor = this.actor;
    const options = Object.entries(SKILL_LABELS)
      .sort(([,a],[,b]) => a.localeCompare(b))
      .map(([key, label]) => {
        const val = actorSkillValue(actor, key);
        const sel = key === this.skill ? "selected" : "";
        return `<option value="${key}" data-linked="${SKILL_ATTR[key] ?? "quickness"}" ${sel}>${label} [${val}]</option>`;
      }).join("");

    const val = actorSkillValue(actor, this.skill);

    return `
  <div class="pb-row">
    <label>Skill</label>
    <select class="pb-skill-select">
      <option value="">— Manual —</option>
      ${options}
    </select>
    <span class="pb-skill-val pb-val">${this.skill ? val : "—"}</span>
  </div>`;
  }

  _buildManualPool() {
    return `
  <div class="pb-row">
    <label>Base Pool</label>
    <input type="number" class="pb-manual-pool" value="0" min="0" />
    <span class="pb-val">dice</span>
  </div>`;
  }

  _modRowHTML(idx, label = "", value = 0) {
    return `
  <div class="pb-mod-row" data-idx="${idx}">
    <input type="text"   class="pb-mod-label" placeholder="Modifier label" value="${label}" />
    <input type="number" class="pb-mod-val"   value="${value}" />
    <button type="button" class="pb-mod-remove" data-idx="${idx}">✕</button>
  </div>`;
  }

  _onDialogRender(html) {
    const self = this;

    function recalc() {
      const actor     = self.actor;
      const hasSkills = actor?.type === "character";
      let pool  = 0;
      let parts = [];
      let isDefaulting = false;

      if (hasSkills) {
        const skillKey = html.find(".pb-skill-select").val();
        if (skillKey) {
          const sv = actorSkillValue(actor, skillKey);
          if (sv === 0) {
            isDefaulting = true;
          } else {
            pool += sv;
            parts.push(`Skill ${sv}`);
          }
        }
      } else {
        const mp = parseInt(html.find(".pb-manual-pool").val()) || 0;
        pool += mp;
        parts.push(`Base ${mp}`);
      }

      const attrKey = html.find(".pb-attr-select").val();
      const attrVal = actorAttrValue(actor, attrKey);
      if (actor) {
        pool += attrVal;
        parts.push(`${ATTR_LABELS[attrKey] ?? attrKey} ${attrVal}`);
      }

      if (html.find(".pb-spec-check").is(":checked")) {
        pool += 2;
        parts.push("Spec +2");
      }

      html.find(".pb-mod-row").each((_, row) => {
        const v = parseInt($(row).find(".pb-mod-val").val()) || 0;
        if (v !== 0) {
          const lbl = $(row).find(".pb-mod-label").val() || "Mod";
          pool += v;
          parts.push(`${lbl} ${v > 0 ? "+" : ""}${v}`);
        }
      });

      const finalPool = Math.max(0, pool);
      html.find(".pb-total").text(`${finalPool} dice`);
      html.find(".pb-total-breakdown").text(`(${parts.join(" + ")})`);

      // TN calculation
      const tnBase   = parseInt(html.find(".pb-tn-base").val()) || 4;
      const woundMod = parseInt(html.find(".pb-wound-mod").val()) || 0;
      const otherMod = parseInt(html.find(".pb-tn-other").val()) || 0;
      const defaultingMod = isDefaulting ? 4 : 0;
      const effectiveTN = tnBase + woundMod + otherMod + defaultingMod;
      html.find(".pb-tn-effective").text(effectiveTN);

      if (isDefaulting) {
        html.find(".pb-defaulting-note").html(`<em class="defaulting-note">Defaulting: +4 TN (no skill → rolling Attribute only)</em>`);
      } else {
        html.find(".pb-defaulting-note").html("");
      }
    }

    html.find(".pb-skill-select").on("change", function () {
      const opt    = $(this).find(":selected");
      const linked = opt.data("linked");
      if (linked) html.find(".pb-attr-select").val(linked);
      const sv = actorSkillValue(self.actor, this.value);
      html.find(".pb-skill-val").text(this.value ? sv : "—");
      html.find(".pb-attr-val").text(actorAttrValue(self.actor, html.find(".pb-attr-select").val()));
      recalc();
    });

    html.find(".pb-attr-select").on("change", function () {
      html.find(".pb-attr-val").text(actorAttrValue(self.actor, this.value));
      recalc();
    });

    html.on("change", ".pb-spec-check, .pb-wound-mod, .pb-tn-base, .pb-tn-other, .pb-mod-val, .pb-manual-pool", recalc);
    html.on("click",  ".pb-spec-check", recalc);

    html.find(".pb-mod-add").on("click", () => {
      const idx = html.find(".pb-mod-row").length;
      html.find(".pb-mod-list").append(self._modRowHTML(idx));
      html.find(".pb-mod-remove").last().on("click", function () {
        $(this).closest(".pb-mod-row").remove();
        recalc();
      });
    });

    html.find(".pb-mod-remove").on("click", function () {
      $(this).closest(".pb-mod-row").remove();
      recalc();
    });

    recalc();
  }

  async _onRoll(html) {
    const actor     = this.actor;
    const hasSkills = actor?.type === "character";

    let pool  = 0;
    let parts = [];
    let isDefaulting = false;

    if (hasSkills) {
      const skillKey = html.find(".pb-skill-select").val();
      if (skillKey) {
        const sv = actorSkillValue(actor, skillKey);
        if (sv === 0) {
          isDefaulting = true;
        } else {
          pool += sv;
          parts.push(SKILL_LABELS[skillKey] ?? skillKey);
        }
      }
    } else {
      const mp = parseInt(html.find(".pb-manual-pool").val()) || 0;
      pool += mp;
    }

    const attrKey = html.find(".pb-attr-select").val();
    const attrVal = actorAttrValue(actor, attrKey);
    pool += attrVal;
    parts.push(ATTR_LABELS[attrKey] ?? attrKey);

    if (html.find(".pb-spec-check").is(":checked")) {
      pool += 2;
      const specLabel = html.find(".pb-spec-label").val();
      parts.push(specLabel ? `Spec (${specLabel})` : "Spec");
    }

    html.find(".pb-mod-row").each((_, row) => {
      const v   = parseInt($(row).find(".pb-mod-val").val()) || 0;
      const lbl = $(row).find(".pb-mod-label").val() || "Mod";
      if (v !== 0) { pool += v; parts.push(`${lbl} ${v > 0 ? "+" : ""}${v}`); }
    });

    pool = Math.max(0, pool);

    const tnBase   = parseInt(html.find(".pb-tn-base").val()) || 4;
    const woundMod = parseInt(html.find(".pb-wound-mod").val()) || 0;
    const otherMod = parseInt(html.find(".pb-tn-other").val()) || 0;
    const defaultingMod = isDefaulting ? 4 : 0;
    const effectiveTN = tnBase + woundMod + otherMod + defaultingMod;

    const rollLabel = html.find(".pb-roll-label").val() || parts.join(" + ");

    const roll = new SR3Roll(pool, {
      tn:        effectiveTN,
      rollLabel,
      actor:     actor?.name ?? ""
    });
    await roll.evaluate();
    await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }) });
    return roll;
  }
}
