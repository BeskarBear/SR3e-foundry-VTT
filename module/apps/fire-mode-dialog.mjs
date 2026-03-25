/**
 * SR3 Fire Mode Dialog
 * Handles fire mode selection (SS/SA/BF/FA) with SR3 power modifiers and
 * ammo tracking. ReloadDialog handles swapping ammo types from inventory.
 */

const DAMAGE_LEVELS = ["L", "M", "S", "D"];

/**
 * SR3 fire-mode definitions.
 *   powerMod — added to weapon's base Power for this mode
 *   rounds   — ammunition consumed per trigger pull
 *   modes    — which weapon mode token(s) unlock this option
 */
const FIRE_MODE_DEFS = {
  SS:   { label: "Single Shot",        rounds: 1,  powerMod: 0, modes: ["SS"] },
  SA:   { label: "Semi-Automatic",     rounds: 1,  powerMod: 0, modes: ["SA"] },
  BF:   { label: "Burst Fire",         rounds: 3,  powerMod: 2, modes: ["BF"] },
  FA_N: { label: "Full-Auto (Narrow)", rounds: 6,  powerMod: 5, modes: ["FA"] },
  FA_W: { label: "Full-Auto (Wide)",   rounds: 10, powerMod: 9, modes: ["FA"] },
};

export class FireModeDialog {
  /** @param {Item} weapon @param {Actor} actor */
  constructor(weapon, actor) {
    this.weapon = weapon;
    this.actor  = actor;
  }

  static async show(weapon, actor) {
    return new FireModeDialog(weapon, actor)._open();
  }

  async _open() {
    const ws = this.weapon.system;

    // Parse weapon fire modes from e.g. "SA/BF/FA" → ["SA","BF","FA"]
    const weaponModes = (ws.mode ?? "SS").split("/").map(m => m.trim());

    // APDS ammo cannot be fired in BF or FA modes (SR3 core)
    const isAPDS      = !!(ws.ammo?.noAutofire);
    const currentAmmo = ws.ammo?.current ?? 0;

    const options = [];
    for (const [key, fm] of Object.entries(FIRE_MODE_DEFS)) {
      if (!fm.modes.some(m => weaponModes.includes(m))) continue;

      const apdsBlocked = isAPDS && (key === "BF" || key === "FA_N" || key === "FA_W");
      const ammoShort   = currentAmmo < fm.rounds;

      // Compute final damage code: weapon base + ammo mod + fire-mode mod
      const finalPower = (ws.power ?? 0) + (ws.ammo?.powerMod ?? 0) + fm.powerMod;
      let levelIdx = DAMAGE_LEVELS.indexOf(ws.damageLevel ?? "M");
      const shift = ws.ammo?.levelChange ?? "none";
      if (shift === "up1")   levelIdx = Math.min(3, levelIdx + 1);
      if (shift === "up2")   levelIdx = Math.min(3, levelIdx + 2);
      if (shift === "down1") levelIdx = Math.max(0, levelIdx - 1);
      if (shift === "down2") levelIdx = Math.max(0, levelIdx - 2);
      const finalLevel = DAMAGE_LEVELS[levelIdx];

      options.push({
        key,
        label:    fm.label,
        rounds:   fm.rounds,
        powerMod: fm.powerMod,
        finalPower,
        finalLevel,
        dmgStr:   `${finalPower}${finalLevel}`,
        disabled: apdsBlocked || ammoShort,
        reason:   apdsBlocked ? "APDS cannot use autofire"
                : ammoShort   ? `Need ${fm.rounds} rounds (have ${currentAmmo})`
                : null,
      });
    }

    const recoilPenalty = ws.recoilPenalty ?? 0;

    const content = await renderTemplate(
      "systems/sr3/templates/apps/fire-mode-dialog.hbs",
      {
        weapon: this.weapon,
        options,
        currentAmmo,
        maxAmmo:      ws.ammo?.max ?? 0,
        ammoType:     ws.ammo?.type ?? "Regular",
        recoilPenalty,
        recoilComp:   ws.recoilComp ?? 0,
      }
    );

    return new Promise(resolve => {
      const dlg = new Dialog({
        title:   `${this.weapon.name} — Fire Mode`,
        content,
        buttons: { cancel: { label: "Cancel", callback: () => resolve(null) } },
        render:  html => this._activateListeners(html, options, recoilPenalty, resolve),
        close:   () => resolve(null),
      }, { width: 420, classes: ["sr3", "fire-mode-dialog"] });
      dlg.render(true);
    });
  }

