const standard = Object.freeze({
  id: 'standard', label: '标准版', multi: true, team: true, spectatorMic: true,
  visitorVideo: true, pkMic: true, guestResult: true, guestLayouts: ['float', 'fixed'],
  advancedGuestPermissions: true, pkHistory: true, multiApproval: false,
  replay: true, spotlight: true
})
const yunlu = Object.freeze({
  ...standard, id: 'yunlu', label: '云麓版', team: false, visitorVideo: false,
  pkMic: false, guestResult: false, guestLayouts: ['float'], advancedGuestPermissions: false,
  pkHistory: false, multiApproval: true
})
const ranlive = Object.freeze({
  ...yunlu, id: 'ranlive', label: '燃 Live 版', multi: false, spectatorMic: false,
  replay: false, spotlight: false
})

export const editions = Object.freeze({ standard, yunlu, ranlive })
export const getEdition = id => Object.hasOwn(editions, id) ? editions[id] : standard
