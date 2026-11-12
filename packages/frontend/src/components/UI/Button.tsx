import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  className?: string;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  fullWidth = false,
}) => {
  const baseClasses = 'font-semibold rounded-xl active:scale-95 transition-transform min-h-[44px]';
  
  const variantClasses = {
    primary: `px-6 py-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-bold shadow-lg text-lg ${fullWidth ? 'w-full' : ''}`,
    secondary: 'px-4 py-3 bg-white border-2 border-orange-500 text-orange-600 font-semibold rounded-lg',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant]} ${className} ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      }`}
    >
      {children}
    </button>
  );
};
