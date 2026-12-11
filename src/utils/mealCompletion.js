// US-40 (Meal Completion): pure helpers that work out what a recipe takes from the pantry
// (no Vue, no storage). Recipes use free-text measures ("2", "250ml", "1 tbsp", "2 cloves"),
// the pantry uses g, kg, mL, L or units, so every quantity goes through a base unit first:
// grams (mass), millilitres (volume) or units (count). Between mass and volume the amount is an
// estimate: the typical density of the ingredient (FAO/INFOODS) or, when unknown, water.

import { TYPICAL_DENSITIES } from '@/constants/typicalDensities'
import { normalizeIngredient, sameIngredient } from '@/utils/recipes'

// Pantry units and how many base units each one holds.
const PANTRY_UNITS = {
  g: { kind: 'mass', factor: 1 },
  kg: { kind: 'mass', factor: 1000 },
  mL: { kind: 'volume', factor: 1 },
  L: { kind: 'volume', factor: 1000 },
  units: { kind: 'count', factor: 1 },
}

// Words used by recipes for a unit (singular, lower case) and its size in base units.
const RECIPE_UNITS = {
  mass: {
    mg: 0.001,
    g: 1,
    gr: 1,
    gram: 1,
    gramme: 1,
    kg: 1000,
    kilo: 1000,
    kilogram: 1000,
    oz: 28.35,
    ounce: 28.35,
    lb: 453.6,
    pound: 453.6,
  },
  volume: {
    ml: 1,
    millilitre: 1,
    milliliter: 1,
    cl: 10,
    dl: 100,
    l: 1000,
    litre: 1000,
    liter: 1000,
    tsp: 5,
    teaspoon: 5,
    tbsp: 15,
    tbs: 15,
    tbl: 15,
    tablespoon: 15,
    cup: 240,
    pint: 473,
  },
}

