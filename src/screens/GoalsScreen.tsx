import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton, SurfaceCard } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../navigation/types';
import { formatDisplayDate, formatNumber } from '../services/localeUtils';
import { COLORS, RADII, SPACING } from '../theme/tokens';

export function GoalsScreen({
  navigation,
}: {
  navigation: NativeStackNavigationProp<RootStackParamList>;
}) {
  const { config, t, goals, steps } = useApp();
  const [showPaused, setShowPaused] = useState(false);
  const isRTL = config.isRTL;
  const align = { textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left' };
  const rowDir = { flexDirection: (isRTL ? 'row-reverse' : 'row') as 'row' | 'row-reverse' };

  const activeGoals = useMemo(() => goals.filter((g) => g.status === 'active'), [goals]);
  const pausedGoals = useMemo(() => goals.filter((g) => g.status !== 'active'), [goals]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.betweenRow, rowDir]}>
        <Text style={styles.title}>{t.goals.title}</Text>
        <Pressable
          onPress={() => navigation.navigate('GoalForm', {})}
          style={styles.addBtn}
        >
          <Text style={styles.addBtnText}>{t.goals.newGoalBtn}</Text>
        </Pressable>
      </View>

      {activeGoals.length > 3 ? (
        <SurfaceCard style={styles.hintCard}>
          <Text style={[styles.hintText, align]}>{t.goals.activeCountHint}</Text>
        </SurfaceCard>
      ) : null}

      {activeGoals.length === 0 ? (
        <SurfaceCard style={{ padding: SPACING.xl }}>
          <Text style={[styles.emptyTitle, align]}>{t.goals.emptyTitle}</Text>
          <Text style={[styles.emptyBody, align]}>{t.goals.emptyBody}</Text>
          <AppButton
            label={t.goals.newGoalBtn}
            onPress={() => navigation.navigate('GoalForm', {})}
            style={{ marginTop: SPACING.md }}
          />
        </SurfaceCard>
      ) : (
        activeGoals.map((goal) => {
          const goalSteps = steps.filter((s) => s.goalId === goal.id);
          const doneCount = goalSteps.filter(
            (s) => s.status === 'completed' || s.status === 'partially_completed'
          ).length;
          const ratio = goalSteps.length > 0 ? Math.min(1, doneCount / goalSteps.length) : 0;
          const nextStep = goalSteps.find(
            (s) => s.status === 'scheduled' || s.status === 'reminder_sent' || s.status === 'awaiting_checkin'
          );

          return (
            <SurfaceCard key={goal.id} style={{ gap: SPACING.md }}>
              <Pressable
                onPress={() => navigation.navigate('GoalForm', { goalId: goal.id })}
                style={[styles.betweenRow, rowDir]}
              >
                <Text style={[styles.goalTitle, align, { flex: 1 }]}>{goal.title}</Text>
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>{t.goals.statusActive}</Text>
                </View>
              </Pressable>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.max(8, ratio * 100)}%` }]} />
              </View>

              <View style={[styles.nextStepBox, rowDir]}>
                <Pressable
                  style={{ flex: 1 }}
                  onPress={() => {
                    if (nextStep) {
                      navigation.navigate('StepForm', { goalId: goal.id, stepId: nextStep.id });
                    } else {
                      navigation.navigate('StepForm', { goalId: goal.id });
                    }
                  }}
                >
                  <Text style={[styles.nextStepLabel, align]}>{t.goals.nextStepLabel}</Text>
                  <Text style={[styles.nextStepTitle, align]}>
                    {nextStep ? nextStep.title : t.goals.noNextStep}
                  </Text>
                  {nextStep ? (
                    <Text style={[styles.nextStepDate, align]}>
                      {formatDisplayDate(nextStep.scheduledDate, config.variant)}
                    </Text>
                  ) : null}
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('StepForm', { goalId: goal.id })}
                  style={styles.addStepChip}
                >
                  <Text style={styles.addStepText}>{t.goals.addStepBtn}</Text>
                </Pressable>
              </View>
            </SurfaceCard>
          );
        })
      )}

      {pausedGoals.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <Pressable
            onPress={() => setShowPaused((v) => !v)}
            style={[styles.pausedToggle, rowDir]}
          >
            <Text style={styles.pausedToggleText}>
              {t.goals.pausedSection} ({formatNumber(pausedGoals.length, config.variant)})
            </Text>
            <Text style={styles.pausedToggleText}>{showPaused ? '⌃' : '⌄'}</Text>
          </Pressable>

          {showPaused
            ? pausedGoals.map((g) => (
                <SurfaceCard key={g.id} style={{ padding: SPACING.md }}>
                  <Pressable
                    onPress={() => navigation.navigate('GoalForm', { goalId: g.id })}
                    style={[styles.betweenRow, rowDir]}
                  >
                    <Text style={[styles.goalTitle, align]}>{g.title}</Text>
                    <Text style={styles.pausedStatus}>{t.goals.statusPaused}</Text>
                  </Pressable>
                </SurfaceCard>
              ))
            : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 40 },
  betweenRow: { alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary },
  addBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  addBtnText: { color: COLORS.textOnPrimary, fontSize: 13, fontWeight: '600' },
  hintCard: {
    backgroundColor: COLORS.statusRedesignBg,
    borderColor: COLORS.statusRedesignBorder,
  },
  hintText: { fontSize: 13, color: COLORS.statusRedesignText, lineHeight: 20 },
  goalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  activeBadge: {
    backgroundColor: COLORS.statusCompletedBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  activeBadgeText: { fontSize: 12, fontWeight: '600', color: COLORS.statusCompletedText },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.bgSubtle,
    borderRadius: RADII.full,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: RADII.full },
  nextStepBox: {
    backgroundColor: COLORS.bgCanvas,
    borderRadius: RADII.md,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  nextStepLabel: { fontSize: 12, color: COLORS.textMuted },
  nextStepTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginTop: 2 },
  nextStepDate: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  addStepChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.md,
  },
  addStepText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  pausedToggle: {
    backgroundColor: COLORS.bgSubtle,
    padding: SPACING.md,
    borderRadius: RADII.md,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pausedToggleText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  pausedStatus: { fontSize: 12, color: COLORS.textMuted },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  emptyBody: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6, lineHeight: 22 },
});
