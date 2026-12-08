import React from 'react';

// مشخصات ورودی هندسه کتیبه پله‌ای پنج‌گانه (بیت)
interface BeytShapeProps {
  length: number;
  step?: number;
  direction?: 'horizontal' | 'vertical';
  color?: string;
  borderColor?: string;
  borderWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * هندسه کتیبه پنج‌پله‌ای هم‌مرکز (l1, l2, l3, l2, l1) منطبق با نقوش زیلوی ایرانی
 * در حالت افقی: عرض اصلی برابر length و ارتفاع کل برابر step * 5 است.
 */
const BeytShapeComponent: React.FC<BeytShapeProps> = ({
  length,
  step = 6,
  direction = 'horizontal',
  color = '#222b82',
  borderColor,
  borderWidth = 0,
  className = '',
  style,
}) => {
  if (length <= 0) return null;

  const s = step;

  // حالت افقی برای کتیبه‌های سرصفحه، نوار پایین و چیپ‌های دسته‌بندی
  if (direction === 'horizontal') {
    const w = length;
    const h = s * 5;
    const path = `M ${s * 2} 0 H ${w - s * 2} V ${s} H ${w - s} V ${s * 2} H ${w} V ${s * 3} H ${w - s} V ${s * 4} H ${w - s * 2} V ${h} H ${s * 2} V ${s * 4} H ${s} V ${s * 3} H 0 V ${s * 2} H ${s} V ${s} H ${s * 2} Z`;

    return (
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className={`select-none pointer-events-none ${className}`}
        style={style}
      >
        <path
          d={path}
          fill={color}
          stroke={borderColor || 'none'}
          strokeWidth={borderColor ? borderWidth : 0}
          strokeLinejoin="miter"
        />
      </svg>
    );
  }

  // حالت عمودی برای ستون زمان‌بندی کارت‌های برنامه روزانه
  const w = s * 5;
  const h = length;
  const path = `M 0 ${s * 2} V ${h - s * 2} H ${s} V ${h - s} H ${s * 2} V ${h} H ${s * 3} V ${h - s} H ${s * 4} V ${h - s * 2} H ${w} V ${s * 2} H ${s * 4} V ${s} H ${s * 3} V 0 H ${s * 2} V ${s} H ${s} V ${s * 2} Z`;

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className={`select-none pointer-events-none ${className}`}
      style={style}
    >
      <path
        d={path}
        fill={color}
        stroke={borderColor || 'none'}
        strokeWidth={borderColor ? borderWidth : 0}
        strokeLinejoin="miter"
      />
    </svg>
  );
};

// بهینه‌سازی هندسه SVG کتیبه با React.memo
export const BeytShape = React.memo(BeytShapeComponent);
export default BeytShape;
