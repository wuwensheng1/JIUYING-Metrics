import React from 'react';

interface TextAreaProps {
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  className?: string;
  disabled?: boolean;
}

export const TextArea: React.FC<TextAreaProps> = ({
  placeholder,
  value,
  onChange,
  rows = 4,
  className = '',
  disabled = false,
}) => {
  return (
    <textarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      disabled={disabled}
      className={`
        w-full px-3 py-2 border border-gray-300 rounded-md resize-none
        focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
        transition-all duration-200 placeholder-gray-400
        ${disabled ? 'bg-gray-100 cursor-not-allowed opacity-60' : ''}
        ${className}
      `}
    />
  );
};
