import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton, SurfaceCard } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import { detectObstaclePattern } from '../domain/nextActionSelector';
import { formatNumber } from '../services/localeUtils';
import { COLORS, RADII, SPACING } from '../theme/tokens';

export function ProgressScreen() {
  const {
    config,
    t,
    goals,
    steps,
    recentLogs,
    recentRedesignCount,
    setDefaultStepMinutes,
    showToast,
  } = useApp();
  const [insightDismissed, setInsightDismissed] = useState(false);

  const isRTL = config.isRTL;
  const align = { textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left' };
  const rowDir = { flexDirection: (isRTL ? 'row-reverse' : 'row') as 'row' | 'row-reverse' };

  const stats = useMemo(() => {
    let completed = 0;
    let partial = 0;
    const activeDays = new Set<string>();

    for (const log of recentLogs) {
      if (log.outcome === 'completed') {
        completed += 1;
        activeDays.add(log.loggedAt.slice(0, 10));
      } else if (log.outcome === 'partially_completed') {
        partial += 1;
        activeDays.add(log.loggedAt.slice(0, 10));
      }
    }

    return {
      completed,
      partial,
      activeDayCount: activeDays.size,
    };
  }, [recentLogs]);

  const patternInsight = useMemo(
    () => (insightDismissed ? null : detectObstaclePattern(recentLogs, config.variant)),
    [recentLogs, config.variant, insightDismissed]
  );

  const activeGoals = useMemo(() => goals.filter((g) => g.status === 'active'), [goals]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.betweenRow, rowDir]}>
        <Text style={styles.title}>{t.progress.title}</Text>
        <View style={styles.periodBadge}>
          <Text style={styles.periodText}>{t.progress.periodBadge}</Text>
        </View>
      </View>

      {/* Non-judgmental Movement Summary (Zero Fragile Streaks) */}
      <SurfaceCard hero style={{ gap: SPACING.md }}>
        <Text style={[styles.summaryTitle, align]}>
          {t.progress.movementPrefix} {formatNumber(stats.activeDayCount, config.variant)}{' '}
          {t.progress.movementSuffix}
        </Text>

        <View style={[styles.statsGrid, rowDir]}>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: COLORS.statusCompletedText }]}>
              {formatNumber(stats.completed, config.variant)}
            </Text>
            <Text style={styles.statLabel}>{t.progress.completed}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: COLORS.statusPartialText }]}>
              {formatNumber(stats.partial, config.variant)}
            </Text>
            <Text style={styles.statLabel}>{t.progress.partial}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNum, { color: COLORS.statusRedesignText }]}>
              {formatNumber(recentRedesignCount, config.variant)}
            </Text>
            <Text style={styles.statLabel}>{t.progress.redesigned}</Text>
          </View>
        </View>
      </SurfaceCard>

      {/* Pattern Insight Card (Requires Explicit User Confirmation) */}
      {patternInsight ? (
        <SurfaceCard style={styles.insightCard}>
          <Text style={[styles.insightTitle, align]}>{t.progress.insightTitle}</Text>
          <Text style={[styles.insightBody, align]}>{patternInsight.message}</Text>
          <View style={[styles.betweenRow, rowDir, { marginTop: SPACING.sm }]}>
            <AppButton
              label={patternInsight.actionLabel}
              style={{ flex: 1, minHeight: 44 }}
              onPress={async () => {
                if (patternInsight.suggestedDefaultMinutes) {
                  await setDefaultStepMinutes(patternInsight.suggestedDefaultMinutes);
                }
                setInsightDismissed(true);
                showToast(t.progress.insightApplied);
              }}
            />
            <AppButton
              label={t.progress.insightDismiss}
              variant="ghost"
              style={{ minHeight: 44 }}
              onPress={() => setInsightDismissed(true)}
            />
          </View>
        </SurfaceCard>
      ) : null}

      {/* Active Goals Trend */}
      {activeGoals.length > 0 ? (
        <SurfaceCard style={{ gap: SPACING.md }}>
          <Text style={[styles.sectionLabel, align]}>{t.progress.goalsTrendTitle}</Text>
          {activeGoals.map((goal) => {
            const gSteps = steps.filter((s) => s.goalId === goal.id);
            const done = gSteps.filter(
              (s) => s.status === 'completed' || s.status === 'partially_completed'
            ).length;
            const pct = gSteps.length > 0 ? Math.round((done / gSteps.length) * 100) : 0;
            return (
              <View key={goal.id} style={{ gap: 6 }}>
                <View style={[styles.betweenRow, rowDir]}>
                  <Text style={styles.goalName}>{goal.title}</Text>
                  <Text style={styles.goalMeta}>
                    {formatNumber(done, config.variant)} / {formatNumber(gSteps.length, config.variant)}
                  </Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.max(6, pct)}%` }]} />
                </View>
              </View>
            );
          })}
        </SurfaceCard>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: 40 },
  betweenRow: { alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary },
  periodBadge: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADII.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  periodText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  summaryTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  statsGrid: { gap: SPACING.sm },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  statNum: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },
  insightCard: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryBorder,
    gap: SPACING.xs,
  },
  insightTitle: { fontSize: 13, fontWeight: '700', color: COLORS.statusAwaitingText },
  insightBody: { fontSize: 14, color: COLORS.textPrimary, lineHeight: 22 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  goalName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  goalMeta: { fontSize: 12, color: COLORS.textSecondary },
  track: { height: 8, backgroundColor: COLORS.bgSubtle, borderRadius: RADII.full, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: RADII.full },
});
