import { SmoothScroll } from './components/SmoothScroll'
import { Features } from './components/landing/Features'
import { Footer } from './components/landing/Footer'
import { Hero } from './components/landing/Hero'
import { Journey } from './components/landing/Journey'

function App() {
  return (
    <SmoothScroll>
      <main>
        <Hero />
        <Journey />
        <Features />
      </main>
      <Footer />
    </SmoothScroll>
  )
}

export default App
