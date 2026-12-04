/** Where an element is on screen: its centre (viewport px), turn (deg, clockwise) and scale. */
export interface Pose {
  x: number
  y: number
  angle: number
  scale: number
}

/**
 * CSS transform that puts an element of size w×h (laid out at the viewport's top left corner,
 * transform-origin at its centre) into `pose`. The same functions in every keyframe, so
 * the browser interpolates each one: the move, the turn and the zoom.
 */
export function poseTransform(pose: Pose, w: number, h: number): string {
  const r = (v: number) => Math.round(v * 100) / 100
  return `translate(${r(pose.x - w / 2)}px, ${r(pose.y - h / 2)}px) rotate(${r(pose.angle)}deg) scale(${Math.round(pose.scale * 1000) / 1000})`
}

/** Angle of a segment's middle on screen, 0…360 clockwise from the top. */
function screenAngle(midDeg: number, rotationDeg: number): number {
  return (((midDeg + rotationDeg) % 360) + 360) % 360
}

/** Labels on the left half of the wheel are turned the other way, so that none is upside down. */
export function labelFlipped(midDeg: number, rotationDeg: number): boolean {
  return screenAngle(midDeg, rotationDeg) > 180
}

/** On-screen angle of a label's baseline, −90…90 (labels run along the radius, upright). */
export function labelAngle(midDeg: number, rotationDeg: number): number {
  const a = screenAngle(midDeg, rotationDeg)
  return a > 180 ? a + 90 - 360 : a - 90
}

/** Close-up zoom for a box of width `w` (with side padding `padX`): as big as fits the screen, up to `max`. */
export function closeUpScale(w: number, padX: number, viewportW: number, margin = 18, max = 1.3): number {
  const fit = (viewportW - 2 * margin) / (w + 2 * padX)
  return Math.max(0.5, Math.min(max, fit))
}
