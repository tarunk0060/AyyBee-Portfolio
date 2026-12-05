import { useEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navigation } from './components/Navigation';
import { Hero } from './components/Hero';
import { TrustedBy } from './components/TrustedBy';
import { ContentWins } from './components/ContentWins';
import { SelectedWork } from './components/SelectedWork';
import { Expertise } from './components/Expertise';
import { EditingProcess } from './components/EditingProcess';
import { ImpactReel } from './components/ImpactReel';
import { About } from './components/About';
import { Testimonials } from './components/Testimonials';
import { ContactCTA } from './components/ContactCTA';
import { Footer } from './components/Footer';
import { GrainOverlay } from './components/GrainOverlay';
import { ScrollMorph } from './components/ScrollMorph';
import { OrbitFlakeTraveller } from './components/OrbitFlake';
import { Loader } from './components/Loader';
import { whenIntroSettled } from './lib/intro';
import { useLenis } from './hooks/useLenis';
import { useReducedMotion } from './hooks/useReducedMotion';

export default function App() {
  const reduced = useReducedMotion();
  useLenis(!reduced);

  // Images & fonts change layout after load: keep ScrollTrigger positions accurate.
  useEffect(() => {
    // A refresh re-measures every section (heavy layout work): never during the intro or the
    // hero's entrance.
    const refresh = () => void whenIntroSettled().then(() => ScrollTrigger.refresh());
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);
    return () => window.removeEventListener('load', refresh);
  }, []);

  return (
    <>
      <a href="#work" className="skip-link">
        Skip to content
      </a>
      <Loader />
      <Navigation />
      <main>
        <Hero />
        <EditingProcess />
        <ImpactReel />
        <TrustedBy />
        <ContentWins />
        <SelectedWork />
        <Expertise />
        <About />
        <Testimonials />
        <ContactCTA />
      </main>
      <Footer />
      <ScrollMorph />
      <OrbitFlakeTraveller />
      <GrainOverlay />
    </>
  );
}
