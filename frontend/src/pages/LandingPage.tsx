import NoiseFilters from '../components/NoiseFilters'
import BackgroundVideo from '../components/BackgroundVideo'
import GuideLines from '../components/GuideLines'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import SystemBar from '../components/SystemBar'
import WorkspaceMockup from '../components/WorkspaceMockup'
import Orchestration from '../components/Orchestration'
import Capabilities from '../components/Capabilities'
import Experience from '../components/Experience'
import ArchitectureWatermark from '../components/ArchitectureWatermark'
import FinalCTA from '../components/FinalCTA'
import Footer from '../components/Footer'

// This is the SAME landing page that already existed — visual design is
// untouched. The only functional change lives inside Navbar/FinalCTA, whose
// "Launch SarojAstra" / "Start with SarojAstra" buttons now route to /login.
export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-[#0c0c0c] overflow-x-hidden">
      <NoiseFilters />
      <BackgroundVideo />
      <GuideLines />

      <div className="relative z-10">
        <Navbar />
        <Hero />

        <div className="mt-10 md:mt-14">
          <SystemBar />
        </div>

        <div className="max-w-6xl mx-auto px-6 py-16 md:py-24">
          <WorkspaceMockup />
        </div>

        <Orchestration />
        <Capabilities />
        <Experience />
        <ArchitectureWatermark />
        <FinalCTA />
        <Footer />
      </div>
    </div>
  )
}