  _activateListeners(html, options, currentRecoil, resolve) {
    html.find(".fire-mode-btn").on("click", async ev => {
      const key = ev.currentTarget.dataset.mode;
      const opt = options.find(o => o.key === key);
      if (!opt || opt.disabled) return;

      const fm = FIRE_MODE_DEFS[key];
      const ws = this.weapon.system;

      // Deduct ammo rounds
      const newAmmo = Math.max(0, (ws.ammo?.current ?? 0) - fm.rounds);

      // Accumulate recoil: rounds fired minus weapon recoilComp
      const newRecoil = currentRecoil + Math.max(0, fm.rounds - (ws.recoilComp ?? 0));

      await this.weapon.update({
        "system.ammo.current":  newAmmo,
        "system.recoilPenalty": newRecoil,
      });

      resolve({ key, opt, recoilPenalty: newRecoil });
    });
  }
}

/* ────────────────────────────────────────────────────────────────────────────
   RELOAD DIALOG
   ──────────────────────────────────────────────────────────────────────── */

export class ReloadDialog {
  /** @param {Item} weapon @param {Actor} actor */
  constructor(weapon, actor) {
    this.weapon = weapon;
    this.actor  = actor;
  }

  static async show(weapon, actor) {
    return new ReloadDialog(weapon, actor)._open();
  }

  async _open() {
    const ws        = this.weapon.system;
    const ammoItems = this.actor.items.filter(i => i.type === "ammo");

    const content = await renderTemplate(
      "systems/sr3/templates/apps/reload-dialog.hbs",
      {
        weapon:      this.weapon,
        currentAmmo: ws.ammo?.current ?? 0,
        maxAmmo:     ws.ammo?.max ?? 0,
        currentType: ws.ammo?.type ?? "Regular",
        ammoItems,
      }
    );

    return new Promise(resolve => {
      const dlg = new Dialog({
        title:   `Reload — ${this.weapon.name}`,
        content,
        buttons: {
          reload: {
            label:    "Reload",
            icon:     "<i class='fas fa-sync'></i>",
            callback: html => this._doReload(html, resolve),
          },
          cancel: {
            label:    "Cancel",
            callback: () => resolve(null),
          },
        },
        close: () => resolve(null),
      }, { width: 360, classes: ["sr3", "reload-dialog"] });
      dlg.render(true);
    });
  }

  async _doReload(html, resolve) {
    const ws           = this.weapon.system;
    const maxAmmo      = ws.ammo?.max ?? 0;
    const currentAmmo  = ws.ammo?.current ?? 0;
    const roundsNeeded = maxAmmo - currentAmmo;
    const selectedId   = html.find(".ammo-select").val();

    if (selectedId) {
      const ammoItem = this.actor.items.get(selectedId);
      if (!ammoItem) return resolve(null);

      const ams   = ammoItem.system;
      const qty   = ams.quantity ?? 0;
      const toUse = Math.min(roundsNeeded, qty);

      await this.weapon.update({
        "system.ammo.current":     currentAmmo + toUse,
        "system.ammo.type":        ammoItem.name,
        "system.ammo.powerMod":    ams.powerMod    ?? 0,
        "system.ammo.levelChange": ams.levelChange ?? "none",
        "system.ammo.noAutofire":  ams.noAutofire  ?? false,
        "system.recoilPenalty":    0,
      });
      await ammoItem.update({ "system.quantity": qty - toUse });

      ui.notifications.info(`${this.weapon.name} reloaded with ${ammoItem.name}.`);
      resolve({ ammoItem, used: toUse });
    } else {
      // Refill with current ammo type (GM convenience / no ammo tracking)
      await this.weapon.update({
        "system.ammo.current":  maxAmmo,
        "system.recoilPenalty": 0,
      });
      ui.notifications.info(`${this.weapon.name} reloaded.`);
      resolve({ reloaded: true });
    }
  }
}
