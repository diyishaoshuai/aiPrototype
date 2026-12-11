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
            <td><ul><li v-for="(change, index) in entry.changes" :key="index">{{ change }}</li></ul></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
defineProps({ entries: { type: Array, required: true }, state: { type: String, required: true } })
defineEmits(['retry'])
</script>
