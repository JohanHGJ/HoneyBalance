import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Button } from './ui/button';
import { Logo } from './Logo';

interface HeaderProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onContactClick: () => void;
}

export function Header({ onLoginClick, onRegisterClick, onContactClick }: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setIsMobileMenuOpen(false);
    }
  };

  return (
    <motion.header
      className={`fixed top-0 left-0 right-0 z-50 bg-[#000000]/25 backdrop-blur-md transition-all duration-300 ease-in-out ${
        isScrolled 
          ? 'shadow-[0px_2px_8px_rgba(255,255,255,0.03)] border-b border-white/5'
          : ''
      }`}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <div className="container mx-auto px-4 md:px-8 lg:px-24">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <motion.div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => scrollToSection('hero')}
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.12 }}
          >
            <Logo className="w-11 h-11" />
            <span className="text-xl font-semibold text-[#FFD8A9] hidden sm:block">
              HoneyBalance
            </span>
          </motion.div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <button
              onClick={() => scrollToSection('hero')}
              className="text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors duration-150 relative group"
            >
              Inicio
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFD8A9] group-hover:w-full transition-all duration-300" />
            </button>
            <button
              onClick={onRegisterClick}
              className="text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors duration-150 relative group"
            >
              Registro
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFD8A9] group-hover:w-full transition-all duration-300" />
            </button>
            <button
              onClick={onLoginClick}
              className="text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors duration-150 relative group"
            >
              Login
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFD8A9] group-hover:w-full transition-all duration-300" />
            </button>
            <button
              onClick={onContactClick}
              className="text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors duration-150 relative group"
            >
              Contacto
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFD8A9] group-hover:w-full transition-all duration-300" />
            </button>
          </nav>

          {/* CTA Buttons - Desktop */}
          <div className="hidden md:flex items-center gap-3">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <Button
                variant="outline"
                onClick={onLoginClick}
                className="bg-transparent border-none text-[#F9F9F9] hover:bg-[#FFF8F0]/10 transition-all duration-150"
              >
                Login
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <Button
                onClick={onRegisterClick}
                className="bg-[#FFD8A9] text-[#0F0F0F] hover:bg-[#EBA94E] shadow-md hover:shadow-lg hover:shadow-[#FFD8A9]/20 transition-all duration-150"
              >
                Registro
              </Button>
            </motion.div>
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden flex items-center gap-2">
            <button
              className="p-2 text-[#F9F9F9]"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden pb-6 bg-[#0F0F0F]/98 backdrop-blur-sm -mx-4 px-4 border-t border-white/5"
          >
            <nav className="flex flex-col gap-4 mt-4">
              <button
                onClick={() => scrollToSection('hero')}
                className="text-left py-2 text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors"
              >
                Inicio
              </button>
              <button
                onClick={onRegisterClick}
                className="text-left py-2 text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors"
              >
                Registro
              </button>
              <button
                onClick={onLoginClick}
                className="text-left py-2 text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors"
              >
                Login
              </button>
              <button
                onClick={onContactClick}
                className="text-left py-2 text-[#F9F9F9] hover:text-[#FFD8A9] transition-colors"
              >
                Contacto
              </button>
              <div className="flex flex-col gap-2 pt-2">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    variant="outline"
                    onClick={onLoginClick}
                    className="w-full border-[#FFD8A9] text-[#FFD8A9] hover:bg-[#FFD8A9]/10"
                  >
                    Login
                  </Button>
                </motion.div>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    onClick={onRegisterClick}
                    className="w-full bg-[#FFD8A9] text-[#0F0F0F] hover:bg-[#EBA94E]"
                  >
                    Registro
                  </Button>
                </motion.div>
              </div>
            </nav>
          </motion.div>
        )}
      </div>
    </motion.header>
  );
}
