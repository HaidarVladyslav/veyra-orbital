import { SmoothScroll } from './components/SmoothScroll'
import { Faq } from './components/landing/Faq'
import { Footer } from './components/landing/Footer'
import { Hero } from './components/landing/Hero'
import { Journey } from './components/landing/Journey'
import { MissionTiers } from './components/landing/MissionTiers'
import { ReserveSection } from './features/reserve/ReserveSection'
import { StationExplorer } from './components/landing/station/StationExplorer'

function App() {
  return (
    <SmoothScroll>
      <main id="top">
        <Hero />
        <Journey />
        <StationExplorer />
        <MissionTiers />
        <ReserveSection />
        <Faq />
      </main>
      <Footer />
    </SmoothScroll>
  )
}

export default App
