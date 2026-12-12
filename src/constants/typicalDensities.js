// US-40: typical density (grams per mL) of common ingredients, to turn cups and spoons into
// grams and back. Source: FAO/INFOODS Density Database, Version 2.0 (FAO, Rome, 2012),
// sheet "Density DB": https://openknowledge.fao.org/handle/20.500.14283/ap815e
// - Each value says the rows it comes from. With several rows, the median of the cooking and
//   food composition sources (RC, S&W, FNDDS, DK, KEN); bulk (ASI) and physics (TB) values only
//   when there is nothing else.
// - Milk, butter, yoghurt and cream are within 5% of water, and honey, cocoa powder and brown
//   sugar are not in the database: they all use water (1 g = 1 mL).
// - Names are closed lists of generic ingredients (compared without case or plural), so
//   "rice vinegar" or "butter beans" never take the weight of rice or butter.

export const FAO_DENSITY_SOURCE = 'https://openknowledge.fao.org/handle/20.500.14283/ap815e'

export const TYPICAL_DENSITIES = [
  {
    // Rows 391 (0.58), 393 (0.521) and 395 (0.67): "Wheat, flour".
    label: 'flour',
    density: 0.58,
    names: [
      'flour',
      'plain flour',
      'all-purpose flour',
      'all purpose flour',
      'wheat flour',
      'white flour',
      'self-raising flour',
      'self raising flour',
      'bread flour',
    ],
  },
  {
    // Rows 528 (0.95), 533 (0.90) and 534 (0.88): "Sugar", "Sugar, white".
    label: 'sugar',
    density: 0.9,
    names: ['sugar', 'white sugar', 'granulated sugar', 'caster sugar', 'superfine sugar'],
  },
  {
    // Row 532 (0.56): "Sugar, powdered".
    label: 'icing sugar',
    density: 0.56,
    names: ['icing sugar', 'powdered sugar', 'confectioners sugar'],
  },
  {
    // Rows 369 (0.85) and 372 (0.82): "Rice, raw", "Rice, white, raw".
    label: 'rice',
    density: 0.835,
    names: [
      'rice',
      'white rice',
      'long grain rice',
      'basmati rice',
      'jasmine rice',
      'arborio rice',
      'risotto rice',
    ],
  },
  {
    // Rows 364 (0.73) and 371 (0.73): "Rice, boiled", "Rice, white, boiled".
    label: 'cooked rice',
    density: 0.73,
    names: ['cooked rice', 'boiled rice'],
  },
  {
    // Row 354 (0.30-0.38): "Oats, rolled".
    label: 'rolled oats',
    density: 0.34,
    names: ['oats', 'rolled oats', 'porridge oats'],
  },
  {
    // Row 250 (0.92): "Oil, other than palmoil".
    label: 'oil',
    density: 0.92,
    names: [
      'oil',
      'vegetable oil',
      'sunflower oil',
      'rapeseed oil',
      'canola oil',
      'corn oil',
      'peanut oil',
      'groundnut oil',
    ],
  },
  {
    // Row 259 (0.918): "Oil, vegetable, olive".
    label: 'olive oil',
    density: 0.918,
    names: ['olive oil', 'extra virgin olive oil'],
  },
  {
    // Row 552 (1.217): "Salt, table".
    label: 'salt',
    density: 1.217,
    names: ['salt', 'table salt', 'fine salt'],
  },
]
