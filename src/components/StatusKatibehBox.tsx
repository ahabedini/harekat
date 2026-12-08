// کادر کتیبه پله‌ای توخالی با حاشیه پیوسته و تراز عمودی مرکزی متن برای توضیحات وضعیت
import React, { useLayoutEffect, useRef, useState } from 'react';

interface StatusKatibehBoxProps {
  step?: number;
  strokeColor: string;
  strokeWidth?: number;
  fitContent?: boolean;
  className?: string;
  contentClassName?: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  title?: string;
  children: React.ReactNode;
}

export const StatusKatibehBox: React.FC<StatusKatibehBoxProps> = ({
  step = 8.4,
  strokeColor,
  strokeWidth = 2,
  fitContent = false,
  className = '',
  contentClassName = 'px-3.5 py-1',
  onClick,
  onPointerDown,
  title,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({
    w: 240,
    h: Math.round(step * 6 * 10) / 10,
  });

  // اندازه‌گیری فوری عرض و ارتفاع کانتینر تا خط حاشیه دقیقاً منطبق بر ابعاد واقعی رسم شود
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setBoxSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };

    updateSize();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [step]);

  const { w, h } = boxSize;
  const s = step;
  // مسیر دقیق ۶ مربعی (حذف ردیف میانی از ۳ مربع کناری و چسباندن بخش پایین به بالا)
  const svgPath = `M ${s} ${s * 2} H ${Math.max(s * 2, w - s * 2)} V ${s} H ${Math.max(
    s,
    w - s
  )} V 0 H ${w} V ${Math.max(s * 3, h - s)} H ${Math.max(s, w - s)} V ${h} H ${s} V ${Math.max(
    s * 3,
    h - s
  )} H 0 V ${s * 3} H ${s} Z`;

  return (
    <div
      ref={containerRef}
      onPointerDown={onPointerDown}
      onClick={onClick}
      title={title}
      className={`relative ${fitContent ? 'w-fit max-w-full' : 'w-full'} flex flex-col bg-transparent ${className}`}
      style={{
        minHeight: `${step * 6}px`,
        paddingTop: `${step * 2}px`,
      }}
    >
      {/* خط حاشیه استروک‌دار پیوسته با فضای داخلی کاملاً توخالی */}
      <svg
        viewBox={`-1.5 -1.5 ${w + 3} ${h + 3}`}
        className="absolute -inset-[1.5px] w-[calc(100%+3px)] h-[calc(100%+3px)] pointer-events-none overflow-visible"
        aria-hidden="true"
      >
        <path
          d={svgPath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinejoin="miter"
        />
      </svg>

      {/* محتوای متنی دقیقاً در وسط عمودی بدنه اصلی کتیبه (زیر برآمدگی بالا-راست) */}
      <div className={`relative z-10 flex-1 flex flex-col justify-center min-w-0 max-w-full ${contentClassName}`}>
        {children}
      </div>
    </div>
  );
};

export default StatusKatibehBox;
