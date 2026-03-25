/**
 * SR3Roll — Shadowrun 3rd Edition dice pool roller
 *
 * SR3 mechanics:
 *  - Roll a pool of d6 dice against a Target Number (default TN 4)
 *  - Each die >= TN = 1 Success
 *  - Rule of Six (ALWAYS active, not Edge-gated): a 6 is a success AND is
 *    re-rolled; add that result to 6 and compare to TN again. Chain until
 *    no more 6s. E.g. 6+4=10 succeeds vs TN 8; 6+6=12 then re-roll again.
 *  - Rule of One: if ALL dice in the initial pool show 1 = botch (critical failure)
 *  - Open Test: roll and read raw die values as skill level (no TN) — used for
 *    Perception extended rolls, etc.
 *  - Extended Test: multiple rolls, accumulate successes until threshold met
 *
 * Usage:
 *   const roll = new SR3Roll(6, { tn: 4 });
 *   await roll.evaluate();
 *   console.log(roll.successes, roll.isBotch);
 */
export class SR3Roll {

  /**
   * @param {number} pool       - Number of dice to roll
   * @param {object} options
   * @param {number}  [options.tn=4]          - Target Number (default 4)
   * @param {number}  [options.threshold=1]   - Successes needed for success
   * @param {string}  [options.flavor=""]     - Chat flavor text
   * @param {string}  [options.actor=""]      - Actor name for chat display
   * @param {string}  [options.rollLabel=""]  - What is being rolled
   */
  constructor(pool, options = {}) {
    this.pool       = Math.max(0, Math.floor(pool));
    this.tn         = options.tn ?? 4;
    this.threshold  = options.threshold ?? 1;
    this.flavor     = options.flavor ?? "";
    this.actor      = options.actor ?? "";
    this.rollLabel  = options.rollLabel ?? "";

    // Each entry: { base: number, extra: number[], total: number }
    // base = original die result (1-6), extra = re-roll results from Rule of Six
    // total = effective value (base + sum of extra chain if 6s keep rolling)
    this.diceResults = [];
    this._evaluated  = false;
  }

  // ── EVALUATION ─────────────────────────────────────────────────────────

  async evaluate() {
    if (this._evaluated) return this;

    if (this.pool <= 0) {
      // No pool: one die, no successes possible (but check for botch)
      const r = new Roll("1d6");
      await r.evaluate();
      const val = r.terms[0].results[0].result;
      this.diceResults = [{ base: val, extra: [], total: val }];
    } else {
      this.diceResults = await this._rollPool(this.pool);
    }

    this._evaluated = true;
    return this;
  }

  /**
   * Roll n dice with Rule of Six (always on in SR3).
   * Returns array of { base, extra[], total }.
   * @private
   */
  async _rollPool(n) {
    const formula = `${n}d6`;
    const r = new Roll(formula);
    await r.evaluate();
    const baseResults = r.terms[0].results.map(res => res.result);

    const results = [];
    for (const base of baseResults) {
      const entry = { base, extra: [], total: base };
      if (base === 6) {
        // Rule of Six: keep re-rolling and adding until no more 6
        let running = 6;
        let rerollVal = 6;
        while (rerollVal === 6) {
          const rr = new Roll("1d6");
          await rr.evaluate();
          rerollVal = rr.terms[0].results[0].result;
          entry.extra.push(rerollVal);
          running += rerollVal;
        }
        entry.total = running;
      }
      results.push(entry);
    }
    return results;
  }

  // ── COMPUTED RESULTS ───────────────────────────────────────────────────

  /** Number of successes (dice where total >= TN) */
  get successes() {
    if (!this._evaluated) return 0;
    return this.diceResults.filter(d => d.total >= this.tn).length;
  }

  /** Net successes vs threshold */
  get netSuccesses() {
    return Math.max(0, this.successes - this.threshold);
  }

  /** Success = successes >= threshold (and not a botch) */
  get isSuccess() {
    return !this.isBotch && this.successes >= this.threshold;
  }

  /**
   * Botch (Rule of One): ALL dice in the initial pool show 1.
   * Only possible if pool > 0.
   */
  get isBotch() {
    if (!this._evaluated || this.pool === 0) return false;
    return this.diceResults.every(d => d.base === 1);
  }

  /**
   * Staging value: net successes ÷ 2, rounded down.
   * Used to determine damage staging (each 2 net successes stages damage up).
   */
  get stagingBonus() {
    return Math.floor(this.netSuccesses / 2);
  }

