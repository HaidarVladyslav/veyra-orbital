import { SmoothScroll } from './components/SmoothScroll'
import { Features } from './components/landing/Features'
import { Footer } from './components/landing/Footer'
import { Hero } from './components/landing/Hero'
import { HorizontalScroll } from './components/landing/HorizontalScroll'

function App() {
  return (
    <SmoothScroll>
      <main>
        <Hero />
        <HorizontalScroll />
        <Features />
      </main>
      <Footer />
    </SmoothScroll>
  )
}

export default App
