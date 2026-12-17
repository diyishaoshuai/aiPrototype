import { createAvatar } from '@dicebear/core'
import * as avataaars from '@dicebear/avataaars'

export function avatarFor(seed) {
  return createAvatar(avataaars, { seed }).toDataUriSync()
}
