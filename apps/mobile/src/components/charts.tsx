import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import type { ThemeColors } from '../theme/tokens';

type ChartSkill = { label: string; value: number };

const clamp = (value: number) => Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

export function ProgressRing({
  value,
  colors,
  size = 132,
  strokeWidth = 13,
}: {
  value: number;
  colors: ThemeColors;
  size?: number;
  strokeWidth?: number;
}) {
  const normalized = clamp(value);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: normalized }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.surfaceElevated} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference - (normalized / 100) * circumference}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringCenter} pointerEvents="none">
        <Text style={[styles.ringValue, { color: colors.text }]}>{Math.round(normalized)}%</Text>
        <Text style={[styles.ringLabel, { color: colors.textMuted }]}>overall</Text>
      </View>
    </View>
  );
}

export function SkillRadar({ skills, colors }: { skills: ChartSkill[]; colors: ThemeColors }) {
  const items = skills.length > 2 ? skills.slice(0, 6) : [
    { label: 'Vocabulary', value: 0 },
    { label: 'Grammar', value: 0 },
    { label: 'Speaking', value: 0 },
  ];
  const width = 300;
  const height = 238;
  const cx = 150;
  const cy = 108;
  const radius = 76;
  const angleFor = (index: number) => (-Math.PI / 2) + (index * 2 * Math.PI) / items.length;
  const point = (index: number, scale: number) => {
    const angle = angleFor(index);
    return `${cx + Math.cos(angle) * radius * scale},${cy + Math.sin(angle) * radius * scale}`;
  };
  const grid = [0.35, 0.68, 1];
  const dataPoints = items.map((item, index) => point(index, clamp(item.value) / 100));
  return (
    <View style={styles.radarWrap} accessibilityLabel="Skill balance radar chart">
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {grid.map((scale) => (
          <Polygon key={scale} points={items.map((_, index) => point(index, scale)).join(' ')} fill="none" stroke={colors.border} strokeWidth="1" />
        ))}
        {items.map((item, index) => {
          const angle = angleFor(index);
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius;
          return <Line key={`${item.label}-axis`} x1={cx} y1={cy} x2={x} y2={y} stroke={colors.border} strokeWidth="1" />;
        })}
        <Polygon points={dataPoints.join(' ')} fill={colors.primary} fillOpacity="0.22" stroke={colors.primary} strokeWidth="2.5" />
        {items.map((item, index) => {
          const [x, y] = dataPoints[index].split(',');
          const angle = angleFor(index);
          const labelX = cx + Math.cos(angle) * (radius + 22);
          const labelY = cy + Math.sin(angle) * (radius + 22);
          return (
            <React.Fragment key={item.label}>
              <Circle cx={x} cy={y} r="4" fill={colors.primary} stroke={colors.surface} strokeWidth="2" />
              <SvgText x={labelX} y={labelY} fill={colors.textSecondary} fontSize="10" fontWeight="600" textAnchor="middle">
                {item.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

export function SkillBars({ skills, colors }: { skills: ChartSkill[]; colors: ThemeColors }) {
  const palette = [colors.primary, colors.accent, colors.success, '#8B5CF6', colors.warning, '#EC4899'];
  return (
    <View style={styles.barList} accessibilityLabel="Skill mastery bar chart">
      {skills.length === 0 ? <Text style={{ color: colors.textMuted }}>Complete a lesson to populate your skill chart.</Text> : skills.slice(0, 6).map((skill, index) => {
        const value = clamp(skill.value);
        const barColor = palette[index % palette.length];
        return (
          <View key={skill.label} style={styles.barItem}>
            <View style={styles.barHeader}>
              <Text style={[styles.barLabel, { color: colors.textSecondary }]}>{skill.label}</Text>
              <Text style={[styles.barValue, { color: colors.text }]}>{Math.round(value)}%</Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: colors.surfaceElevated }]}>
              <View style={[styles.barFill, { backgroundColor: barColor, width: `${value}%` }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ringCenter: { position: 'absolute', alignItems: 'center' },
  ringValue: { fontSize: 25, fontWeight: '800' },
  ringLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  radarWrap: { alignItems: 'center', justifyContent: 'center', marginTop: -4 },
  barList: { gap: 13 },
  barItem: { gap: 6 },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barLabel: { fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  barValue: { fontSize: 13, fontWeight: '800' },
  barTrack: { height: 10, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
});
