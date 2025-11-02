import React from 'react';
import { motion } from 'motion/react';
import { Button } from './ui/button';
import { Sparkles, Check } from 'lucide-react';
import { OptimizedBackground } from './OptimizedBackground';

interface CTASectionProps {
  onRegisterClick: () => void;
}

const benefits = [
  'Sin costo inicial',
  'Sin tarjeta de crédito',
  'Configuración en 3 minutos',
  'Soporte incluido',
];

export function CTASection({ onRegisterClick }: CTASectionProps) {
  return (
    <section id="cta" className="relative py-20 bg-[#FFF8F0] dark:bg-[#0F0F0F] transition-colors duration-300 overflow-hidden">
      <OptimizedBackground />
      <div className="container relative z-10 mx-auto px-4 md:px-8 lg:px-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto"
        >
          <div className="bg-gradient-to-br from-[#FFD8A9] to-[#EBA94E] dark:from-[#FFD8A9]/50 dark:to-[#EBA94E] rounded-3xl p-8 md:p-12 shadow-2xl dark:shadow-[#FFD8A9]/20 relative overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 dark:bg-[#0F0F0F]/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 dark:bg-[#0F0F0F]/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="text-center mb-8"
              >
                <motion.div
                  animate={{ rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                  className="inline-block mb-4"
                >
                  <Sparkles className="w-12 h-12 text-[#0F0F0F] dark:text-[#0F0F0F]" />
                </motion.div>
                <p className="text-[#0F0F0F]/90 dark:text-[#0F0F0F]/80 max-w-2xl mx-auto">
                  Únete a cientos de emprendedores que ya están simplificando sus finanzas con HoneyBalance.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="grid md:grid-cols-2 gap-4 mb-8"
              >
                {benefits.map((benefit, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                    className="flex items-center gap-3 bg-white/10 dark:bg-[#0F0F0F]/20 backdrop-blur-sm rounded-xl p-4"
                  >
                    <div className="w-6 h-6 rounded-full bg-white/20 dark:bg-[#0F0F0F]/30 flex items-center justify-center flex-shrink-0">
                      <Check className="w-4 h-4 text-[#0F0F0F] dark:text-[#0F0F0F]" strokeWidth={3} />
                    </div>
                    <span className="text-[#0F0F0F] dark:text-[#0F0F0F] font-medium">{benefit}</span>
                  </motion.div>
                ))}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.8 }}
                className="text-center"
              >
                <motion.div
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button
                    onClick={onRegisterClick}
                    size="lg"
                    className="bg-[#0F0F0F] dark:bg-[#0F0F0F] text-[#FFD8A9] hover:bg-[#1C1C1C] dark:hover:bg-[#1C1C1C] hover:text-[#EBA94E] shadow-xl hover:shadow-2xl transition-all duration-150 px-12"
                  >
                    Comienza ahora — Es gratis
                  </Button>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
