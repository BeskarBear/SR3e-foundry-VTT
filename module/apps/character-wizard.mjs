/**
 * SR3 Priority Character Creation Wizard
 *
 * Guides the player through assigning priorities A–E to the five SR3 chargen
 * categories (Metatype, Attributes, Magic, Skills, Resources). Each priority
 * may only be assigned to one category.
 *
 * Called automatically from a createActor hook for new character actors.
 * On confirm, writes priorities + starting nuyen + Magic rating to the actor.
 */

/** What each priority gives for each category. */
const PRIORITY_TABLE = {
  metatype: {
    A: { label: "Any metatype (40 pts)",                        pts: 40 },
    B: { label: "Any metatype (30 pts)",                        pts: 30 },
    C: { label: "Ork / Troll / Elf / Dwarf / Human (20 pts)",  pts: 20 },
    D: { label: "Ork / Elf / Dwarf / Human (10 pts)",          pts: 10 },
    E: { label: "Human only (0 pts)",                          pts: 0  },
  },
  attributes: {
    A: { label: "30 attribute points", pts: 30 },
    B: { label: "27 attribute points", pts: 27 },
    C: { label: "24 attribute points", pts: 24 },
    D: { label: "21 attribute points", pts: 21 },
    E: { label: "18 attribute points", pts: 18 },
  },
  magic: {
    A: { label: "Full mage — Magic 10, any tradition",  magicRating: 10, mundane: false },
    B: { label: "Full mage — Magic 6, any tradition",   magicRating: 6,  mundane: false },
    C: { label: "Aspected — Magic 6, one tradition",    magicRating: 6,  mundane: false },
    D: { label: "Aspected — Magic 6, aspected only",    magicRating: 6,  mundane: false },
    E: { label: "Mundane",                              magicRating: 0,  mundane: true  },
  },
  skills: {
    A: { label: "50 skill points", pts: 50 },
    B: { label: "40 skill points", pts: 40 },
    C: { label: "34 skill points", pts: 34 },
    D: { label: "30 skill points", pts: 30 },
    E: { label: "27 skill points", pts: 27 },
  },
  resources: {
    A: { label: "¥1,000,000", nuyen: 1000000 },
    B: { label: "¥400,000",   nuyen: 400000  },
    C: { label: "¥90,000",    nuyen: 90000   },
    D: { label: "¥20,000",    nuyen: 20000   },
    E: { label: "¥5,000",     nuyen: 5000    },
  },
};

const CATEGORIES      = ["metatype", "attributes", "magic", "skills", "resources"];
const CATEGORY_LABELS = {
  metatype:   "Metatype",
  attributes: "Attributes",
  magic:      "Magic",
  skills:     "Skills",
  resources:  "Resources",
};
const PRIORITIES = ["A", "B", "C", "D", "E"];

export class CharacterWizard {
  /** @param {Actor} actor */
  constructor(actor) {
    this.actor    = actor;
    this.assigned = {}; // category → priority letter
  }

  /** Show the wizard. Returns true if confirmed, false if cancelled. */
  static async show(actor) {
    return new CharacterWizard(actor)._open();
  }

  async _open() {
    const content = await renderTemplate(
      "systems/sr3/templates/apps/character-wizard.hbs",
      {
        categories:      CATEGORIES,
        categoryLabels:  CATEGORY_LABELS,
        priorities:      PRIORITIES,
        table:           PRIORITY_TABLE,
      }
    );

    return new Promise(resolve => {
      this._dialog = new Dialog({
        title:   "SR3 Priority Character Creation",
        content,
        buttons: {
          confirm: {
            label:    "Create Character",
            icon:     "<i class='fas fa-check'></i>",
            callback: html => this._onConfirm(html, resolve),
          },
          cancel: {
            label:    "Skip",
            icon:     "<i class='fas fa-times'></i>",
            callback: () => resolve(false),
          },
        },
        default: "cancel",
        render:  html => this._activateListeners(html),
        close:   () => resolve(false),
      }, { width: 600, classes: ["sr3", "character-wizard-dialog"] });
      this._dialog.render(true);
    });
  }

  _activateListeners(html) {
    // Disable the Confirm button until all 5 categories are assigned
    html.closest(".dialog")
        .find(".dialog-button[data-button='confirm'] button")
        .prop("disabled", true);

    html.find(".priority-select").on("change", ev => {
      const cat = ev.currentTarget.dataset.category;
      const val = ev.currentTarget.value;

      // If another category already holds this priority, clear it
      if (val) {
        for (const [c, p] of Object.entries(this.assigned)) {
          if (p === val && c !== cat) {
            delete this.assigned[c];
            html.find(`.priority-select[data-category="${c}"]`).val("");
            html.find(`.priority-result[data-category="${c}"]`).text("").hide();
          }
        }
      }

      if (val) this.assigned[cat] = val;
      else     delete this.assigned[cat];

      this._refresh(html);
    });
  }

  _refresh(html) {
    const used = new Set(Object.values(this.assigned));

    for (const cat of CATEGORIES) {
      const cur = this.assigned[cat] ?? "";
      const sel = html.find(`.priority-select[data-category="${cat}"]`);

      // Disable already-used options in all other selects
      sel.find("option").each((_, opt) => {
        const v = opt.value;
        if (!v) return; // keep blank option always enabled
        opt.disabled = used.has(v) && v !== cur;
      });

      // Update result text
      const result = html.find(`.priority-result[data-category="${cat}"]`);
      if (cur && PRIORITY_TABLE[cat]?.[cur]) {
        result.text(PRIORITY_TABLE[cat][cur].label).show();
      } else {
        result.text("").hide();
      }
    }

    // Enable Confirm only when all five categories have an assignment
    const allDone = Object.keys(this.assigned).length === 5;
    html.closest(".dialog")
        .find(".dialog-button[data-button='confirm'] button")
        .prop("disabled", !allDone);
  }

  async _onConfirm(html, resolve) {
    if (Object.keys(this.assigned).length < 5) {
      ui.notifications.warn("Assign a priority (A–E) to all five categories before continuing.");
      return;
    }

    const upd = {};

    // Store priority assignments
    for (const cat of CATEGORIES) {
      upd[`system.priorities.${cat}`] = this.assigned[cat];
    }

    // Apply starting nuyen
    const resPri = this.assigned.resources;
    upd["system.nuyen"] = PRIORITY_TABLE.resources[resPri].nuyen;

    // Apply starting Magic rating
    const magPri  = this.assigned.magic;
    const magInfo = PRIORITY_TABLE.magic[magPri];
    upd["system.attributes.magic.base"] = magInfo.magicRating;
    if (magInfo.mundane) {
      upd["system.awakened.type"] = "none";
    }
    // Non-mundane paths: player picks tradition on the character sheet

    await this.actor.update(upd);
    resolve(true);
  }
}
