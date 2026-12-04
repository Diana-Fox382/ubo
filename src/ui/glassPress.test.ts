import { describe, expect, it, vi } from 'vitest'
import { installGlassPress } from './glassPress'

type Listener = (e: Event) => void

/** Just enough of a DOM element: classes, attributes, listeners and `closest`. */
class FakeElement {
  classes = new Set<string>()
  attrs = new Map<string, string>()
  listeners = new Map<string, Set<Listener>>()
  disabled = false
  tag: string
  parent: FakeElement | null
  constructor(tag: string, classNames: string[] = [], parent: FakeElement | null = null) {
    this.tag = tag
    this.parent = parent
    classNames.forEach((c) => this.classes.add(c))
  }
  classList = {
    add: (c: string) => this.classes.add(c),
    remove: (c: string) => this.classes.delete(c),
  }
  getAttribute(name: string) {
    return this.attrs.get(name) ?? null
  }
  matches(selector: string) {
    return selector.split(',').some((part) => {
      const [tag, ...classes] = part.trim().split('.')
      return tag === this.tag && classes.every((c) => this.classes.has(c))
    })
  }
  closest(selector: string): FakeElement | null {
    if (this.matches(selector)) return this
    return this.parent ? this.parent.closest(selector) : null
  }
  addEventListener(type: string, fn: Listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type)!.add(fn)
  }
  removeEventListener(type: string, fn: Listener) {
    this.listeners.get(type)?.delete(fn)
  }
  fire(type: string) {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn({ type, target: this } as unknown as Event)
  }
}

function setup(soundOn = true) {
  const docListeners = new Map<string, Listener>()
  const doc = {
    addEventListener: (type: string, fn: Listener) => docListeners.set(type, fn),
    removeEventListener: (type: string) => docListeners.delete(type),
  } as unknown as Document
  const sound = vi.fn()
  const stop = installGlassPress(doc, { soundOn: () => soundOn, sound })
  const down = (target: FakeElement) => docListeners.get('pointerdown')?.({ target } as unknown as Event)
  const key = (target: FakeElement, k: string) => docListeners.get('keydown')?.({ target, key: k } as unknown as Event)
  return { sound, down, key, stop, docListeners }
}

describe('glass press', () => {
  it('a glass button is pressed from pointerdown until pointerup, and bubbles on pointerdown', () => {
    const { sound, down } = setup()
    const btn = new FakeElement('button', ['glass'])
    down(btn)
    expect(btn.classes.has('is-pressed')).toBe(true)
    expect(sound).toHaveBeenCalledTimes(1)
    btn.fire('pointerup')
    expect(btn.classes.has('is-pressed')).toBe(false)
    expect(sound).toHaveBeenCalledTimes(1)
  })

  it('leaving the button or a cancelled touch (a scroll) also releases it', () => {
    const { down } = setup()
    const btn = new FakeElement('button', ['glass'])
    down(btn)
    btn.fire('pointerleave')
    expect(btn.classes.has('is-pressed')).toBe(false)
    down(btn)
    btn.fire('pointercancel')
    expect(btn.classes.has('is-pressed')).toBe(false)
    // Released listeners are removed, not piled up.
    expect([...btn.listeners.values()].every((set) => set.size === 0)).toBe(true)
  })

  it('works from the icon inside the button, and for tab-bar tabs', () => {
    const { sound, down } = setup()
    const btn = new FakeElement('button', ['glass', 'is-on'])
    const icon = new FakeElement('svg', ['ic'], btn)
    down(icon)
    expect(btn.classes.has('is-pressed')).toBe(true)
    const tab = new FakeElement('button', ['tab'])
    down(tab)
    expect(tab.classes.has('is-pressed')).toBe(true)
    expect(sound).toHaveBeenCalledTimes(2)
  })

  it('ignores glass that is not a button, ordinary buttons and unavailable buttons', () => {
    const { sound, down } = setup()
    const panel = new FakeElement('div', ['glass'])
    const plain = new FakeElement('button', ['btn'])
    const off = new FakeElement('button', ['glass'])
    off.attrs.set('aria-disabled', 'true')
    const disabled = new FakeElement('button', ['glass'])
    disabled.disabled = true
    for (const el of [panel, plain, off, disabled]) {
      down(el)
      expect(el.classes.has('is-pressed')).toBe(false)
    }
    expect(sound).not.toHaveBeenCalled()
  })

  it('stays silent when sounds are off, but still presses', () => {
    const { sound, down } = setup(false)
    const btn = new FakeElement('button', ['glass'])
    down(btn)
    expect(btn.classes.has('is-pressed')).toBe(true)
    expect(sound).not.toHaveBeenCalled()
  })

  it('bubbles on Enter and Space from the keyboard', () => {
    const { sound, key } = setup()
    const btn = new FakeElement('button', ['glass'])
    key(btn, 'Enter')
    key(btn, ' ')
    key(btn, 'a')
    expect(sound).toHaveBeenCalledTimes(2)
  })

  it('can be stopped', () => {
    const { stop, docListeners } = setup()
    stop()
    expect(docListeners.size).toBe(0)
  })
})
