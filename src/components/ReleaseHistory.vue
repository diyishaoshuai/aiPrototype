<template>
  <section class="prd-content prd-release-history" aria-label="修订记录">
    <p v-if="state === 'loading'" role="status">正在读取修订记录…</p>
    <p v-else-if="state === 'error'" role="status">
      暂时无法读取当前版本。<button type="button" class="prd-release-link" @click="$emit('retry')">重试</button>
    </p>
    <div v-else class="prd-table-wrap">
      <table aria-label="版本修订记录">
        <thead><tr><th scope="col">版本</th><th scope="col">修订日期</th><th scope="col">修订人</th><th scope="col">修订说明</th></tr></thead>
        <tbody>
          <tr v-for="entry in entries" :key="entry.version">
            <td>{{ entry.version }}</td>
            <td><time :datetime="entry.deployedOn">{{ entry.deployedOn }}</time></td>
            <td>{{ entry.author || '张森威' }}</td>
            <td>
              <ul><li v-for="(change, index) in entry.changes" :key="index">{{ change }}</li></ul>
              <details v-if="comparison(entry)" class="compare">
                <summary>与 {{ comparison(entry).previous }} 对比</summary>
                <section v-for="item in comparison(entry).items" :key="item.label">
                  <strong>{{ item.label }}</strong>
                  <div><small>原来</small>{{ item.before }}</div>
                  <div><small>修订后</small>{{ item.after }}</div>
                  <button v-if="item.chapter" type="button" class="prd-release-link" @click="$emit('jump', item.chapter)">查看当前规则 →</button>
                </section>
              </details>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
const props = defineProps({ entries: { type: Array, required: true }, state: { type: String, required: true }, comparisons:Object })
defineEmits(['retry','jump'])
function comparison(entry) {
  const detail = props.comparisons?.[entry.noteIds?.[0]]
  return detail?.version === entry.version ? detail : null
}
</script>

<style scoped>
.compare summary { color:var(--prd-accent); font-weight:650; cursor:pointer; }
.compare section { margin-top:10px; background:var(--prd-faint); border-radius:8px; padding:12px; }
.compare section div { display:grid; grid-template-columns:48px 1fr; margin-top:6px; gap:6px; }
.compare small { color:var(--prd-muted); font-size:12px; }
.compare div+div small { color:var(--prd-accent); font-weight:700; }
.compare button { margin:6px 0 0 54px; padding:0; }
</style>
