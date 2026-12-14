import { useState } from 'react';
import { MEAL_IMAGES } from '../data/seedData';
import type { ImageKey } from '../types/nutrition';

interface FoodImageProps {
  imageKey: ImageKey;
  customSrc?: string;
  alt: string;
  className?: string;
}

export function FoodImage({ imageKey, customSrc, alt, className = '' }: FoodImageProps) {
  const [failed, setFailed] = useState(false);
  const src = customSrc || MEAL_IMAGES[imageKey] || MEAL_IMAGES.bibimbap;

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-surface-container-low text-primary flex items-center justify-center shrink-0 ${className}`}
      >
        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
          restaurant
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
