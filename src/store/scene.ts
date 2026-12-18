import { createContext } from 'react'

export const profiles = {
  high: { dpr: 1.75, radiance: 1024, antialias: true },
  low: { dpr: 1, radiance: 256, antialias: false },
  compact: { dpr: 1.25, radiance: 512, antialias: true },
}
export const SceneContext = createContext({
  profile: profiles.high,
  reduced: false,
  active: true,
})