const FRACTIONS = { '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4 }

// Patterns for the amount at the start of a measure: "1 1/2", "1/2", "1.5", "2½" and "½".
const AMOUNTS = [
  [/^(\d+)\s+(\d+)\/(\d+)/, (m) => Number(m[1]) + Number(m[2]) / Number(m[3])],
  [/^(\d+)\/(\d+)/, (m) => Number(m[1]) / Number(m[2])],
  [
    /^(\d+(?:[.,]\d+)?)\s*([½⅓⅔¼¾])?/,
    (m) => Number(m[1].replace(',', '.')) + (FRACTIONS[m[2]] ?? 0),
  ],
  [/^([½⅓⅔¼¾])/, (m) => FRACTIONS[m[1]]],
]

const singular = (word) => (word.length > 2 && word.endsWith('s') ? word.slice(0, -1) : word)

function unitOf(word) {
  for (const [kind, units] of Object.entries(RECIPE_UNITS)) {
    const factor = units[word] ?? units[singular(word)]
    if (factor) return { kind, factor }
  }
  // "2", "2 large" or "3 cloves" count pieces.
  return { kind: 'count', factor: 1 }
}

/**
 * Reads a recipe measure: { amount, kind } with the amount in base units (g, mL or units),
 * or null when it has no amount ("pinch", "to taste", "").
 */
export function parseMeasure(measure) {
  const text = String(measure ?? '')
    .trim()
    .toLowerCase()
  for (const [pattern, read] of AMOUNTS) {
    const match = text.match(pattern)
    if (!match) continue
    const amount = read(match)
    if (!(amount > 0)) return null
    // Skips the end of a range ("2-3 cloves" uses 2) and reads the first word after the amount.
    const rest = text
      .slice(match[0].length)
      .replace(/^\s*[-–]\s*[\d.,/]+/, '')
      .trim()
    const word = rest.match(/^[a-z]+/)?.[0] ?? ''
    const { kind, factor } = unitOf(word)
    return { amount: amount * factor, kind }
  }
  return null
}

// Every name of the density table, written as the pantry compares names ("Rolled Oats" = "rolled oat").
const DENSITIES = new Map(
  TYPICAL_DENSITIES.flatMap((entry) =>
    entry.names.map((name) => [normalizeIngredient(name), entry]),
  ),
)

/** Typical density of an ingredient: { label, density } in g per mL, or null when unknown. */
export function typicalDensity(name) {
  const entry = DENSITIES.get(normalizeIngredient(name))
  return entry ? { label: entry.label, density: entry.density } : null
}

/**
 * Converts a parsed measure into a pantry unit. Mass and volume use the typical density of the
 * ingredient (water, 1 g = 1 mL, when unknown), so the result is approximate and rounded to whole
 * grams or millilitres, with `typical` naming the food whose density was used. Pieces cannot
 * become grams: null.
 */
export function toPantryUnit(parsed, unit, name) {
  const target = PANTRY_UNITS[unit]
  if (!parsed || !target) return null
  if (parsed.kind === target.kind)
    return { amount: parsed.amount / target.factor, approximate: false, typical: null }
  if (parsed.kind === 'count' || target.kind === 'count') return null
  const typical = typicalDensity(name)
  const density = typical?.density ?? 1
  const base = parsed.kind === 'volume' ? parsed.amount * density : parsed.amount / density
  return {
    amount: Math.max(1, Math.round(base)) / target.factor,
    approximate: true,
    typical: typical?.label ?? null,
  }
}

// Three decimals keep small amounts in kg or L (1 tbsp = 0.015 L).
export const roundQuantity = (value) => Math.round(value * 1000) / 1000

export function formatQuantity(amount, unit) {
  const value = roundQuantity(amount)
  if (unit === 'units') return `${value} ${value === 1 ? 'unit' : 'units'}`
  return `${value} ${unit}`
}

// Items with the soonest expiration date are used first.
const byExpiration = (a, b) => a.expirationDate.localeCompare(b.expirationDate)

/**
 * What cooking the recipe takes from the pantry, without changing it.
 * - consumed: one entry per pantry item used (amount before, removed and left, used up or not,
 *   approximate when estimated and `typical` with the food whose density was used)
 * - skipped: ingredients in the pantry whose measure cannot be converted (nothing removed);
 *   `id`, `unit` and `before` are those of the first item, so the amount can still be adjusted
 * - missing: ingredients that are not in the pantry (each name once)
 * - updates: [{ id, quantity }] for the pantry; quantity 0 means the item is used up
 */
export function planMealCompletion(ingredients, pantryItems) {
  const stock = new Map(pantryItems.map((item) => [item.id, item.quantity]))
  const consumed = [],
    skipped = [],
    missing = []

  for (const ingredient of ingredients ?? []) {
    const batches = pantryItems
      .filter((item) => sameIngredient(item.name, ingredient.name))
      .sort(byExpiration)
    if (!batches.length) {
      if (!missing.some((entry) => sameIngredient(entry.name, ingredient.name)))
        missing.push(ingredient)
      continue
    }

    // Recipe base units (g, mL or units) still to take; several batches of the same item
    // (e.g. two packs of butter) are emptied one after the other.
    const parsed = parseMeasure(ingredient.measure)
    let left = parsed?.amount ?? 0
    let converted = false
    for (const batch of batches) {
      const needed = toPantryUnit(
        parsed && { ...parsed, amount: left },
        batch.unit,
        ingredient.name,
      )
      if (!needed || left <= 0) continue
      converted = true
      const amount = Math.min(needed.amount, stock.get(batch.id))
      if (amount <= 0) continue
      const before = stock.get(batch.id)
      const remaining = roundQuantity(before - amount)
      stock.set(batch.id, remaining)
      // The share of the measure this batch covered, so it also works between mass and volume.
      left = roundQuantity(left * (1 - amount / needed.amount))
      consumed.push({
        id: batch.id,
        name: ingredient.name,
        measure: ingredient.measure,
        unit: batch.unit,
        before,
        removed: roundQuantity(amount),
        remaining,
        depleted: remaining <= 0,
        approximate: needed.approximate,
        typical: needed.typical,
      })
    }
    if (!converted) {
      const [first] = batches
      skipped.push({
        id: first.id,
        name: ingredient.name,
        measure: ingredient.measure,
        unit: first.unit,
        before: stock.get(first.id),
      })
    }
  }

  const updates = pantryItems
    .filter((item) => stock.get(item.id) !== item.quantity)
    .map((item) => ({ id: item.id, quantity: Math.max(0, stock.get(item.id)) }))
  return { consumed, skipped, missing, updates }
}
