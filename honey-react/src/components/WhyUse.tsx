import React from 'react';
import { motion } from 'motion/react';
import { Zap, DollarSign, Smartphone, Heart } from 'lucide-react';
import { OptimizedBackground } from './OptimizedBackground';

const reasons = [
  {
    icon: Zap,
    title: 'Fácil de usar',
    description: 'Interfaz intuitiva diseñada para que cualquiera pueda usarla sin complicaciones.',
    color: '#D4A11A',
  },
  {
    icon: DollarSign,
    title: 'Completamente gratis',
    description: 'Sin costos ocultos, sin suscripciones. Acceso total a todas las funcionalidades.',
    color: '#7A9A86',
  },
  {
    icon: Smartphone,
    title: 'Acceso desde cualquier dispositivo',
    description: 'Gestiona tus finanzas desde computadora, tablet o móvil cuando lo necesites.',
    color: '#D4A11A',
  },
  {
    icon: Heart,
    title: 'Diseño intuitivo',
    description: 'Pensado para emprendedores, sin tecnicismos ni procesos complicados.',
    color: '#7A9A86',
  },
];

export function WhyUse() {
  return (
    <section id="why-use" className="relative py-20 bg-[#0F0F0F] overflow-hidden">
      <OptimizedBackground />
      <div className="container relative z-10 mx-auto px-4 md:px-8 lg:px-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-[#F9F9F9] mb-4">¿Por qué usar HoneyBalance?</h2>
          <p className="text-[#F9F9F9]/80 max-w-2xl mx-auto">
            Diseñado específicamente para pequeños negocios que buscan simplicidad y eficiencia.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {reasons.map((reason, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              whileHover={{ y: -5, transition: { duration: 0.2 } }}
              className="group"
            >
              <div className="bg-[#1C1C1C] rounded-2xl p-6 shadow-md hover:shadow-lg hover:shadow-[#FFD8A9]/10 transition-all duration-300 border border-[#F9F9F9]/10 h-full">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ duration: 0.3 }}
                  className="w-14 h-14 rounded-xl mb-5 flex items-center justify-center"
                  style={{ 
                    backgroundColor: `${reason.color}30`,
                  }}
                >
                  <reason.icon 
                    className="w-7 h-7" 
                    style={{ color: reason.color }}
                    strokeWidth={2}
                  />
                </motion.div>

                <h3 className="text-[#F9F9F9] mb-2">{reason.title}</h3>
                <p className="text-[#F9F9F9]/80 text-sm">{reason.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
