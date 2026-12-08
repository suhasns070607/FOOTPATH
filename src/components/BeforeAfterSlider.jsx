import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

export default function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeAlt = 'Footpath before repair',
  afterAlt = 'Footpath after repair',
}) {
  const [position, setPosition] = useState(50);

  if (!afterUrl) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <img src={beforeUrl} alt={beforeAlt} className="w-full h-72 sm:h-96 object-cover" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative w-full h-72 sm:h-96 overflow-hidden rounded-xl border border-slate-200 select-none bg-slate-900">
        {/* After image (full width underneath) */}
        <img
          src={afterUrl}
          alt={afterAlt}
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
        />

        {/* Before image clipped to slider position */}
        <img
          src={beforeUrl}
          alt={beforeAlt}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          draggable={false}
        />

        {/* Labels */}
        <span className="absolute top-3 left-3 rounded-md bg-slate-900/75 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
          Before
        </span>
        <span className="absolute top-3 right-3 rounded-md bg-brand-700/85 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
          After
        </span>

        {/* Divider Line & Handle */}
        <div
          className="absolute inset-y-0 w-0.5 bg-white shadow-lg pointer-events-none"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-800 shadow-lg border border-slate-200">
            <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>

        {/* Accessible range input overlaid across container */}
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison slider"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <p className="text-xs text-slate-500 text-center">
        Drag the slider horizontally to compare the reported condition and official repair.
      </p>
    </div>
  );
}
