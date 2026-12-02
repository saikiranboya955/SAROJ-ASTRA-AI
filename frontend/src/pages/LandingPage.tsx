import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Capabilities from '../components/Capabilities'
import About from '../components/About'
import Footer from '../components/Footer'

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-[var(--bg-app)] text-[var(--text-primary)] selection:bg-[var(--accent)] selection:text-white">
      <Navbar />

      <main>
        <Hero />
        <Capabilities />
        <About />
      </main>

      <Footer />
    </div>
  )
}
