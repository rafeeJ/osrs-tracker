import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { useOSRSHistory } from '@/hooks/use-osrs-history';
import { useThemeColor } from '@/hooks/use-theme-color';

interface SkillProgressChartProps {
  skillName: string;
  username?: string;
  showXP?: boolean;
}

const { width: screenWidth } = Dimensions.get('window');
const CHART_WIDTH = screenWidth - 40;
const CHART_HEIGHT = 150;

export function SkillProgressChart({ skillName, username, showXP = false }: SkillProgressChartProps) {
  const { getSkillProgressData, hasHistory } = useOSRSHistory({ username });

  // Theme colors
  const chartBackgroundColor = useThemeColor({}, 'chartBackground');
  const chartLineColor = useThemeColor({}, 'chartLine');
  const textSecondaryColor = useThemeColor({}, 'textSecondary');
  const skillProgressColor = useThemeColor({}, 'skillProgress');
  const errorColor = useThemeColor({}, 'error');

  if (!hasHistory || !username) {
    return (
      <ThemedView style={[styles.container, { backgroundColor: chartBackgroundColor }]}>
        <ThemedText style={styles.title}>{skillName}</ThemedText>
        <ThemedText style={[styles.noDataText, { color: textSecondaryColor }]}>No progress data available</ThemedText>
      </ThemedView>
    );
  }

  const progressData = getSkillProgressData(skillName);

  if (progressData.data.length === 0) {
    return (
      <ThemedView style={[styles.container, { backgroundColor: chartBackgroundColor }]}>
        <ThemedText style={styles.title}>{skillName}</ThemedText>
        <ThemedText style={[styles.noDataText, { color: textSecondaryColor }]}>No data for this skill</ThemedText>
      </ThemedView>
    );
  }

  // Get the data points to display
  const dataPoints = progressData.data;
  const currentValue = showXP ? dataPoints[dataPoints.length - 1]?.xp || 0 : dataPoints[dataPoints.length - 1]?.level || 1;
  const startValue = showXP ? dataPoints[0]?.xp || 0 : dataPoints[0]?.level || 1;
  const gain = currentValue - startValue;

  // Calculate chart coordinates with better scaling
  const maxValue = Math.max(...dataPoints.map(p => showXP ? p.xp : p.level));
  const minValue = Math.min(...dataPoints.map(p => showXP ? p.xp : p.level));
  const actualRange = maxValue - minValue;

  // For better visualization, especially with XP values, add padding and ensure minimum range
  let chartMinValue = minValue;
  let chartMaxValue = maxValue;

  if (showXP && actualRange > 0) {
    // For XP, add 10% padding on both sides to make changes more visible
    const padding = actualRange * 0.1;
    chartMinValue = Math.max(0, minValue - padding);
    chartMaxValue = maxValue + padding;
  } else if (!showXP && actualRange === 0) {
    // For levels, if no change, show a small range around the level
    chartMinValue = Math.max(1, minValue - 0.5);
    chartMaxValue = maxValue + 0.5;
  } else if (!showXP && actualRange > 0) {
    // For levels with changes, add small padding
    chartMinValue = Math.max(1, minValue - 0.2);
    chartMaxValue = maxValue + 0.2;
  }

  // Ensure we have a minimum range for visibility
  const chartRange = Math.max(chartMaxValue - chartMinValue, showXP ? 100 : 1);
  if (chartMaxValue - chartMinValue < (showXP ? 100 : 1)) {
    const center = (chartMaxValue + chartMinValue) / 2;
    const halfRange = (showXP ? 100 : 1) / 2;
    chartMinValue = Math.max(showXP ? 0 : 1, center - halfRange);
    chartMaxValue = center + halfRange;
  }

  const chartPoints = dataPoints.map((point, index) => {
    const x = (index / Math.max(dataPoints.length - 1, 1)) * CHART_WIDTH;
    const value = showXP ? point.xp : point.level;
    const y = CHART_HEIGHT - ((value - chartMinValue) / (chartMaxValue - chartMinValue)) * CHART_HEIGHT;
    return { x, y, value, date: point.date };
  });

  return (
    <ThemedView style={[styles.container, { backgroundColor: chartBackgroundColor }]}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>{skillName}</ThemedText>
        <View style={styles.stats}>
          <ThemedText style={styles.currentValue}>
            {showXP ? formatNumber(currentValue) : currentValue}
          </ThemedText>
          {gain !== 0 && (
            <ThemedText style={[
              styles.gain,
              { color: gain > 0 ? skillProgressColor : errorColor }
            ]}>
              {gain > 0 ? '+' : ''}{showXP ? formatNumber(gain) : gain}
            </ThemedText>
          )}
        </View>
      </View>

      <View style={styles.chartContainer}>
        {/* Simple line chart using positioned dots */}
        <View style={[styles.chartArea, {
          width: CHART_WIDTH,
          height: CHART_HEIGHT,
          backgroundColor: chartBackgroundColor
        }]}>
          {chartPoints.map((point, index) => (
            <View
              key={index}
              style={[
                styles.dataPoint,
                {
                  left: point.x - 2,
                  top: point.y - 2,
                  backgroundColor: chartLineColor,
                }
              ]}
            />
          ))}

          {/* Connect points with lines */}
          {chartPoints.map((point, index) => {
            if (index === 0) return null;
            const prevPoint = chartPoints[index - 1];
            const length = Math.sqrt(
              Math.pow(point.x - prevPoint.x, 2) + Math.pow(point.y - prevPoint.y, 2)
            );
            const angle = Math.atan2(point.y - prevPoint.y, point.x - prevPoint.x) * 180 / Math.PI;

            return (
              <View
                key={`line-${index}`}
                style={[
                  styles.line,
                  {
                    left: prevPoint.x,
                    top: prevPoint.y,
                    width: length,
                    backgroundColor: chartLineColor,
                    transform: [{ rotate: `${angle}deg` }],
                  }
                ]}
              />
            );
          })}
        </View>

        {/* Y-axis labels */}
        <View style={styles.yAxisLabels}>
          <ThemedText style={[styles.axisLabel, { color: textSecondaryColor }]}>
            {showXP ? formatNumber(chartMaxValue) : Math.round(chartMaxValue)}
          </ThemedText>
          <ThemedText style={[styles.axisLabel, { color: textSecondaryColor }]}>
            {showXP ? formatNumber(chartMinValue) : Math.round(chartMinValue)}
          </ThemedText>
        </View>
      </View>

      {/* Date range */}
      <View style={styles.dateRange}>
        <ThemedText style={[styles.dateLabel, { color: textSecondaryColor }]}>
          {dataPoints[0]?.date}
        </ThemedText>
        <ThemedText style={[styles.dateLabel, { color: textSecondaryColor }]}>
          {dataPoints[dataPoints.length - 1]?.date}
        </ThemedText>
      </View>
    </ThemedView>
  );
}

function formatNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
  },
  stats: {
    alignItems: 'flex-end',
  },
  currentValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  gain: {
    fontSize: 12,
    marginTop: 2,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chartArea: {
    position: 'relative',
    borderRadius: 8,
    flex: 1,
  },
  dataPoint: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  line: {
    position: 'absolute',
    height: 1,
    transformOrigin: '0 50%',
  },
  yAxisLabels: {
    marginLeft: 8,
    justifyContent: 'space-between',
    height: CHART_HEIGHT,
  },
  axisLabel: {
    fontSize: 10,
    opacity: 0.7,
  },
  dateRange: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dateLabel: {
    fontSize: 10,
    opacity: 0.7,
  },
  noDataText: {
    textAlign: 'center',
    opacity: 0.7,
    fontSize: 14,
    marginTop: 20,
  },
});
