/** Common saree values offered as quick suggestions in the add/edit forms. */

export const FABRIC_PRESETS = [
  'Cotton',
  'Silk',
  'Banarasi Silk',
  'Kanjivaram Silk',
  'Chiffon',
  'Georgette',
  'Linen',
  'Organza',
  'Tussar Silk',
  'Crepe',
  'Net',
  'Satin',
  'Rayon',
  'Cotton Silk',
];

export const CATEGORY_PRESETS = [
  'Banarasi',
  'Kanjivaram',
  'Cotton',
  'Silk',
  'Chiffon',
  'Georgette',
  'Linen',
  'Organza',
  'Daily Wear',
  'Party Wear',
  'Bridal',
];

export const DESIGN_PRESETS = [
  'Plain',
  'Floral',
  'Temple Border',
  'Zari',
  'Bandhani',
  'Printed',
  'Embroidered',
  'Check',
  'Stripes',
  'Kalamkari',
  'Paisley',
];

export const COLOUR_PRESETS = [
  'Red',
  'Maroon',
  'Pink',
  'Magenta',
  'Orange',
  'Peach',
  'Yellow',
  'Cream',
  'Gold',
  'Green',
  'Teal',
  'Blue',
  'Navy',
  'Purple',
  'Lavender',
  'Brown',
  'Beige',
  'Grey',
  'Black',
  'White',
  'Silver',
];

/** Merge saved shop values with presets, removing duplicates (ignoring case). */
export function mergeOptions(...lists: string[][]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of lists) {
    for (const raw of list) {
      const v = raw.trim();
      const key = v.toLowerCase();
      if (!v || seen.has(key)) continue;
      seen.add(key);
      out.push(v);
    }
  }
  return out;
}
