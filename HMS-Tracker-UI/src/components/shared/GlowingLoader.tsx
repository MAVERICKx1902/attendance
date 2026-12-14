import React from 'react';

interface GlowingLoaderProps {
  text?: string;
  className?: string;
}

export const GlowingLoader: React.FC<GlowingLoaderProps> = ({
  text = "Loading",
  className = ""
}) => {
  const letters = Array.from(text);

  return (
    <div className={`loader-wrapper ${className}`}>
      {letters.map((letter, index) => (
        <span
          key={index}
          className="loader-letter"
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          {letter === ' ' ? '\u00A0' : letter}
        </span>
      ))}
      <div className="loader"></div>
    </div>
  );
};
