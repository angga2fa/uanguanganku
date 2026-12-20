import { useState } from 'react';
import { CategoryBreakdownItem } from '../types/finance';
import { formatCompactRupiah, formatRupiah } from '../utils/finance';
import { CategoryIcon } from './CategoryIcon';

export interface BarChartDatum {
  label: string;
  income: number;
  expense: number;
}

interface CashflowBarChartProps {
  data: BarChartDatum[];
  hideBalances?: boolean;
}

export function CashflowBarChart({ data, hideBalances = false }: CashflowBarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const rawMax = Math.max(0, ...data.flatMap((d) => [d.income, d.expense]));

  if (rawMax <= 0) {
    return (
      <div className="py-12 text-center text-sm font-semibold text-neutral-500">
        Belum ada pemasukan atau pengeluaran pada periode ini.
      </div>
    );
  }

  const maxVal = rawMax;

  const chartHeight = 176;
  const chartWidth = 520;
  const paddingLeft = 62;
  const paddingRight = 12;
  const paddingTop = 16;
  const paddingBottom = 28;
  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = chartHeight - paddingTop - paddingBottom;

  const groupWidth = plotWidth / Math.max(1, data.length);
  const barWidth = Math.min(18, Math.max(10, groupWidth * 0.28));
  const gapBetweenBars = 5;

  const yTicks = [0, 0.5, 1].map((ratio) => ({
    ratio,
    value: Math.round(maxVal * ratio),
    y: paddingTop + plotHeight * (1 - ratio),
  }));

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative">
      {hovered && (
        <div className="animate-reveal mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FDE047] text-black nb-card-sm px-3 py-2 text-xs">
          <span className="font-extrabold">Periode {hovered.label}</span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 tabular-nums font-mono font-bold">
            <span>Masuk: {formatRupiah(hovered.income, hideBalances)}</span>
            <span>Keluar: {formatRupiah(hovered.expense, hideBalances)}</span>
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="w-full h-auto overflow-visible select-none"
        role="img"
        aria-label="Grafik perbandingan pemasukan dan pengeluaran"
      >
        {yTicks.map((tick) => (
          <g key={tick.ratio}>
            <line
              x1={paddingLeft}
              x2={chartWidth - paddingRight}
              y1={tick.y}
              y2={tick.y}
              stroke="currentColor"
              className={tick.ratio === 0 ? 'text-black' : 'text-neutral-300'}
              strokeDasharray={tick.ratio === 0 ? undefined : '4 4'}
              strokeWidth={tick.ratio === 0 ? 2 : 1.5}
            />
            <text
              x={paddingLeft - 8}
              y={tick.y + 4}
              textAnchor="end"
              className="fill-neutral-700 text-[11px] font-bold font-mono tabular-nums"
            >
              {hideBalances ? '•••' : tick.value === 0 ? '0' : formatCompactRupiah(tick.value).replace('Rp ', '')}
            </text>
          </g>
        ))}

        {data.map((item, idx) => {
          const centerX = paddingLeft + idx * groupWidth + groupWidth / 2;
          const incH = (item.income / maxVal) * plotHeight;
          const expH = (item.expense / maxVal) * plotHeight;
          const incY = paddingTop + plotHeight - incH;
          const expY = paddingTop + plotHeight - expH;
          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx((prev) => (prev === idx ? null : idx))}
              className="cursor-pointer"
            >
              <rect
                x={centerX - groupWidth / 2}
                y={paddingTop}
                width={groupWidth}
                height={plotHeight}
                rx={4}
                className={`transition-colors duration-150 ${
                  isHovered ? 'fill-[#FEF9C3]' : 'fill-transparent'
                }`}
              />
              <rect
                x={centerX - barWidth - gapBetweenBars / 2}
                y={incY}
                width={barWidth}
                height={Math.max(3, incH)}
                rx={2}
                fill="#10B981"
                stroke="#000000"
                strokeWidth={1.5}
                opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                className="transition-all duration-150"
              />
              <rect
                x={centerX + gapBetweenBars / 2}
                y={expY}
                width={barWidth}
                height={Math.max(3, expH)}
                rx={2}
                fill="#FB7185"
                stroke="#000000"
                strokeWidth={1.5}
                opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                className="transition-all duration-150"
              />
              <text
                x={centerX}
                y={chartHeight - 8}
                textAnchor="middle"
                className={`text-[11px] font-bold transition-colors duration-150 ${
                  isHovered
                    ? 'fill-black font-extrabold'
                    : 'fill-neutral-600'
                }`}
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  totalAmount: number;
  hideBalances?: boolean;
}

export function CategoryDonutChart({
  items,
  totalAmount,
  hideBalances = false,
}: CategoryDonutChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  if (items.length === 0 || totalAmount <= 0) {
    return (
      <div className="py-10 text-center text-sm font-semibold text-neutral-500">
        Belum ada pengeluaran pada bulan ini.
      </div>
    );
  }

  const size = 140;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const activeItem = items.find((i) => i.categoryId === activeId) || items[0];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-neutral-200"
            strokeWidth={strokeWidth}
          />
          {items.map((item) => {
            const fraction = item.total / totalAmount;
            const dashLength = Math.max(0, fraction * circumference - 2);
            const dashOffset = -cumulative * circumference;
            cumulative += fraction;
            const isSelected = activeId === item.categoryId;
            const isActive = activeId === null || isSelected;

            return (
              <circle
                key={item.categoryId}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={isSelected ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                opacity={isActive ? 1 : 0.3}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setActiveId(item.categoryId)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() =>
                  setActiveId((prev) => (prev === item.categoryId ? null : item.categoryId))
                }
              />
            );
          })}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius - strokeWidth / 2}
            fill="none"
            stroke="currentColor"
            className="text-black pointer-events-none"
            strokeWidth={2}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2 pointer-events-none">
          <span className="text-[11px] font-bold text-neutral-700 truncate max-w-[84px]">
            {activeId ? activeItem.name : 'Total Keluar'}
          </span>
          <span className="text-[13px] font-extrabold font-mono text-black tabular-nums mt-0.5">
            {hideBalances
              ? 'Rp ••••'
              : formatCompactRupiah(activeId ? activeItem.total : totalAmount)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-1.5">
        {items.slice(0, 5).map((item) => {
          const isSelected = activeId === item.categoryId;
          return (
            <button
              key={item.categoryId}
              type="button"
              onMouseEnter={() => setActiveId(item.categoryId)}
              onMouseLeave={() => setActiveId(null)}
              onClick={() =>
                setActiveId((prev) => (prev === item.categoryId ? null : item.categoryId))
              }
              className={`w-full flex items-center justify-between gap-2 text-xs rounded-lg px-2.5 py-1.5 border-2 transition-colors text-left ${
                isSelected
                  ? 'bg-[#FDE047] text-black border-black nb-shadow-xs font-bold'
                  : 'border-transparent hover:border-black hover:bg-neutral-50'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-5 h-5 rounded-md border border-black flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                >
                  <CategoryIcon icon={item.icon} className="w-3 h-3" />
                </span>
                <span className={`font-semibold truncate ${isSelected ? 'text-black' : 'text-black'}`}>
                  {item.name}
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                <span className={`w-9 text-right text-[11px] font-bold ${isSelected ? 'text-black/80' : 'text-neutral-600'}`}>
                  {item.percentage}%
                </span>
                <span className={`min-w-[82px] text-right font-extrabold ${isSelected ? 'text-black' : 'text-black'}`}>
                  {formatRupiah(item.total, hideBalances)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
