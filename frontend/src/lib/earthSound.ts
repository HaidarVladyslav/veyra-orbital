/*
 * Optional ambient sound for the hero (Web Audio): NASA's "Earth's Song" radio chorus, looped.
 *
 * - Nothing is created or downloaded until the visitor turns sound on (browsers require a
 *   user gesture before audio can play anyway). Credit: public/audio/earth/CREDITS.md.
 * - `setEarthPlaying` fades the loop in/out, e.g. when the hero scrolls in or out of view.
 */

const CLIP_URL = '/audio/earth/earth.m4a'
const VOLUME = 0.6
const FADE_IN = 1.2
const FADE_OUT = 0.6

let ctx: AudioContext | null = null
let gain: GainNode | null = null
let source: AudioBufferSourceNode | null = null
let buffer: Promise<AudioBuffer | null> | null = null
let wanted = false

export function isSoundAvailable() {
  return typeof window !== 'undefined' && 'AudioContext' in window
}

function load(audio: AudioContext) {
  buffer ??= fetch(CLIP_URL)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
    .then((data) => audio.decodeAudioData(data))
    .catch(() => null)
  return buffer
}

/** Turn sound on (call from a click/tap/keypress handler) and start the loop. */
export async function enableSound() {
  if (!ctx) {
    ctx = new AudioContext()
    gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(ctx.destination)
  }
  await ctx.resume()
  await setEarthPlaying(true)
}

/** Turn sound off: fade out and suspend the audio engine. */
export function disableSound() {
  setEarthPlaying(false)
  const audio = ctx
  if (audio) setTimeout(() => !wanted && audio.state === 'running' && audio.suspend(), FADE_OUT * 1000 + 50)
}

/** Fade the loop in or out. No-op until sound has been enabled. */
export async function setEarthPlaying(play: boolean) {
  wanted = play
  if (!ctx || !gain) return
  const audio = ctx
  const out = gain
  const now = audio.currentTime
  out.gain.cancelScheduledValues(now)
  out.gain.setValueAtTime(out.gain.value, now)

  if (!play) {
    out.gain.linearRampToValueAtTime(0, now + FADE_OUT)
    return
  }

  if (audio.state !== 'running') await audio.resume()
  if (!source) {
    const clip = await load(audio)
    if (!clip || !wanted || source) return
    source = audio.createBufferSource()
    source.buffer = clip
    source.loop = true
    source.connect(out)
    source.start()
  }
  out.gain.linearRampToValueAtTime(VOLUME, audio.currentTime + FADE_IN)
}
