import React from 'react';
import { useLogoStore } from '../store/logoStore';

interface SystemLogoProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

const SystemLogo: React.FC<SystemLogoProps> = ({ size = 'small', className = '' }) => {
  const { logoImage } = useLogoStore();



  const sizeClasses = {
    small: 'h-12',
    medium: 'h-16',
    large: 'h-20',
  };

  if (!logoImage) {
    return null;
  }

  return (
    <img
      src={logoImage}
      className={`object-contain ${sizeClasses[size]} ${className}`}
      alt="System Logo"
    />
  );
};

export default SystemLogo;
