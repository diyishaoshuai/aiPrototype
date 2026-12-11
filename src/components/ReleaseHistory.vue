<template>
  <section class="prd-content prd-release-history" aria-labelledby="site-release-heading">
    <h2 id="site-release-heading">部署版本</h2>
    <p>每次正式部署成功后加 0.1，按北京时间记录日期。文档基线和本地预览不计入正式部署。</p>
    <p v-if="state === 'loading'" role="status">正在读取部署记录…</p>
    <p v-else-if="state === 'error'" role="status">
      暂时无法读取部署记录。<button type="button" class="prd-release-link" @click="load">重试</button>
    </p>
    <p v-else-if="!entries.length" role="status">暂无自动登记的部署记录。</p>
    <template v-else>
      <p class="prd-release-latest">最新部署 <strong>{{ entries[0].version }}</strong></p>
      <div class="prd-table-wrap">
        <table aria-label="正式部署记录">
          <thead><tr><th scope="col">版本</th><th scope="col">修订日期</th><th scope="col">改动说明</th></tr></thead>
          <tbody>
            <tr v-for="entry in entries" :key="entry.version">
              <td>{{ entry.version }}</td>
              <td><time :datetime="entry.deployedOn">{{ entry.deployedOn }}</time></td>
              <td><ul><li v-for="(change, index) in entry.changes" :key="index">{{ change }}</li></ul></td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ url: { type: String, required: true } })
const entries = ref([])
const state = ref('loading')
let controller

async function load() {
  controller?.abort()
  const request = new AbortController()
  controller = request
  state.value = 'loading'
  try {
    const response = await fetch(props.url, { cache: 'no-store', signal: request.signal })
    if (response.status === 404 || (response.ok && response.headers.get('content-type')?.includes('text/html'))) {
      entries.value = []
    } else {
      if (!response.ok) throw new Error('Unable to read the release history')
      const data = await response.json()
      if (data.schema !== 1 || !Array.isArray(data.releases) ||
          data.releases.some(entry => !/^v\d+\.\d$/.test(entry?.version) || !/^\d{4}-\d{2}-\d{2}$/.test(entry?.deployedOn) ||
            !Array.isArray(entry?.changes) || entry.changes.some(change => typeof change !== 'string'))) {
        throw new Error('Invalid release history')
      }
      entries.value = [...data.releases].reverse()
    }
    state.value = 'ready'
  } catch {
    if (!request.signal.aborted) state.value = 'error'
  }
}

onMounted(load)
onBeforeUnmount(() => controller?.abort())
</script>
