'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'

export function StarRatingInput({
  value,
  onChange,
}: {
  value: number
  onChange: (rating: number) => void
}) {
  const [hover, setHover] = useState(0)

  return (
    <div className="flex gap-1">
      {Array.from({ length: 5 }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i + 1)}
          onMouseEnter={() => setHover(i + 1)}
          onMouseLeave={() => setHover(0)}
          aria-label={`Rate ${i + 1} star${i > 0 ? 's' : ''}`}
        >
          <Star
            className={`h-6 w-6 cursor-pointer ${
              (hover || value) > i ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'
            }`}
          />
        </button>
      ))}
    </div>
  )
}
