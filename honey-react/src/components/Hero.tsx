import React, { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Button } from './ui/button';
import { ArrowRight } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { AnimatedBackground } from './AnimatedBackground';

interface HeroProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
}

export function Hero({ onLoginClick, onRegisterClick }: HeroProps) {
  const [scrollY, setScrollY] = useState(0);
  const { scrollYProgress } = useScroll();
  
  // Parallax effect for background
  const backgroundY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  
  // Content stays fixed for the first portion of scroll
  const contentOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0.95]);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section id="hero" className="relative min-h-screen flex items-center pt-20 overflow-hidden bg-gradient-to-b from-[#0F0F0F] to-[#1C1C1C]">
      {/* Animated Background */}
      <motion.div
        className="absolute inset-0"
        style={{ y: backgroundY }}
      >
        <AnimatedBackground />
      </motion.div>

      <div className="container relative z-10 mx-auto px-4 md:px-8 lg:px-24 py-12 md:py-20">
        <motion.div
          className="grid md:grid-cols-2 gap-12 items-center"
          style={{ opacity: contentOpacity }}
        >
          {/* Left Column - Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="space-y-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <h1 className="text-[#F9F9F9] mb-4">
                Finanzas simples, decisiones inteligentes
              </h1>
              <p className="text-[#F9F9F9]/80 max-w-lg">
                Organiza tus ingresos, gastos e inventario con facilidad.
                HoneyBalance simplifica tus números para que te enfoques en crecer.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <motion.div
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  onClick={onRegisterClick}
                  className="bg-[#FFD8A9] text-[#0F0F0F] hover:bg-[#EBA94E] shadow-lg hover:shadow hover:shadow-[#FFD8A9]/30 dark:hover:shadow-[#FFD8A9]/40 transition-all duration-150 px-8 group"
                  size="lg"
                >
                  Usar ahora
                  <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </motion.div>
              <motion.div
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button
                  variant="outline"
                  className="border-[#FFD8A9] text-[#FFD8A9] hover:text-[#EBA94E] hover:bg-[#FFD8A9]/10 transition-all duration-150 px-8"
                  size="lg"
                  onClick={() => {
                    const section = document.getElementById('how-it-works');
                    section?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  Ver cómo funciona
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Right Column - Image */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative"
            style={{
              transform: `translateY(${scrollY * 0.1}px)`,
              transition: 'transform 0.1s ease-out'
            }}
          >
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1748609278627-4b0e483b9b70?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaW5hbmNpYWwlMjBkYXNoYm9hcmQlMjBhbmFseXRpY3N8ZW58MXx8fHwxNzYxODMxOTI0fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                alt="HoneyBalance Dashboard"
                className="w-full h-auto"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#FFD8A9]/20 to-transparent" />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
