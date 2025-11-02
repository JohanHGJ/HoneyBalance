import React from 'react';
import logo from 'figma:asset/20f6dbbec0bdd1e8ea7552f572c33a86def93314.png';

interface LogoProps {
  className?: string;
  variant?: 'auto' | 'light' | 'dark';
}

export function Logo({ className = 'w-12 h-12' }: LogoProps) {
  // Aplicar filtro color melocotón (#FFD8A9) para modo oscuro
  return (
    <img
      src={logo}
      alt="HoneyBalance Logo"
      className={`${className} object-contain transition-all duration-300`}
      style={{
        filter: 'brightness(0) saturate(100%) invert(85%) sepia(15%) saturate(800%) hue-rotate(330deg) brightness(105%) contrast(100%)'
      }}
    />
  );
}
