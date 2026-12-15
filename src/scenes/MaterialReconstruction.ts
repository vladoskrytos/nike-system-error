import { MathUtils } from 'three'
import { ease } from '../store/analysis'

// Pose starts at the last frame of REALITY CORRUPTED. Interpolate from that
// same frame on every scrub, so returning to the seam is exact.
export function reconstructPose(pose: number[], r: number, mobile: boolean) {
  if (!r) return
  const settle = ease(r, 0.03, 0.52)
  const crest = ease(r, 0.5, 0.75) * (1 - ease(r, 0.75, 1))
  const solid = ease(r, 0.75, 1)
  pose[1] =
    MathUtils.lerp(pose[1], mobile ? 6.62 : 5.98, settle) -
    0.28 * crest +
    0.19 * solid
  pose[2] = MathUtils.lerp(pose[2], 0.54, settle) - 0.83 * crest - 0.28 * solid
  pose[3] = MathUtils.lerp(pose[3], 0.24, settle) + 0.23 * crest
  pose[4] = MathUtils.lerp(pose[4], mobile ? -0.03 : -0.16, settle)
  pose[5] = MathUtils.lerp(pose[5], mobile ? -0.04 : 0.017, settle)
  pose[6] = MathUtils.lerp(pose[6], 0.11, settle) + 0.06 * crest
  pose[7] = MathUtils.lerp(pose[7], 0.28, settle) - 0.31 * crest + 0.05 * solid
  pose[8] =
    MathUtils.lerp(pose[8], mobile ? 0.32 : 0.12, settle) +
    0.085 * crest +
    0.14 * solid
}