  /**
   * Wound modifier applied to TN for this roll (passed in from actor state).
   * Not stored here — the caller should add the wound mod to this.tn before constructing.
   */

  // ── DISPLAY ────────────────────────────────────────────────────────────

  /**
   * Send results to Foundry chat.
   * @param {object} [chatOptions] - Options for ChatMessage.create
   */
  async toMessage(chatOptions = {}) {
    if (!this._evaluated) await this.evaluate();

    const resultLabel = this.isBotch
      ? "BOTCH"
      : `${this.successes} ${this.successes === 1 ? "success" : "successes"}`;

    const diceDisplay = this.diceResults.map(d => {
      const isSuccess = d.total >= this.tn;
      const isOne     = d.base === 1;
      const hasSix    = d.base === 6;
      let cls = isOne ? "die-one" : isSuccess ? "die-hit" : "die-miss";
      let label = String(d.base);
      if (hasSix && d.extra.length > 0) {
        const chain = d.extra.join("+");
        label = `6+${chain}=${d.total}`;
        cls += " die-six";
      }
      return `<span class="sr3-die ${cls}" title="TN ${this.tn}">${label}</span>`;
    }).join(" ");

    const content = `
      <div class="sr3-roll-result ${this.isBotch ? "botch" : this.isSuccess ? "success" : "failure"}">
        <div class="sr3-roll-header">
          <strong>${this.actor ? this.actor + ": " : ""}${this.rollLabel || "Dice Roll"}</strong>
        </div>
        <div class="sr3-pool-label">${this.pool} dice vs TN ${this.tn}${this.threshold > 1 ? ` (threshold ${this.threshold})` : ""}</div>
        <div class="sr3-dice-tray">${diceDisplay}</div>
        <div class="sr3-result-label">${resultLabel}</div>
        ${this.threshold > 1 ? `<div class="sr3-net-successes">Net successes: ${this.netSuccesses}</div>` : ""}
      </div>
    `;

    return ChatMessage.create({
      content,
      sound: CONFIG.sounds.dice,
      ...chatOptions
    });
  }

  // ── STATIC FACTORY HELPERS ─────────────────────────────────────────────

  /**
   * Build a dice pool from skill + attribute and roll against a TN.
   * Defaulting: if skill is 0, roll Attribute at TN+4 (no skill penalty per SR3 p.44).
   * @param {number} skill     - Skill value (0 = untrained)
   * @param {number} attribute - Linked attribute value
   * @param {number} tn        - Target number (base, before wound modifiers)
   * @param {object} options   - SR3Roll options + modifier (flat die bonus/penalty)
   * @returns {SR3Roll}
   */
  static async rollPool(skill, attribute, tn, options = {}) {
    const modifier = options.modifier ?? 0;
    let pool = attribute + modifier;
    let effectiveTN = tn;

    if (skill === 0) {
      // Defaulting: use attribute alone at TN + 4
      effectiveTN = tn + 4;
    } else {
      pool = skill + attribute + modifier;
    }

    const roll = new SR3Roll(Math.max(0, pool), { ...options, tn: effectiveTN });
    return roll.evaluate();
  }

  /**
   * Roll initiative: base score + sum of d6 dice.
   * SR3: Initiative = Reaction + sum(d6s). At start of pass, subtract 10.
   * @param {number} base  - Reaction score (+ any bonuses)
   * @param {number} dice  - Number of initiative dice (1 base + wired reflexes etc.)
   * @returns {{ score: number, sum: number, rolls: number[] }}
   */
  static async rollInitiative(base, dice = 1) {
    const r = new Roll(`${dice}d6`);
    await r.evaluate();
    const rolls = r.terms[0].results.map(d => d.result);
    const sum   = rolls.reduce((a, b) => a + b, 0);
    const score = base + sum;
    return { score, sum, rolls, roll: r };
  }

  /**
   * Open Test: roll pool, return highest individual die total (with Rule of Six).
   * Used for perception-style extended checks where you want the raw die value.
   * @param {number} pool
   * @returns {{ highest: number, results: object[] }}
   */
  static async openTest(pool) {
    const roll = new SR3Roll(Math.max(1, pool), { tn: 2 }); // TN 2 = always succeeds
    await roll.evaluate();
    const highest = Math.max(...roll.diceResults.map(d => d.total));
    return { highest, results: roll.diceResults, roll };
  }
}
