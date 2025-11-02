import React from 'react';
import { motion } from 'motion/react';
import { Mail, Phone, Facebook, Instagram, Twitter } from 'lucide-react';
import { Logo } from './Logo';

interface FooterProps {
  onContactClick: () => void;
}

export function Footer({ onContactClick }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0D0D0D] text-white pt-16 pb-8 shadow-[0_-4px_24px_rgba(255,216,169,0.15)]">
      <div className="container mx-auto px-4 md:px-8 lg:px-24">
        <div className="grid md:grid-cols-4 gap-8 mb-12">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <Logo className="w-12 h-12" variant="dark" />
              <span className="text-[#FFD8A9] text-xl font-semibold">HoneyBalance</span>
            </div>
            <p className="text-white/70 mb-6 max-w-md">
              La plataforma de finanzas más simple e intuitiva para pequeños negocios 
              y emprendimientos caseros.
            </p>
            <div className="flex gap-4">
              <motion.a
                href="#"
                whileHover={{ scale: 1.1, y: -2 }}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FFD8A9]/20 flex items-center justify-center transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </motion.a>
              <motion.a
                href="#"
                whileHover={{ scale: 1.1, y: -2 }}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FFD8A9]/20 flex items-center justify-center transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </motion.a>
              <motion.a
                href="#"
                whileHover={{ scale: 1.1, y: -2 }}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FFD8A9]/20 flex items-center justify-center transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </motion.a>
            </div>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-white mb-4">Enlaces</h4>
            <ul className="space-y-3">
              <li>
                <a href="#features" className="text-white/70 hover:text-[#FFD8A9] transition-colors">
                  Características
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="text-white/70 hover:text-[#FFD8A9] transition-colors">
                  Cómo funciona
                </a>
              </li>
              <li>
                <button onClick={onContactClick} className="text-white/70 hover:text-[#FFD8A9] transition-colors">
                  Soporte
                </button>
              </li>
              <li>
                <a href="#" className="text-white/70 hover:text-[#FFD8A9] transition-colors">
                  Blog
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white mb-4">Contacto</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-white/70">
                <Mail className="w-4 h-4 text-[#FFD8A9]" />
                <span>hola@honeybalance.com</span>
              </li>
              <li className="flex items-center gap-2 text-white/70">
                <Phone className="w-4 h-4 text-[#FFD8A9]" />
                <span>+1 (555) 123-4567</span>
              </li>
            </ul>
            <motion.button
              onClick={onContactClick}
              whileHover={{ scale: 1.05 }}
              className="mt-4 px-4 py-2 bg-[#FFD8A9] text-[#0F0F0F] rounded-lg hover:bg-[#EBA94E] transition-colors"
            >
              Contáctanos
            </motion.button>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-white/60 text-sm">
              © {currentYear} HoneyBalance. Todos los derechos reservados.
            </p>
            <div className="flex gap-6 text-sm">
              <a href="#" className="text-white/60 hover:text-[#FFD8A9] transition-colors">
                Política de privacidad
              </a>
              <a href="#" className="text-white/60 hover:text-[#FFD8A9] transition-colors">
                Términos de servicio
              </a>
              <a href="#" className="text-white/60 hover:text-[#FFD8A9] transition-colors">
                Cookies
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
