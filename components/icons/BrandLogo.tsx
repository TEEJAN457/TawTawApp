import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgGrad, Stop, Circle } from 'react-native-svg';
import { Brand, Font } from '../../constants/theme';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

function LogoMark({ dimension }: { dimension: number }) {
  return (
    <Svg width={dimension} height={dimension} viewBox="0 0 40 40" fill="none">
      <Defs>
        <SvgGrad id="logoGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={Brand.primary} />
          <Stop offset="1" stopColor={Brand.primaryDark} />
        </SvgGrad>
        <SvgGrad id="accentGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={Brand.accent} />
          <Stop offset="1" stopColor="#B8922E" />
        </SvgGrad>
      </Defs>
      {/* Main circle background */}
      <Circle cx={20} cy={20} r={18} fill="url(#logoGrad)" />
      {/* Location pin shape - represents sharing nearby */}
      <Path
        d="M20 10c-4.4 0-8 3.4-8 7.6 0 5.7 8 13.4 8 13.4s8-7.7 8-13.4c0-4.2-3.6-7.6-8-7.6z"
        fill="white"
        opacity={0.95}
      />
      {/* Inner circle - represents connection */}
      <Circle cx={20} cy={17.5} r={3.5} fill="url(#logoGrad)" />
      {/* Signal waves - represents broadcasting/sharing */}
      <Path
        d="M14 24c1.5 1.8 3.5 3 6 3s4.5-1.2 6-3"
        stroke="white"
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity={0.6}
      />
    </Svg>
  );
}

const SIZES = {
  sm: { mark: 28, text: 18 },
  md: { mark: 34, text: 22 },
  lg: { mark: 48, text: 32 },
};

export default function BrandLogo({ size = 'md', showText = true }: LogoProps) {
  const { mark, text } = SIZES[size];
  return (
    <View style={styles.container}>
      <LogoMark dimension={mark} />
      {showText && (
        <Text style={[styles.text, { fontSize: text }]}>TawTaw</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text: {
    fontFamily: Font.extrabold,
    color: Brand.primary,
    letterSpacing: -0.5,
  },
});
