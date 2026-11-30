import { SmoothScroll } from './components/SmoothScroll'
import { Features } from './components/landing/Features'
import { Footer } from './components/landing/Footer'
import { Hero } from './components/landing/Hero'
import { Journey } from './components/landing/Journey'
import { ReserveSection } from './features/reserve/ReserveSection'
import { StationExplorer } from './components/landing/station/StationExplorer'

function App() {
  return (
    <SmoothScroll>
      <main>
        <Hero />
        <Journey />
        <StationExplorer />
        <ReserveSection />
        <Features />
      </main>
      <Footer />
    </SmoothScroll>
  )
}

export default App
