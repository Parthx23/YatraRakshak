import React from 'react';

interface BrandLogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  inverted = false,
  size = 'md',
  showWordmark = true,
}) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-[19px]';

  return (
    <div className="inline-flex items-center gap-2 shrink-0 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <path
          d="M20 3C12.268 3 6 9.268 6 17C6 26.8 20 38 20 38C20 38 34 26.8 34 17C34 9.268 27.732 3 20 3Z"
          fill={inverted ? '#FFFFFF' : '#58134B'}
        />
        <path
          d="M20 8.5L13 11.6V17.2C13 21.8 16 26 20 27.2C24 26 27 21.8 27 17.2V11.6L20 8.5Z"
          fill={inverted ? '#58134B' : '#FFFFFF'}
        />
        <path
          d="M18.7 20.8L16 18.1L17.3 16.8L18.7 18.2L22.9 14L24.2 15.3L18.7 20.8Z"
          fill={inverted ? '#FFFFFF' : '#58134B'}
        />
      </svg>
      {showWordmark && (
        <span className={`${textSize} font-bold tracking-tight whitespace-nowrap`}>
          <span className={inverted ? 'text-white' : 'text-[#171717]'}>Yatra</span>
          <span className={inverted ? 'text-white/90' : 'text-[#58134B]'}>Rakshak</span>
        </span>
      )}
    </div>
  );
};
