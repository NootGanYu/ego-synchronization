<template>
  <label
    v-if="isBrowser"
    class="sync-interval">
    <span>{{ t('LabelSyncinterval') }}</span>
    <select
      v-model.number="syncIntervalStep"
      :aria-label="t('LabelSyncinterval')">
      <option
        v-for="(minutes, i) in syncIntervalSteps"
        :key="minutes"
        :value="i">
        {{ humanizeDuration(minutes * 60000) }}
      </option>
    </select>
  </label>
  <div v-else>
    <div
      class="text-h6"
      role="heading"
      aria-level="3">
      {{ t('LabelSyncinterval') }}
    </div>
    <v-slider
      v-model="syncIntervalStep"
      class="mt-8 mb-5"
      :aria-label="t('LabelSyncinterval')"
      :hint="t('DescriptionSyncinterval')"
      :min="0"
      :max="syncIntervalSteps.length-1"
      :step="1"
      :persistent-hint="true"
      :thumb-label="'always'"
      :ticks="'always'">
      <template #thumb-label="{ value: step }">
        {{ humanizeDuration(syncIntervalSteps[step] * 1000 * 60) }}
      </template>
    </v-slider>
  </div>
</template>

<script>
import humanizeDuration from 'humanize-duration'

export default {
  name: 'OptionSyncInterval',
  props: {
    value: {
      type: Number,
      default: 0,
    }
  },
  data() {
    const steps = [
      5, 10, 15, 20, 25, 30, 45, 60, 60 * 2, 60 * 3, 60 * 4, 60 * 6, 60 * 8, 60 * 12, 60 * 16, 60 * 24
    ]
    return {
      syncIntervalSteps: steps,
      syncIntervalStep: steps.reduce((closestIndex, value, index) => {
        const currentDelta = Math.abs(steps[closestIndex] - this.value)
        const newDelta = Math.abs(value - this.value)
        if (currentDelta > newDelta) return index
        else return closestIndex
      }, 0)
    }
  },
  watch: {
    value() {
      this.syncIntervalStep = this.syncIntervalSteps.reduce((closestIndex, value, index) => {
        const currentDelta = Math.abs(this.syncIntervalSteps[closestIndex] - this.value)
        const newDelta = Math.abs(value - this.value)
        if (currentDelta > newDelta) return index
        else return closestIndex
      }, 0)
    },
    syncIntervalStep(step) {
      this.$emit('input', this.syncIntervalSteps[step])
    },
  },
  methods: {
    humanizeDuration(duration) {
      if (this.isBrowser) {
        return humanizeDuration(duration, { language: 'zh_CN' })
      }
      return humanizeDuration(duration, {
        language: 'shortEn',
        largest: 2,
        round: true,
        languages: {
          shortEn: {
            y: () => 'y',
            mo: () => 'mo',
            w: () => 'w',
            d: () => 'd',
            h: () => 'h',
            m: () => 'm',
            s: () => 's',
            ms: () => 'ms'
          }
        }})
    }
  }
}
</script>

<style scoped>
.sync-interval {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0 10px;
  color: var(--ink);
  font-size: 14px;
}

.sync-interval select {
  appearance: auto;
  color: var(--brand);
  background-color: #f0f5ff;
  font: inherit;
  font-weight: 550;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
}
</style>
