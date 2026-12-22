<template>
  <section v-if="snapshot" class="prd-demo" :data-demo="scene" aria-label="操作示例">
    <header class="prd-demo-head">
      <div class="prd-demo-heading">
        <span class="prd-demo-eyebrow">操作示例</span>
        <h2>{{ snapshot.title }}</h2>
      </div>
      <button v-if="snapshot.available" type="button" class="prd-demo-reset" data-demo-action="reset"
        aria-label="重置本段演示" @click="reset"><span aria-hidden="true">↺</span> 重置</button>
    </header>
    <p v-if="snapshot.description" class="prd-demo-description">{{ snapshot.description }}</p>
    <template v-if="snapshot.available">
      <div class="prd-demo-stage" :data-phase="snapshot.phaseId">
        <div class="prd-demo-stage-label">
          <span>模拟直播间</span><strong class="prd-demo-phase" data-demo-phase>{{ snapshot.phase }}</strong>
        </div>
        <div class="prd-demo-tiles" :data-layout="snapshot.tiles.length === 1 ? 'single' : snapshot.layout" aria-label="当前画面">
          <div v-for="tile in snapshot.tiles" :key="tile.id" class="prd-demo-tile"
            :class="{ 'is-large': tile.large, 'has-permission': tile.owner }" :data-seat="tile.id">
            <div class="prd-demo-tile-face">
              <span class="prd-demo-avatar" aria-hidden="true">{{ tile.label.slice(-1) }}</span>
              <strong>{{ tile.label }}</strong>
              <span v-if="tile.owner" class="prd-demo-permission">可全员放大</span>
            </div>
            <div v-if="tile.guests.length" class="prd-demo-guests">
              <span v-for="guest in tile.guests" :key="guest">{{ guest }}</span>
              <span v-if="snapshot.phaseId === 'pk' && tile.guests.length === 1" class="prd-demo-empty-seat">空麦位</span>
            </div>
          </div>
        </div>
        <div v-if="snapshot.result" class="prd-demo-result"><span>上场结果</span><strong>{{ snapshot.result }}</strong></div>
      </div>
      <div class="prd-demo-status" role="status"><span>当前状态</span><p>{{ snapshot.status }}</p></div>
      <p v-if="snapshot.countdown !== null" class="prd-demo-countdown" data-demo-countdown>{{ snapshot.countdownLabel || '观众应答剩余' }} {{ snapshot.countdown }} 秒</p>
      <div v-if="snapshot.actions.length" class="prd-demo-controls">
        <div class="prd-demo-controls-label">操作演示</div>
        <div class="prd-demo-actions">
          <button v-for="(action, index) in snapshot.actions" :key="action.id" type="button" :class="{ 'prd-demo-primary': index === 0 }"
            :data-demo-action="action.id" @click="run(action.id)">{{ action.label }}</button>
        </div>
      </div>
    </template>
    <div v-else class="prd-demo-status" role="status"><span>本版本不支持</span><p>{{ snapshot.status }}</p></div>
    <footer v-if="snapshot.available" class="prd-demo-caption">独立演示，不影响主原型</footer>
  </section>
</template>

<script setup>
import { shallowRef, watch } from 'vue'

const props = defineProps({
  scene: { type: String, required: true },
  edition: { type: String, default: 'standard' },
  createDemo: { type: Function, required: true }
})
let demo = null
const snapshot = shallowRef(null)
const sync = () => { snapshot.value = demo?.getSnapshot() ?? null }
function run(id) { demo?.dispatch(id); sync() }
function reset() { demo?.reset(); sync() }
watch([() => props.scene, () => props.edition], ([scene, edition]) => {
  demo = props.createDemo(scene, edition)
  sync()
}, { immediate: true })
watch(() => snapshot.value?.countdown != null, (pending, _previous, onCleanup) => {
  if (!pending) return
  const interval = setInterval(sync, 150)
  onCleanup(() => clearInterval(interval))
})
</script>

<style scoped>
.prd-demo-countdown {
  margin: 0;
  color: var(--prd-accent);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
