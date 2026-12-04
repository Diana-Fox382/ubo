import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Call = [kind: 'set' | 'ramp', value: number, time: number]

class FakeParam {
  calls: Call[] = []
  setValueAtTime(value: number, time: number) {
    this.calls.push(['set', value, time])
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    this.calls.push(['ramp', value, time])
  }
}

class FakeOscillator {
  type = ''
  frequency = new FakeParam()
  started: number[] = []
  stopped: number[] = []
  connect<T>(node: T): T {
    return node
  }
  start(t: number) {
    this.started.push(t)
  }
  stop(t: number) {
    this.stopped.push(t)
  }
}

class FakeGain {
  gain = new FakeParam()
  connect<T>(node: T): T {
    return node
  }
}

/** An audio context that only records what it is asked to play. */
class FakeAudioContext {
  static last: FakeAudioContext | null = null
  state: AudioContextState = 'running'
  /** What resume() does: wake up, or stay asleep (an iPhone before the finger is lifted). */
  wakes = true
  currentTime = 10
  destination = {}
  oscillators: FakeOscillator[] = []
  constructor() {
    FakeAudioContext.last = this
  }
  createOscillator() {
    const osc = new FakeOscillator()
    this.oscillators.push(osc)
    return osc
  }
  createGain() {
    return new FakeGain()
  }
  /** Like a browser: the state changes a moment later, then the promise resolves. */
  resume() {
    return Promise.resolve().then(() => {
      if (this.wakes) this.state = 'running'
    })
  }
}

const fake = (audio: FakeAudioContext) => audio as unknown as AudioContext

/** Lets every pending promise callback run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

async function loadSound() {
  vi.resetModules()
  return import('./sound')
}

describe('bubble', () => {
  it('is the reference sound: a 380–490 Hz sine rising 2.7× in 70 ms, quiet by 160 ms', async () => {
    const { bubbleAt } = await loadSound()
    const audio = new FakeAudioContext()
    const gains: FakeGain[] = []
    audio.createGain = () => {
      const g = new FakeGain()
      gains.push(g)
      return g
    }
    bubbleAt(fake(audio), 2, () => 0.5)
    const [osc] = audio.oscillators
    expect(osc.type).toBe('sine')
    expect(osc.frequency.calls).toEqual([
      ['set', 435, 2],
      ['ramp', 435 * 2.7, 2.07],
    ])
    expect(gains[0].gain.calls).toEqual([
      ['set', 0.0001, 2],
      ['ramp', 0.18, 2.006],
      ['ramp', 0.09, 2.05],
      ['ramp', 0.0001, 2.16],
    ])
    expect(osc.started).toEqual([2])
    expect(osc.stopped).toEqual([2.18])
  })

  it('changes its tone a little every time, within 380–490 Hz', async () => {
    const { bubbleAt } = await loadSound()
    const audio = new FakeAudioContext()
    bubbleAt(fake(audio), 0, () => 0)
    bubbleAt(fake(audio), 0, () => 0.999999)
    expect(audio.oscillators[0].frequency.calls[0][1]).toBe(380)
    expect(audio.oscillators[1].frequency.calls[0][1]).toBeCloseTo(490, 3)
  })
})

describe('playBubble', () => {
  beforeEach(() => {
    FakeAudioContext.last = null
    vi.stubGlobal('window', { AudioContext: FakeAudioContext })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('plays at once when the audio is running', async () => {
    const { playBubble } = await loadSound()
    playBubble()
    expect(FakeAudioContext.last?.oscillators).toHaveLength(1)
  })

  it('waits for the audio to wake up, then plays once', async () => {
    const { playBubble, unlockAudio } = await loadSound()
    unlockAudio()
    const audio = FakeAudioContext.last!
    audio.state = 'suspended'
    playBubble()
    expect(audio.oscillators).toHaveLength(0)
    await settle()
    expect(audio.oscillators).toHaveLength(1)
  })

  it('on an iPhone the first bubble plays when the finger is lifted, and only once', async () => {
    const { playBubble, resumeOnRelease, unlockAudio } = await loadSound()
    unlockAudio()
    const audio = FakeAudioContext.last!
    audio.state = 'suspended'
    audio.wakes = false
    playBubble()
    await settle()
    expect(audio.oscillators).toHaveLength(0)
    // The finger is lifted: now the audio may start.
    audio.wakes = true
    resumeOnRelease()
    await settle()
    expect(audio.oscillators).toHaveLength(1)
    resumeOnRelease()
    await settle()
    expect(audio.oscillators).toHaveLength(1)
  })

  it('does nothing without Web Audio', async () => {
    vi.stubGlobal('window', {})
    const { playBubble, resumeOnRelease } = await loadSound()
    expect(() => {
      playBubble()
      resumeOnRelease()
    }).not.toThrow()
  })
})
