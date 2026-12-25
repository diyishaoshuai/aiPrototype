// 两张本地图集分别为 4×4、5×5。同一礼物在直播间、背包、展馆使用同一个格子。
const gifts = [
  '桂花','扇子','花灯','情书','水晶鞋',
  '恋爱小熊','心动讯号','塔罗秘语','童话梦境','亲吻',
  '皇冠','游艇','星河','鲸际云游','踏青鹿鸣',
  '榴莲','多喝水','狂欢夏日','盛世烟火','青鸾琴语',
  '画中清澜','云朵来信','春日樱花'
]
function tile(type,n,index) {
  const pos=x=>100*x/(n-1)+'%'
  return `<em aria-hidden="true" class="yj-item yj-${type}" style="background-position:${pos(index%n)} ${pos(Math.floor(index/n))}"></em>`
}
export const giftArt=name=>tile('gift-art',5,gifts.indexOf(name))
export const storeArt=index=>tile('store-art',4,index)
