import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgGradient, Stop, Circle, Line } from 'react-native-svg';
import { Brand, Font, BorderRadius, Spacing } from '../../constants/theme';

// ============================================
// KARMA SCORE CHART
// Custom SVG area chart — no Skia dependency
// Animated with smooth entrance
// ============================================

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - Spacing.screen * 2 - 32;
const CHART_HEIGHT = 120;
const PADDING = { top: 10, bottom: 20, left: 0, right: 0 };

interface KarmaChartProps {
  data?: { week: number; score: number }[];
  currentScore?: number;
}

const DEFAULT_DATA = [
  { week: 1, score: 3.2 },
  { week: 2, score: 3.5 },
  { week: 3, score: 3.8 },
  { week: 4, score: 4.0 },
  { week: 5, score: 3.9 },
  { week: 6, score: 4.2 },
  { week: 7, score: 4.4 },
  { week: 8, score: 4.6 },
];

function buildPath(data: { week: number; score: number }[], w: number, h: number, close: boolean) {
  const minY = 0;
  const maxY = 5;
  const xStep = w / (data.length - 1);

  const points = data.map((d, i) => ({
    x: i * xStep,
    y: h - ((d.score - minY) / (maxY - minY)) * h,
  }));

  // Smooth cubic bezier
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx1 = prev.x + xStep * 0.4;
    const cpx2 = curr.x - xStep * 0.4;
    path += ` C ${cpx1} ${prev.y}, ${cpx2} ${curr.y}, ${curr.x} ${curr.y}`;
  }

  if (close) {
    path += ` L ${points[points.length - 1].x} ${h} L ${points[0].x} ${h} Z`;
  }

  return { path, lastPoint: points[points.length - 1] };
}

export function KarmaChart({ data = DEFAULT_DATA, currentScore = 4.6 }: KarmaChartProps) {
  const trend = data[data.length - 1].score - data[0].score;
  const trendUp = trend >= 0;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const w = CHART_WIDTH;
  const h = CHART_HEIGHT - PADDING.top - PADDING.bottom;
  const { path: linePath, lastPoint } = buildPath(data, w, h, false);
  const { path: areaPath } = buildPath(data, w, h, true);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Trust Score</Text>
        <View style={styles.trendBadge}>
          <Text style={[styles.trendText, { color: trendUp ? '#4ADE80' : '#F87171' }]}>
            {trendUp ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}
          </Text>
          <Text style={styles.trendLabel}>8 weeks</Text>
        </View>
      </View>

      <Animated.View style={[styles.chartWrap, { opacity: fadeAnim }]}>
        {/* Grid lines */}
        <Svg width={w} height={CHART_HEIGHT}>
          <Defs>
            <SvgGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={Brand.primaryLight} stopOpacity="0.3" />
              <Stop offset="1" stopColor={Brand.primaryLight} stopOpacity="0.02" />
            </SvgGradient>
            <SvgGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={Brand.primary} stopOpacity="0.6" />
              <Stop offset="1" stopColor={Brand.primaryLight} stopOpacity="1" />
            </SvgGradient>
          </Defs>

          {/* Horizontal grid lines */}
          {[1, 2, 3, 4].map(i => {
            const y = PADDING.top + h - (i / 5) * h;
            return (
              <Line
                key={i}
                x1={0} y1={y} x2={w} y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4,4"
              />
            );
          })}

          {/* Area fill */}
          <Path
            d={areaPath}
            fill="url(#areaGrad)"
            translateY={PADDING.top}
          />

          {/* Line stroke */}
          <Path
            d={linePath}
            fill="none"
            stroke="url(#lineGrad)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            translateY={PADDING.top}
          />

          {/* Current point dot */}
          <Circle
            cx={lastPoint.x}
            cy={lastPoint.y + PADDING.top}
            r={5}
            fill={Brand.primaryLight}
            stroke="#1A0C14"
            strokeWidth={2.5}
          />

          {/* Glow around dot */}
          <Circle
            cx={lastPoint.x}
            cy={lastPoint.y + PADDING.top}
            r={10}
            fill={Brand.primaryLight}
            opacity={0.15}
          />
        </Svg>

        {/* Week labels */}
        <View style={styles.weekLabels}>
          {data.filter((_, i) => i % 2 === 0 || i === data.length - 1).map(d => (
            <Text key={d.week} style={styles.weekText}>W{d.week}</Text>
          ))}
        </View>
      </Animated.View>

      {/* Score breakdown */}
      <View style={styles.breakdownRow}>
        <View style={styles.breakdownItem}>
          <Text style={styles.breakdownValue}>98%</Text>
          <Text style={styles.breakdownLabel}>Show-up rate</Text>
        </View>
        <View style={styles.breakdownDivider} />
        <View style={styles.breakdownItem}>
          <Text style={styles.breakdownValue}>4.8</Text>
          <Text style={styles.breakdownLabel}>Avg rating</Text>
        </View>
        <View style={styles.breakdownDivider} />
        <View style={styles.breakdownItem}>
          <Text style={styles.breakdownValue}>12</Text>
          <Text style={styles.breakdownLabel}>Meetups</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.screen,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
  },
  title: {
    fontSize: 16,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trendText: {
    fontSize: 14,
    fontFamily: Font.bold,
  },
  trendLabel: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.4)',
  },
  chartWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  weekLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
    paddingBottom: 8,
  },
  weekText: {
    fontSize: 9,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.3)',
  },
  breakdownRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 8,
  },
  breakdownItem: {
    flex: 1,
    alignItems: 'center',
  },
  breakdownValue: {
    fontSize: 16,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  breakdownLabel: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 2,
  },
  breakdownDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignSelf: 'center',
  },
});
