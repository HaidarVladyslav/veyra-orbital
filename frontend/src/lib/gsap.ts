// Register GSAP plugins once and re-export, so every component imports from here.
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(ScrollTrigger, SplitText, MotionPathPlugin, useGSAP)

// Mobile browsers resize the viewport when the address bar shows/hides;
// don't recalculate every trigger (and jank) when that happens.
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, MotionPathPlugin, ScrollTrigger, SplitText, useGSAP }
