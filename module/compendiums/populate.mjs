/**
 * Compendium population — seeds example/template items on first load.
 *
 * The pre-populated book content (exact weapon names, spell stats, cyberware
 * costs, etc.) has been removed from this distribution to respect Catalyst
 * Game Labs' and FASA/FanPro's intellectual property rights. Shadowrun is a
 * registered trademark of The Topps Company, Inc.
 *
 * Instead, each core compendium pack is seeded with clearly-labeled [Example]
 * items that demonstrate the data schema. Replace or supplement these with
 * your own entries from your sourcebooks.
 *
 * Supplement packs (sr3-*-canncompanion, sr3-cyberware-manmachine, etc.) are
 * left completely empty — they exist for users who want to organise their own
 * data by sourcebook.
 *
 * HOW TO ADD YOUR OWN ITEMS:
 *   1. Open the compendium (Compendium tab → right-click → Edit)
 *   2. Click "Create Item" and fill in the fields, or use the Import button
 *      to load items from a JSON file
 *
 * Full schema reference: docs/COMPENDIUM_GUIDE.md
 */

import {
  EXAMPLE_WEAPONS, EXAMPLE_AMMO, EXAMPLE_ARMOR,
  EXAMPLE_SPELLS, EXAMPLE_ADEPTPOWERS, EXAMPLE_CYBERWARE,
  EXAMPLE_GEAR, EXAMPLE_PROGRAMS, EXAMPLE_EDGEFLAWS, EXAMPLE_CONTACTS
} from "../data/sr3-example-data.mjs";

const CURRENT_VERSION = "0.1.0";

// Only core packs get example items. Supplement packs are left empty.
const PACK_MAP = {
  "sr3-weapons":    EXAMPLE_WEAPONS,
  "sr3-ammo":       EXAMPLE_AMMO,
  "sr3-armor":      EXAMPLE_ARMOR,
  "sr3-spells":     EXAMPLE_SPELLS,
  "sr3-adeptpowers": EXAMPLE_ADEPTPOWERS,
  "sr3-cyberware":  EXAMPLE_CYBERWARE,
  "sr3-gear":       EXAMPLE_GEAR,
  "sr3-programs":   EXAMPLE_PROGRAMS,
  "sr3-edgeflaws":  EXAMPLE_EDGEFLAWS,
  "sr3-contacts":   EXAMPLE_CONTACTS
};

/**
 * Populate core compendium packs with schema example items.
 * Runs once per world when compendiumVersion doesn't match CURRENT_VERSION.
 */
export async function populateCompendiums({ force = false } = {}) {
  if (!game.user.isGM) return;

  const storedVersion = game.settings.get("sr3", "compendiumVersion");
  if (!force && storedVersion === CURRENT_VERSION) return;

  ui.notifications.info("SR3 | Loading example compendium items…");

  let totalCreated = 0;

  for (const [packName, data] of Object.entries(PACK_MAP)) {
    const collectionId = `sr3.${packName}`;
    const pack = game.packs.get(collectionId);
    if (!pack) {
      console.warn(`SR3 | Pack "${collectionId}" not found.`);
      continue;
    }

    const wasLocked = pack.locked;
    if (wasLocked) await pack.configure({ locked: false });
    await pack.getIndex();

    if ((force || storedVersion !== CURRENT_VERSION) && pack.index.size > 0) {
      const ids = pack.index.map(e => e._id);
      await pack.documentClass.deleteDocuments(ids, { pack: collectionId });
      await pack.getIndex();
    }

    if (!force && pack.index.size > 0) {
      if (wasLocked) await pack.configure({ locked: true });
      continue;
    }

    try {
      const created = await pack.documentClass.createDocuments(data, {
        pack: collectionId,
        keepId: false
      });
      totalCreated += created.length;
      console.log(`SR3 | Seeded ${created.length} example items into "${packName}".`);
    } catch (err) {
      console.error(`SR3 | Failed to seed "${packName}":`, err);
    }

    if (wasLocked) await pack.configure({ locked: true });
  }

  await game.settings.set("sr3", "compendiumVersion", CURRENT_VERSION);
  ui.notifications.info(
    `SR3 | Compendiums ready — ${totalCreated} example items loaded. ` +
    `Replace or supplement these with your own entries from your sourcebooks.`
  );
}
