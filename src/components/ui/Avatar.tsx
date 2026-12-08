'use client';

interface AvatarProps {
  initials: string;
  color: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  faded?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-[28px] h-[28px] text-[11px]',
  sm: 'w-[34px] h-[34px] text-[12px]',
  md: 'w-[38px] h-[38px] text-[13px]',
  lg: 'w-[44px] h-[44px] text-[14px]',
  xl: 'w-[88px] h-[88px] text-[28px]',
};

export function Avatar({
  initials,
  color,
  name,
  size = 'md',
  faded = false,
  className = '',
}: AvatarProps) {
  return (
    <span
      title={name}
      aria-label={name ? `${name} avatar` : undefined}
      className={`rounded-full text-[#FFF8EE] grid place-items-center font-medium shrink-0 select-none ${
        SIZE_MAP[size]
      } ${faded ? 'opacity-50' : ''} ${className}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </span>
  );
}

interface AvatarStackProps {
  people: Array<{ name: string; initials: string; avatarColor: string }>;
  borderColor?: string;
  maxVisible?: number;
}

export function AvatarStack({
  people,
  borderColor = '#FFFBF4',
  maxVisible = 4,
}: AvatarStackProps) {
  const visible = people.slice(0, maxVisible);
  const overflow = people.length - visible.length;

  return (
    <div className="flex items-center">
      {visible.map((p, idx) => (
        <span
          key={`${p.name}-${idx}`}
          title={p.name}
          className="w-[38px] h-[38px] rounded-full text-[#FFF8EE] grid place-items-center text-[13px] font-medium border-2"
          style={{
            backgroundColor: p.avatarColor,
            borderColor,
            marginLeft: idx === 0 ? 0 : -10,
          }}
        >
          {p.initials}
        </span>
      ))}
      {overflow > 0 && (
        <span
          className="w-[38px] h-[38px] rounded-full bg-[#EBDDCA] text-[#3B1A12] grid place-items-center text-[13px] font-medium border-2"
          style={{ borderColor, marginLeft: -10 }}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
