import React from 'react';
import { motion } from 'motion/react';
import { TrendingUp, Receipt, Package } from 'lucide-react';
import { OptimizedBackground } from './OptimizedBackground';

const features = [
  {
    icon: TrendingUp,
    title: 'Control de ventas',
    description: 'Registra y visualiza tus ventas diarias de forma simple y rápida.',
    color: '#FFD8A9',
  },
  {
    icon: Receipt,
    title: 'Registro de gastos',
    description: 'Mantén un seguimiento claro de todos tus gastos operativos.',
    color: '#C9D6A5',
  },
  {
    icon: Package,
    title: 'Gestión de inventario',
    description: 'Control básico y efectivo de tu stock y productos.',
    color: '#EBA94E',
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-20 bg-[#1C1C1C] overflow-hidden">
      <OptimizedBackground />
      <div className="container relative z-10 mx-auto px-4 md:px-8 lg:px-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-[#F9F9F9] mb-4">¿Qué es HoneyBalance?</h2>
          <p className="text-[#F9F9F9]/80 max-w-2xl mx-auto">
            Una plataforma diseñada para simplificar la gestión financiera de pequeños negocios
            y emprendimientos caseros.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }}
              className="group"
            >
              <div className="bg-[#0F0F0F] rounded-2xl p-8 shadow-md hover:shadow-xl hover:shadow-[#FFD8A9]/10 transition-all duration-300 border border-[#F9F9F9]/10 h-full">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ duration: 0.3 }}
                  className="w-16 h-16 rounded-xl mb-6 flex items-center justify-center"
                  style={{ 
                    backgroundColor: `${feature.color}30`,
                  }}
                >
                  <feature.icon 
                    className="w-8 h-8" 
                    style={{ color: feature.color }}
                    strokeWidth={2}
                  />
                </motion.div>

                <h3 className="text-[#F9F9F9] mb-3">{feature.title}</h3>
                <p className="text-[#F9F9F9]/80">{feature.description}</p>

                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: '100%' }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.15 + 0.3 }}
                  className="h-1 rounded-full mt-6"
                  style={{ backgroundColor: feature.color }}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
