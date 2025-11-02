import React from 'react';
import { motion } from 'motion/react';
import { Star, Quote } from 'lucide-react';
import { OptimizedBackground } from './OptimizedBackground';

const testimonials = [
  {
    name: 'María González',
    business: 'Repostería María',
    comment: 'HoneyBalance transformó cómo manejo mis finanzas. Ahora sé exactamente cuánto gano y gasto cada día.',
    rating: 5,
    avatar: '👩‍🍳',
  },
  {
    name: 'Carlos Ramírez',
    business: 'Artesanías CR',
    comment: 'Simple, rápido y gratis. Exactamente lo que necesitaba para mi emprendimiento. ¡Lo recomiendo totalmente!',
    rating: 5,
    avatar: '👨‍🎨',
  },
  {
    name: 'Ana Martínez',
    business: 'Dulces Caseros Ana',
    comment: 'Antes llevaba todo en cuadernos. Con HoneyBalance tengo todo organizado y puedo ver mis números en segundos.',
    rating: 5,
    avatar: '👩‍💼',
  },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="relative py-20 bg-white dark:bg-[#1C1C1C] transition-colors duration-300 overflow-hidden">
      <OptimizedBackground />
      <div className="container relative z-10 mx-auto px-4 md:px-8 lg:px-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-[#1E1E1E] dark:text-[#FFF8F0] mb-4">Lo que dicen nuestros usuarios</h2>
          <p className="text-[#1E1E1E]/70 dark:text-[#FFF8F0]/80 max-w-2xl mx-auto">
            Emprendedores reales compartiendo su experiencia con HoneyBalance.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
              whileHover={{ y: -8, transition: { duration: 0.2 } }}
              className="group"
            >
              <div className="bg-[#FFF8F0] dark:bg-[#0F0F0F] rounded-2xl p-8 shadow-md hover:shadow-xl dark:hover:shadow-[#D4A11A]/10 transition-all duration-300 border border-[#1E1E1E]/5 dark:border-[#FFF8F0]/10 h-full relative">
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.15 + 0.2 }}
                  className="absolute -top-4 -right-4"
                >
                  <div className="w-12 h-12 rounded-full bg-[#D4A11A]/50 flex items-center justify-center shadow-lg">
                    <Quote className="w-6 h-6 text-[#0F0F0F]" fill="currentColor" />
                  </div>
                </motion.div>

                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-5 h-5 text-[#D4A11A] fill-[#D4A11A]"
                    />
                  ))}
                </div>

                <p className="text-[#1E1E1E]/80 dark:text-[#FFF8F0]/90 mb-6 italic">
                  "{testimonial.comment}"
                </p>

                <div className="flex items-center gap-3 pt-4 border-t border-[#1E1E1E]/10 dark:border-[#FFF8F0]/10">
                  <div className="w-12 h-12 rounded-full bg-[#D4A11A]/20 dark:bg-[#D4A11A]/30 flex items-center justify-center text-2xl">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <p className="text-[#1E1E1E] dark:text-[#FFF8F0] font-medium">{testimonial.name}</p>
                    <p className="text-[#1E1E1E]/60 dark:text-[#FFF8F0]/70 text-sm">{testimonial.business}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
