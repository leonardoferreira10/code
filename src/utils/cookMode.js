// US-32 (Cook Mode): pure helpers that turn a recipe into cooking steps (no Vue, no network).

import { normalizeIngredient } from '@/utils/recipes'

// "STEP 1", "Step 2:" or "3." at the start of a line (but not "350 g of flour").
const STEP_LABEL = /^(?:step\s*\d+\s*[.:)-]?|\d+\s*[.)])\s*/i

// TheMealDB instructions are a single text: one paragraph per step, or one long paragraph.
export function splitInstructions(text) {
  const paragraphs = String(text ?? '')
    .split(/\r?\n/)
    .map((line) => line.replace(STEP_LABEL, '').trim())
    .filter(Boolean)
  if (paragraphs.length !== 1) return paragraphs
  // A single paragraph becomes one step per sentence.
  return paragraphs[0]
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
}

// AI recipes (US-28) already have steps; catalogue recipes have instructions to split.
export function cookingSteps(recipe) {
  if (Array.isArray(recipe?.steps)) {
    return recipe.steps.map((step) => String(step.text ?? '').trim()).filter(Boolean)
  }
  return splitInstructions(recipe?.instructions)
}

// Lower-case words in the singular, so "Onions" in a step matches the ingredient "Onion".
const words = (text) =>
  String(text ?? '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(normalizeIngredient)

// True when the step mentions the ingredient: its full name ("heavy cream") or its last word
// ("cream"), matched word by word so "butter" is not found in "buttermilk".
export function usesIngredient(step, ingredientName) {
  const text = ` ${words(step).join(' ')} `
  const name = words(ingredientName)
  if (!name.length) return false
  return text.includes(` ${name.join(' ')} `) || text.includes(` ${name.at(-1)} `)
}

// Every ingredient of the recipe, marked with whether the current step uses it.
export function stepIngredients(ingredients, step) {
  return (ingredients ?? []).map((ingredient) => ({
    ...ingredient,
    inStep: usesIngredient(step, ingredient.name),
  }))
}
