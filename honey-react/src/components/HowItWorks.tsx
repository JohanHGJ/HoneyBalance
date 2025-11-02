import React from 'react';
import { motion } from 'motion/react';
import { UserPlus, PenTool, BarChart3 } from 'lucide-react';
import { OptimizedBackground } from './OptimizedBackground';

const steps = [
  {
    icon: UserPlus,
    step: '01',
    title: 'Regístrate',
    description: 'Crea tu cuenta en menos de 3 minutos. Solo necesitas tu email y listo.',
  },
  {
    icon: PenTool,
    step: '02',
    title: 'Registra operaciones',
    description: 'Comienza a registrar tus ventas, gastos y productos de forma sencilla.',
  },
  {
    icon: BarChart3,
    step: '03',
    title: 'Visualiza tu balance',
    description: 'Revisa tu balance financiero en tiempo real con gráficos claros y simples.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-20 bg-gradient-to-b from-[#1C1C1C] to-[#0F0F0F] overflow-hidden">
      <OptimizedBackground />
      <div className="container relative z-10 mx-auto px-4 md:px-8 lg:px-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-[#F9F9F9] mb-4">¿Cómo funciona?</h2>
          <p className="text-[#F9F9F9]/80 max-w-2xl mx-auto">
            Tres pasos simples para comenzar a gestionar las finanzas de tu negocio.
          </p>
        </motion.div>

        <div className="max-w-5xl mx-auto">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.2 }}
              className="relative"
            >
              <div className="grid md:grid-cols-2 gap-8 items-center mb-16 last:mb-0">
                {/* Content - alternates sides on desktop */}
                <div className={`${index % 2 === 0 ? 'md:order-1' : 'md:order-2'} space-y-4`}>
                  <motion.div
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: index * 0.2 + 0.2 }}
                    className="inline-block"
                  >
                    <span className="text-[#FFD8A9]/40 text-6xl">{step.step}</span>
                  </motion.div>
                  <h3 className="text-[#F9F9F9]">{step.title}</h3>
                  <p className="text-[#F9F9F9]/80">{step.description}</p>
                </div>

                {/* Icon */}
                <div className={`${index % 2 === 0 ? 'md:order-2' : 'md:order-1'} flex justify-center`}>
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 360 }}
                    transition={{ duration: 0.6 }}
                    className="w-32 h-32 rounded-full bg-gradient-to-br from-[#FFD8A9] to-[#EBA94E] flex items-center justify-center shadow-xl shadow-[#FFD8A9]/20"
                  >
                    <step.icon className="w-16 h-16 text-[#0F0F0F]" strokeWidth={2} />
                  </motion.div>
                </div>
              </div>

              {/* Connector line - except for last item */}
              {index < steps.length - 1 && (
                <motion.div
                  initial={{ height: 0 }}
                  whileInView={{ height: '4rem' }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.2 + 0.4 }}
                  className="absolute left-1/2 transform -translate-x-1/2 w-0.5 bg-gradient-to-b from-[#FFD8A9] to-[#FFD8A9]/30 hidden md:block"
                  style={{ top: 'calc(100% - 4rem)' }}
                />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
