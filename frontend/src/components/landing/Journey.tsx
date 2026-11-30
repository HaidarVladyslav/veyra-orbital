import { useMediaQuery } from '../../hooks/useMediaQuery'
import { JourneyAnimated } from './journey/JourneyAnimated'
import { JourneyStatic } from './journey/JourneyStatic'

export function Journey() {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  return reduceMotion ? <JourneyStatic /> : <JourneyAnimated />
}
