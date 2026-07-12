import { useRef, useState } from 'react';
import type { WheelSegment } from '../types';

const PALETTE = ['#065f46', '#b45309', '#7c2d12', '#1e3a8a', '#701a75', '#14532d', '#7f1d1d', '#374151'];

const SIZE = 260;
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 6;
const SPIN_MS = 4200;

function polarToCartesian(angleDeg: number, radius: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: CENTER + radius * Math.cos(rad), y: CENTER + radius * Math.sin(rad) };
}

function sliceCircle(startAngle: number, endAngle: number): string {
  const start = polarToCartesian(endAngle, RADIUS);
  const end = polarToCartesian(startAngle, RADIUS);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${CENTER} ${CENTER} L ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
}

interface PrizeWheelProps {
  segments: WheelSegment[];
  onResult: (segment: WheelSegment, index: number) => void;
  disabled?: boolean;
}

export function PrizeWheel({ segments, onResult, disabled }: PrizeWheelProps) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  const segAngle = 360 / segments.length;

  function spin() {
    if (spinning || disabled || segments.length === 0) return;
    const targetIndex = Math.floor(Math.random() * segments.length);
    const midAngle = targetIndex * segAngle + segAngle / 2;
    const jitter = (Math.random() - 0.5) * segAngle * 0.6;
    const extraSpins = 6;
    const currentNormalized = ((rotation % 360) + 360) % 360;
    const desiredFinalNormalized = ((360 - midAngle - jitter) % 360 + 360) % 360;
    let delta = desiredFinalNormalized - currentNormalized;
    if (delta < 0) delta += 360;
    const newRotation = rotation + extraSpins * 360 + delta;

    setSpinning(true);
    setRotation(newRotation);
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setSpinning(false);
      onResult(segments[targetIndex], targetIndex);
    }, SPIN_MS);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <div
          className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1"
          style={{
            width: 0,
            height: 0,
            borderLeft: '10px solid transparent',
            borderRight: '10px solid transparent',
            borderTop: '18px solid #111827',
          }}
        />
        <svg
          width={SIZE}
          height={SIZE}
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.17, 0.67, 0.2, 1)` : 'none',
          }}
        >
          {segments.map((seg, i) => {
            const start = i * segAngle;
            const end = start + segAngle;
            const mid = start + segAngle / 2;
            const labelPos = polarToCartesian(mid, RADIUS * 0.62);
            return (
              <g key={seg.id}>
                <path d={sliceCircle(start, end)} fill={PALETTE[i % PALETTE.length]} stroke="#fff" strokeWidth={1} />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  fill="#fff"
                  fontSize={12}
                  fontWeight={600}
                  textAnchor="middle"
                  transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                >
                  {seg.label}
                </text>
              </g>
            );
          })}
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke="#111827" strokeWidth={3} />
        </svg>
      </div>
      <button
        type="button"
        onClick={spin}
        disabled={spinning || disabled}
        className="rounded-full bg-emerald-700 px-8 py-3 font-semibold text-white disabled:opacity-40"
      >
        {spinning ? 'Spinning…' : 'Spin the Wheel'}
      </button>
    </div>
  );
}
