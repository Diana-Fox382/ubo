import confetti from 'canvas-confetti'

/** A burst of confetti; skipped automatically if the phone asks for reduced motion. */
export function celebrate(): void {
  void confetti({
    particleCount: 140,
    spread: 80,
    startVelocity: 45,
    origin: { y: 0.65 },
    // Sage, moss, sand and a little clover pink, from the botanical palette.
    colors: ['#dbe9cb', '#bcd3a8', '#8ea47d', '#d6c7a6', '#eef3ea', '#e6b8c4'],
    disableForReducedMotion: true,
  })
}
