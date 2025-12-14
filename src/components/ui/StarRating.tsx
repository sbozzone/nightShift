'use client';

import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  rating: number;
  onRatingChange: (rating: number) => void;
  starCount?: number;
}

export function StarRating({ rating, onRatingChange, starCount = 5 }: StarRatingProps) {
  return (
    <div className="flex justify-center space-x-2">
      {[...Array(starCount)].map((_, index) => {
        const ratingValue = index + 1;
        return (
          <button
            key={ratingValue}
            type="button"
            onClick={() => onRatingChange(ratingValue)}
            aria-label={`Rate ${ratingValue} out of ${starCount}`}
            className="focus:outline-none"
          >
            <Star
              className={cn(
                'h-10 w-10 cursor-pointer transition-colors',
                ratingValue <= rating ? 'fill-primary text-primary' : 'text-primary/50'
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
