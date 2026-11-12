import React from 'react';
import elopiaLogoPng from '../assets/elopia-logo.png';
import elopiaLogoSvg from '../assets/elopia-logo.svg';

interface ElopiaLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showGlow?: boolean;
}

const sizeClasses = {
  xs: 'w-8 h-8',
  sm: 'w-12 h-12',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-32 h-32'
};

/**
 * ELOPIA Coffee Logo Component
 * Critical branding element - displays the official ELOPIA Coffee logo with full color design
 * 🏆 HIGH RESOLUTION: 1.3MB PNG file with coffee cup, steam, bean, and leaves
 * Use this component everywhere to maintain consistent branding
 */
export const ElopiaLogo: React.FC<ElopiaLogoProps> = ({ 
  size = 'md', 
  className = '',
  showGlow = false
}) => {
  const sizeClass = sizeClasses[size];
  
  if (showGlow) {
    return (
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl blur-md opacity-40 group-hover:opacity-60 transition-opacity"></div>
        <div className={`relative ${sizeClass} rounded-xl overflow-hidden border-2 border-white shadow-lg transform group-hover:scale-105 transition-transform bg-white p-1 ${className}`}>
          <img
            src={elopiaLogoPng}
            className="w-full h-full object-contain"
            alt="ELOPIA Coffee"
            onError={(e) => {
              e.currentTarget.src = elopiaLogoSvg;
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`${sizeClass} rounded-lg overflow-hidden bg-white p-1 border border-gray-200 shadow-sm ${className}`}>
      <img
        src={elopiaLogoPng}
        className="w-full h-full object-contain"
        alt="ELOPIA Coffee"
        onError={(e) => {
          e.currentTarget.src = elopiaLogoSvg;
        }}
      />
    </div>
  );
};

export default ElopiaLogo;
