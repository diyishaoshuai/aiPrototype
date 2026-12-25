// 只引用直播间重构的业务状态和排座规则，不加载对方的页面、目录或路由。
export {createSession, VIEWER, EXTRAS, people, MATCH_WAIT} from '../live-pk-link/session.js'
export {seatRows} from '../live-pk-link/presentation.js'
