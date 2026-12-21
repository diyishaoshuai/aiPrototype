<script setup>
import { ref } from 'vue'
import Icon from './LibraryIcon.vue'

defineProps({ item: Object, lazy: Boolean })
const failed = ref(false)
</script>

<template>
  <div class="cover" :class="item._id" aria-hidden="true">
    <template v-if="item.coverImage && !failed">
      <div v-for="n in item._id==='live-pk-link' ? 3 : 1" :key="n" class="screen"
        :class="{phone: item.category==='移动端', browser: item.category==='网页端'}">
        <img alt="" :loading="lazy ? 'lazy' : 'eager'" decoding="async" :fetchpriority="lazy ? 'low' : 'auto'" :src="item.coverImage" draggable="false" @error="failed=true">
      </div>
    </template>
    <Icon v-else name="collection" width="32" height="32"/>
  </div>
</template>

<style scoped>
.cover {
  container-type:inline-size;
  position:relative; display:grid; place-items:center; overflow:hidden;
  background:#e7ebf5; color:#77809c; aspect-ratio:2.05; width:100%;
}
.screen {
  position:absolute; width:82%; top:13%; overflow:hidden;
  border-radius:2cqw; box-shadow:0 2cqw 5cqw #15244923,0 0 0 .2cqw #1623450a;
  background:#fff; transition:transform .22s ease;
}
img { width:100%;display:block;pointer-events:none }
.browser { padding-top:3.9cqw }
.browser:before {
  content:'';position:absolute;top:1.4cqw;left:2cqw;width:1.15cqw;height:1.15cqw;
  border-radius:100%;background:#ff8c79;box-shadow:2cqw 0 #f5c16c,4cqw 0 #68ce9b;
}
.browser:after { content:'';position:absolute;top:3.9cqw;width:100%;height:1px;background:#1c253e0d }
.phone { width:33%; top:10%; border-radius:4cqw; border:.85cqw solid #262736; background:#242433; }
.activity-statistics { background:linear-gradient(120deg,#ccdefc,#d9eaff 49%,#bedaf9) }
.admin-overview { background:linear-gradient(115deg,#bce6e7,#d9f6f0 55%,#b2e3dc) }
.admin-overview img { width:101.1% }
.live-pk-link { background:linear-gradient(110deg,#d4cdfc,#ede3ff 55%,#d3c3f6) }
.live-pk-link .phone { width:25.2%; top:17%; border-width:.55cqw; border-radius:2.4cqw; height:49cqw }
.live-pk-link .phone:first-child { left:10%;transform:rotate(-6deg) }
.live-pk-link .phone:last-child { right:10%;transform:rotate(6deg) }
.live-pk-link .phone:nth-child(2) { width:28.5%;top:9%;z-index:1 }
.live-pk-link img { width:338%;max-width:none;transform:translate(-2%,-34.5%) }
.live-pk-link .phone:nth-child(2) img { transform:translate(-34.5%,-34.5%) }
.live-pk-link .phone:last-child img { transform:translate(-66.8%,-34.5%) }
.feedback-prototype {background:linear-gradient(110deg,#f8d5de,#ffebeb 56%,#ffd4de)}
.feedback-prototype .phone { width:38%; height:58cqw; border-width:.78cqw; }
.feedback-prototype img { width:267%;max-width:none;transform:translate(-31.25%,-20.65%) }
.whale-recharge { background:linear-gradient(120deg,#bbe3fb,#d9f2ff 56%,#c1ddff) }
.whale-recharge .phone {width:32%}
.yunjing-banner {background:linear-gradient(120deg,#d2d6fa,#f2edff 56%,#dacdf9)}
.yunjing-banner .phone {width:66%;top:6%;border:none;border-radius:0;background:none;box-shadow:none;filter:drop-shadow(0 2cqw 2cqw #27274e28)}
.xingqu-client { background:linear-gradient(115deg,#d1d8e7,#e7eaf4 51%,#c5cfe2) }
.xingqu-web { background:#e4defb }
.xingqu-h5 { background:#ffdfca }
.short-video-app { background:#dedafc }
.short-video-app .phone { width:30%; top:6% }
@media (prefers-reduced-motion:no-preference) {
  article:hover .cover:not(.live-pk-link) .screen { transform:translateY(-1cqw) }
}
</style>
