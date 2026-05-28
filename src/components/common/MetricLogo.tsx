import React from 'react';

interface MetricLogoProps {
  size?: number;
  className?: string;
  showText?: boolean;
  variant?: 'dark' | 'light';
}

export const MetricLogo: React.FC<MetricLogoProps> = ({
  size = 32,
  className = '',
  showText = false,
  variant = 'light',
}) => {
  const textColor = variant === 'dark' ? '#F1F5F9' : '#1E293B';

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <img
        src="/jiuying-logo.jpg"
        alt="JIUYING"
        width={size}
        height={size}
        className="object-contain rounded"
      />
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={`font-extrabold text-lg tracking-wider ${textColor}`}>JIUYING</span>
          <span className={`text-[10px] tracking-[0.2em] mt-0.5 ${textColor} opacity-60`}>METRIC PLATFORM</span>
        </div>
      )}
    </div>
  );
};
