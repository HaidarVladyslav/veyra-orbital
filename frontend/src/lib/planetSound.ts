/*
 * Planet sounds for the hero (Web Audio).
 *
 * - Nothing is created or downloaded until the visitor turns sound on (browsers
 *   require a user gesture before audio can play anyway).
 * - Mercury, Earth and Mars are real NASA/ESA clips (see public/audio/planets/CREDITS.md);
 *   Venus has no downloadable recording, so it is synthesized here.
 * - Only one planet plays at a time; switching crossfades.
 */

export type PlanetName = 'Mercury' | 'Venus' | 'Earth' | 'Mars'

const CLIPS: Partial<Record<PlanetName, string>> = {
  Mercury: '/audio/planets/mercury.m4a',
  Earth: '/audio/planets/earth.m4a',
  Mars: '/audio/planets/mars.m4a',
}

const MASTER_VOLUME = 0.7
const FADE_IN = 0.6
const FADE_OUT = 0.4

type Voice = { gain: GainNode; stop: (when: number) => void }

let ctx: AudioContext | null = null
let master: GainNode | null = null
const buffers = new Map<PlanetName, Promise<AudioBuffer | null>>()
let current: { name: PlanetName; voice: Voice } | null = null

function load(name: PlanetName) {
  const url = CLIPS[name]
  if (!ctx || !url) return Promise.resolve(null)
  let p = buffers.get(name)
  if (!p) {
    const audio = ctx
    p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((data) => audio.decodeAudioData(data))
      .catch(() => null)
    buffers.set(name, p)
  }
  return p
}

/** Turn sound on (must be called from a click/tap/keypress handler). Preloads the clips. */
export async function enableSound() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = MASTER_VOLUME
    master.connect(ctx.destination)
  }
  await ctx.resume()
  ;(Object.keys(CLIPS) as PlanetName[]).forEach(load)
}

/** Turn sound off: fade out whatever is playing and pause the audio engine. */
export function disableSound() {
  stopPlanet()
  const audio = ctx
  if (audio) setTimeout(() => audio.state === 'running' && !current && audio.suspend(), FADE_OUT * 1000 + 50)
}

export function isSoundAvailable() {
  return typeof window !== 'undefined' && 'AudioContext' in window
}

/** Play a planet's sound. `loop` keeps it going (mouse hover); otherwise it plays once (tap). */
export async function playPlanet(name: PlanetName, { loop = true } = {}) {
  if (!ctx || !master || ctx.state !== 'running') return
  if (current?.name === name) return
  stopPlanet()

  const audio = ctx
  const out = master
  const gain = audio.createGain()
  gain.gain.value = 0
  gain.connect(out)
  const token = { name, voice: { gain, stop: () => {} } as Voice }
  current = token

  let voice: Voice | null
  if (name === 'Venus') {
    voice = venusVoice(audio, gain)
  } else {
    const buffer = await load(name)
    if (current !== token || !buffer) {
      gain.disconnect()
      return
    }
    const src = audio.createBufferSource()
    src.buffer = buffer
    src.loop = loop
    src.connect(gain)
    src.start()
    if (!loop) src.onended = () => current === token && stopPlanet()
    voice = { gain, stop: (when) => src.stop(when) }
  }

  token.voice = voice
  const now = audio.currentTime
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(1, now + FADE_IN)
  if (!loop && name === 'Venus') setTimeout(() => current === token && stopPlanet(), 6000)
}

/** Fade out the current planet sound. */
export function stopPlanet() {
  if (!ctx || !current) return
  const { voice } = current
  current = null
  const now = ctx.currentTime
  voice.gain.gain.cancelScheduledValues(now)
  voice.gain.gain.setValueAtTime(voice.gain.gain.value, now)
  voice.gain.gain.linearRampToValueAtTime(0, now + FADE_OUT)
  voice.stop(now + FADE_OUT + 0.05)
  setTimeout(() => voice.gain.disconnect(), (FADE_OUT + 0.2) * 1000)
}

/**
 * Venus: a dense, slowly breathing low drone with filtered "wind" — evoking its
 * crushing CO₂ atmosphere. Clearly labelled as synthesized in the UI.
 */
function venusVoice(audio: AudioContext, out: GainNode): Voice {
  const nodes: AudioScheduledSourceNode[] = []

  // Two detuned low tones (beating) + a soft fifth
  for (const [freq, level] of [
    [73.4, 0.32],
    [73.9, 0.32],
    [110.2, 0.12],
  ] as const) {
    const osc = audio.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = freq
    const g = audio.createGain()
    g.gain.value = level
    osc.connect(g).connect(out)
    nodes.push(osc)
  }

  // Wind: looped noise through a lowpass whose cutoff slowly sweeps
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
  const data = noise.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02 // brown-ish noise
    data[i] = last * 3.5
  }
  const wind = audio.createBufferSource()
  wind.buffer = noise
  wind.loop = true
  const lowpass = audio.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 380
  lowpass.Q.value = 2
  const windGain = audio.createGain()
  windGain.gain.value = 0.5
  wind.connect(lowpass).connect(windGain).connect(out)
  nodes.push(wind)

  const lfo = audio.createOscillator()
  lfo.frequency.value = 0.12
  const lfoDepth = audio.createGain()
  lfoDepth.gain.value = 220
  lfo.connect(lfoDepth).connect(lowpass.frequency)
  nodes.push(lfo)

  nodes.forEach((n) => n.start())
  return { gain: out, stop: (when) => nodes.forEach((n) => n.stop(when)) }
}
