// US-32 (Cook Mode): pure helpers that turn a recipe into cooking steps (no Vue, no network).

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
