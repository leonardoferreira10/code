<!-- US-28: structured AI recipe with times, servings, ingredient measurements and steps. -->
<template>
  <article
    data-testid="genai-sous-chef-generated-recipe"
    :data-recipe-name="recipe.name"
    aria-labelledby="chef-recipe-title"
  >
    <p class="w-fit rounded-full bg-lime px-3 py-1.5 text-xs font-semibold text-lime-ink">
      ✦ AI-generated recipe
    </p>
    <h2
      id="chef-recipe-title"
      data-testid="genai-sous-chef-generated-recipe-title"
      class="mt-3 text-[30px] leading-[1.05] font-semibold tracking-[-0.04em]"
    >
      {{ recipe.name }}
    </h2>
    <p class="mt-1.5 text-sm text-muted">Original recipe for the {{ profileName }} profile</p>
    <p v-if="recipe.description" class="mt-3 text-sm text-ink-soft">
      {{ recipe.description }}
    </p>

    <dl class="mt-5 grid grid-cols-4 gap-2 text-center">
      <div
        v-for="fact in facts"
        :key="fact.label"
        class="card flex flex-col-reverse rounded-[20px] bg-surface px-1 py-3"
      >
        <dt class="mt-0.5 text-[11px] text-muted">{{ fact.label }}</dt>
        <dd class="text-base font-semibold tracking-tight">{{ fact.value }}</dd>
      </div>
    </dl>

    <slot name="badges" />

    <section class="mt-6" aria-labelledby="chef-ingredients-title">
      <h3 id="chef-ingredients-title" class="px-1 text-sm font-semibold">
        Ingredients ({{ recipe.ingredients.length }})
      </h3>
      <p class="px-1 text-xs text-muted">For {{ formatServings(recipe.servings) }}</p>
      <ul data-testid="genai-sous-chef-generated-ingredients-list" class="mt-2.5 grid gap-2">
        <li
          v-for="ingredient in recipe.ingredients"
          :key="ingredient.name"
          data-testid="genai-sous-chef-generated-ingredient-row"
          :data-ingredient-name="ingredient.name"
          class="card flex items-center gap-2 rounded-[20px] bg-surface px-3.5 py-3 text-sm"
        >
          <span class="min-w-0 flex-1 font-medium">{{ ingredient.name }}</span>
          <span
            class="rounded-full px-2 py-0.5 text-[10px] font-medium"
            :class="ingredient.leftover ? 'bg-lime text-lime-ink' : 'bg-tile text-muted'"
            >{{ ingredient.leftover ? 'Leftover' : 'Not in pantry' }}</span
          >
          <span class="w-20 text-right text-xs font-medium text-ink-soft">{{
            ingredient.measure
          }}</span>
        </li>
      </ul>
    </section>

    <section class="mt-6" aria-labelledby="chef-steps-title">
      <h3 id="chef-steps-title" class="px-1 text-sm font-semibold">
        Steps ({{ recipe.steps.length }})
      </h3>
      <ol data-testid="genai-sous-chef-generated-steps-list" class="mt-2.5 grid gap-2">
        <li
          v-for="(step, index) in recipe.steps"
          :key="index"
          class="card flex gap-3 rounded-[20px] bg-surface p-3.5 text-sm"
        >
          <span
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white"
            >{{ index + 1 }}</span
          >
          <span>
            {{ step.text }}
            <span
              v-if="step.minutes"
              class="mt-1.5 block w-fit rounded-full bg-tile px-2 py-0.5 text-[11px] text-ink-soft"
              >⏱ {{ step.minutes }} min</span
            >
          </span>
        </li>
      </ol>
    </section>

    <p class="mt-4 rounded-[18px] bg-tile p-3.5 text-xs text-muted">
      ⓘ AI-generated content. Check ingredients against allergies before cooking.
      <template v-if="recipe.source === 'local'">
        Created by the built-in chef (no GenAI API key configured).
      </template>
    </p>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import { formatServings } from '@/utils/profile'

const props = defineProps({
  recipe: { type: Object, required: true },
  profileName: { type: String, required: true },
})

const facts = computed(() => [
  { label: 'Prep', value: `${props.recipe.prepMinutes} min` },
  { label: 'Cook', value: `${props.recipe.cookMinutes} min` },
  { label: 'Total', value: `${props.recipe.totalMinutes} min` },
  { label: 'Servings', value: props.recipe.servings },
])
</script>
