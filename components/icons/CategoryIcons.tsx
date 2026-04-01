import React from 'react';
import Svg, { Path, Circle, Rect, G, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { Brand } from '../../constants/theme';

interface IconProps {
  size?: number;
  color?: string;
}

export function HangoutIcon({ size = 24, color = Brand.hangout }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8 2v4M16 2v4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M12 11c1.5 0 3 .8 3 2.5S13.5 16 12 16s-3-.8-3-2.5S10.5 11 12 11z"
        fill={color}
        opacity={0.3}
      />
      <Path
        d="M17 4H7a3 3 0 00-3 3v10a3 3 0 003 3h10a3 3 0 003-3V7a3 3 0 00-3-3z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8 11.5c0-1 .5-2 2-2.5M16 11.5c0-1-.5-2-2-2.5"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Path
        d="M9.5 15.5c.8.8 2.2 1.2 2.5 1.2s1.7-.4 2.5-1.2"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function RideIcon({ size = 24, color = Brand.ride }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 17h14l1-5-2-4H6L4 12l1 5z"
        fill={color}
        opacity={0.15}
      />
      <Path
        d="M3 17h18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M5 17l1-5 2-4h8l2 4 1 5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={7.5} cy={17} r={1.5} fill={color} />
      <Circle cx={16.5} cy={17} r={1.5} fill={color} />
      <Path
        d="M8 12h8"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function TicketsIcon({ size = 24, color = Brand.tickets }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8a2 2 0 012-2h12a2 2 0 012 2v1a2 2 0 00-2 2 2 2 0 002 2v1a2 2 0 01-2 2H6a2 2 0 01-2-2v-1a2 2 0 002-2 2 2 0 00-2-2V8z"
        fill={color}
        opacity={0.15}
      />
      <Path
        d="M4 8a2 2 0 012-2h12a2 2 0 012 2v1a2 2 0 00-2 2 2 2 0 002 2v1a2 2 0 01-2 2H6a2 2 0 01-2-2v-1a2 2 0 002-2 2 2 0 00-2-2V8z"
        stroke={color}
        strokeWidth={2}
      />
      <Path
        d="M10 6v12"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
    </Svg>
  );
}

export function EventIcon({ size = 24, color = Brand.event }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3l1.5 4.5H18l-3.5 3 1.5 4.5L12 12l-4 3 1.5-4.5L6 7.5h4.5L12 3z"
        fill={color}
        opacity={0.2}
      />
      <Path
        d="M12 3l1.5 4.5H18l-3.5 3 1.5 4.5L12 12l-4 3 1.5-4.5L6 7.5h4.5L12 3z"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <Circle cx={5} cy={18} r={1.5} fill={color} opacity={0.5} />
      <Circle cx={19} cy={18} r={1.5} fill={color} opacity={0.5} />
      <Circle cx={12} cy={20} r={1} fill={color} opacity={0.5} />
    </Svg>
  );
}

export function ServiceIcon({ size = 24, color = Brand.service }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={3}
        y={7}
        width={18}
        height={12}
        rx={2}
        fill={color}
        opacity={0.15}
      />
      <Rect
        x={3}
        y={7}
        width={18}
        height={12}
        rx={2}
        stroke={color}
        strokeWidth={2}
      />
      <Path
        d="M8 7V5.5A1.5 1.5 0 019.5 4h5A1.5 1.5 0 0116 5.5V7"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M12 11v4M10 13h4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ActivityIcon({ size = 24, color = Brand.activity }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={4}
        y={4}
        width={16}
        height={16}
        rx={3}
        fill={color}
        opacity={0.15}
      />
      <Rect
        x={4}
        y={4}
        width={16}
        height={16}
        rx={3}
        stroke={color}
        strokeWidth={2}
      />
      <Circle cx={9} cy={10} r={1.5} fill={color} />
      <Circle cx={15} cy={10} r={1.5} fill={color} />
      <Path
        d="M10 16l2-2 2 2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const ICON_MAP: Record<string, React.FC<IconProps>> = {
  hangout: HangoutIcon,
  ride: RideIcon,
  tickets: TicketsIcon,
  event: EventIcon,
  service: ServiceIcon,
  activity: ActivityIcon,
};

export function CategoryIcon({ category, size, color }: IconProps & { category: string }) {
  const IconComponent = ICON_MAP[category];
  if (!IconComponent) return null;
  return <IconComponent size={size} color={color} />;
}
