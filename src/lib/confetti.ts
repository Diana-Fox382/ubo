import confetti from 'canvas-confetti'

/** A burst of confetti; skipped automatically if the phone asks for reduced motion. */
export function celebrate(): void {
  void confetti({
    particleCount: 140,
    spread: 80,
    startVelocity: 45,
    origin: { y: 0.65 },
    colors: ['#ffb84d', '#7cd4c4', '#f28fad', '#9db4ff', '#f2f0ea'],
    disableForReducedMotion: true,
  })
}
