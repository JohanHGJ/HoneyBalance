import React, { useState } from 'react';
import { Toaster } from './components/ui/sonner';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Features } from './components/Features';
import { WhyUse } from './components/WhyUse';
import { HowItWorks } from './components/HowItWorks';
import { Testimonials } from './components/Testimonials';
import { CTASection } from './components/CTASection';
import { Footer } from './components/Footer';
import { LoginModal } from './components/LoginModal';
import { RegisterModal } from './components/RegisterModal';
import { ContactModal } from './components/ContactModal';

export default function App() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0F0F0F]">
      <Header
        onLoginClick={() => setIsLoginOpen(true)}
        onRegisterClick={() => setIsRegisterOpen(true)}
        onContactClick={() => setIsContactOpen(true)}
      />

      <main>
        <Hero
          onLoginClick={() => setIsLoginOpen(true)}
          onRegisterClick={() => setIsRegisterOpen(true)}
        />
        <Features />
        <WhyUse />
        <HowItWorks />
        <Testimonials />
        <CTASection onRegisterClick={() => setIsRegisterOpen(true)} />
      </main>

      <Footer onContactClick={() => setIsContactOpen(true)} />

      <LoginModal
        open={isLoginOpen}
        onOpenChange={setIsLoginOpen}
        onRegisterClick={() => setIsRegisterOpen(true)}
      />

      <RegisterModal
        open={isRegisterOpen}
        onOpenChange={setIsRegisterOpen}
        onLoginClick={() => setIsLoginOpen(true)}
      />

      <ContactModal open={isContactOpen} onOpenChange={setIsContactOpen} />

      <Toaster richColors position="top-center" />
    </div>
  );
}
