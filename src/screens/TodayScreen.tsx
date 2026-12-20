import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton, StatusBadge, SurfaceCard } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import { selectNextBestStep } from '../domain/nextActionSelector';
import type { EnergyLevel } from '../domain/types';
import type { RootStackParamList } from '../navigation/types';
import { formatDisplayDate, formatMinutes, getTodayIsoDate } from '../services/localeUtils';
import { COLORS, RADII, SPACING } from '../theme/tokens';

export function TodayScreen({
  navigation,
}: {
  navigation: NativeStackNavigationProp<RootStackParamList>;
}) {
  const { config, t, goals, steps, energy, setEnergy } = useApp();
  const isRTL = config.isRTL;
  const todayIso = getTodayIsoDate();

  const todaySteps = useMemo(
    () =>
      steps.filter(
        (s) =>
          (s.status === 'scheduled' || s.status === 'reminder_sent') &&
          (s.scheduledDate === todayIso || s.scheduledDate === null)
      ),
    [steps, todayIso]
  );

  const awaitingSteps = useMemo(
    () => steps.filter((s) => s.status === 'awaiting_checkin' || s.status === 'not_completed'),
    [steps]
  );

  const heroStep = useMemo(() => selectNextBestStep(todaySteps, energy), [todaySteps, energy]);
  const otherSteps = useMemo(
    () => todaySteps.filter((s) => s.id !== heroStep?.id).slice(0, energy === 'low' ? 0 : 3),
    [todaySteps, heroStep, energy]
  );

  const goalTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of goals) map.set(g.id, g.title);
    return map;
  }, [goals]);

  const align = { textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left' };
  const rowDir = { flexDirection: (isRTL ? 'row-reverse' : 'row') as 'row' | 'row-reverse' };

  const handleQuickAdd = () => {
    const activeGoal = goals.find((g) => g.status === 'active');
    if (!activeGoal) {
      navigation.navigate('GoalForm', {});
    } else {
      navigation.navigate('StepForm', { goalId: activeGoal.id });
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header & Energy Selector */}
      <View style={[styles.headerRow, rowDir]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.dateText, align]}>{formatDisplayDate(todayIso, config.variant)}</Text>
          <Text style={[styles.greeting, align]}>{t.today.greeting}</Text>
        </View>
        <View style={styles.energyPillWrap}>
          {(['low', 'normal', 'high'] as EnergyLevel[]).map((lvl) => {
            const active = energy === lvl;
            return (
              <Pressable
                key={lvl}
                onPress={() => void setEnergy(lvl)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.energyPill, active && styles.energyPillActive]}
              >
                <Text style={[styles.energyPillText, active && styles.energyPillTextActive]}>
                  {t.energy[lvl]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Low Energy Gentle Banner */}
      {energy === 'low' && heroStep ? (
        <SurfaceCard style={styles.lowEnergyCard}>
          <Text style={[styles.lowEnergyTitle, align]}>{t.energy.lowBannerTitle}</Text>
          <Text style={[styles.lowEnergyBody, align]}>{t.energy.lowBannerBody}</Text>
        </SurfaceCard>
      ) : null}

      {/* Highlighted Next Best Action Hero Card */}
      {heroStep ? (
        <SurfaceCard hero style={styles.heroSpacing}>
          <View style={[styles.betweenRow, rowDir]}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>{t.today.heroBadge}</Text>
            </View>
            <Text style={styles.metaText}>
              {formatMinutes(heroStep.estimatedMinutes, config.variant)}
            </Text>
          </View>

          <View style={{ marginVertical: SPACING.md }}>
            <Text style={[styles.heroTitle, align]}>{heroStep.title}</Text>
            <Text style={[styles.heroGoal, align]}>
              {goalTitleMap.get(heroStep.goalId) ?? ''}
            </Text>
          </View>

          <AppButton
            label={t.today.startBtn}
            onPress={() => navigation.navigate('FocusTimer', { stepId: heroStep.id })}
          />
          <View style={[styles.heroActionRow, rowDir]}>
            <AppButton
              label={t.today.logBtn}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => navigation.navigate('OutcomeFlow', { stepId: heroStep.id })}
            />
            <AppButton
              label={t.today.redesignBtn}
              variant="ghost"
              style={{ flex: 1 }}
              onPress={() =>
                navigation.navigate('OutcomeFlow', { stepId: heroStep.id, initialNotDone: true })
              }
            />
          </View>
        </SurfaceCard>
      ) : (
        <SurfaceCard style={styles.emptyCard}>
          <Text style={[styles.emptyTitle, align]}>{t.today.emptyTitle}</Text>
          <Text style={[styles.emptyBody, align]}>{t.today.emptyBody}</Text>
          <AppButton
            label={t.today.addFirstStep}
            onPress={handleQuickAdd}
            style={{ marginTop: SPACING.md }}
          />
        </SurfaceCard>
      )}

      {/* Remaining Steps Today */}
      {otherSteps.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <Text style={[styles.sectionLabel, align]}>{t.today.otherStepsTitle}</Text>
          {otherSteps.map((step) => (
            <SurfaceCard key={step.id} style={styles.stepRowCard}>
              <View style={[styles.betweenRow, rowDir]}>
                <Pressable
                  style={{ flex: 1 }}
                  onPress={() =>
                    navigation.navigate('StepForm', { goalId: step.goalId, stepId: step.id })
                  }
                >
                  <Text style={[styles.stepTitle, align]}>{step.title}</Text>
                  <Text style={[styles.stepMeta, align]}>
                    {formatMinutes(step.estimatedMinutes, config.variant)} ·{' '}
                    {goalTitleMap.get(step.goalId) ?? ''}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => navigation.navigate('OutcomeFlow', { stepId: step.id })}
                  style={styles.quickLogBtn}
                >
                  <Text style={styles.quickLogText}>{t.today.logBtn}</Text>
                </Pressable>
              </View>
            </SurfaceCard>
          ))}
        </View>
      ) : null}

      {/* Calm Neutral Awaiting Check-In Card (STRICTLY ZERO RED) */}
      {awaitingSteps.length > 0 ? (
        <SurfaceCard style={styles.awaitingCard}>
          <View style={[styles.betweenRow, rowDir]}>
            <View style={{ flex: 1 }}>
              <StatusBadge status="awaiting_checkin" label={t.status.awaiting_checkin} />
              <Text style={[styles.awaitingText, align]}>
                {awaitingSteps.length === 1 ? t.today.awaitingOne : t.today.awaitingMany}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                navigation.navigate('OutcomeFlow', { stepId: awaitingSteps[0].id })
              }
              style={styles.awaitingBtn}
            >
              <Text style={styles.awaitingBtnText}>{t.today.reviewBtn}</Text>
            </Pressable>
          </View>
        </SurfaceCard>
      ) : null}

      {heroStep ? (
        <AppButton label={t.today.addQuick} variant="ghost" onPress={handleQuickAdd} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  content: { padding: SPACING.lg, gap: SPACING.lg, paddingBottom: 40 },
  headerRow: { alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  dateText: { fontSize: 13, color: COLORS.textMuted, fontWeight: '500' },
  greeting: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, marginTop: 2 },
  energyPillWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgSubtle,
    borderRadius: RADII.full,
    padding: 3,
    gap: 2,
  },
  energyPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.full },
  energyPillActive: { backgroundColor: COLORS.bgSurface },
  energyPillText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  energyPillTextActive: { color: COLORS.primary },
  lowEnergyCard: {
    backgroundColor: COLORS.statusRedesignBg,
    borderColor: COLORS.statusRedesignBorder,
  },
  lowEnergyTitle: { fontSize: 13, fontWeight: '700', color: COLORS.statusRedesignText },
  lowEnergyBody: { fontSize: 13, color: COLORS.textPrimary, marginTop: 4, lineHeight: 20 },
  heroSpacing: { gap: SPACING.sm },
  betweenRow: { alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  heroBadge: {
    backgroundColor: COLORS.bgSurface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.full,
  },
  heroBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  metaText: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },
  heroTitle: { fontSize: 19, fontWeight: '700', color: COLORS.textPrimary, lineHeight: 28 },
  heroGoal: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  heroActionRow: { gap: SPACING.sm, marginTop: SPACING.xs },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  stepRowCard: { padding: SPACING.md },
  stepTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  stepMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  quickLogBtn: {
    backgroundColor: COLORS.bgSubtle,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  quickLogText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  awaitingCard: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryBorder,
  },
  awaitingText: { fontSize: 13, color: COLORS.statusAwaitingText, marginTop: 8, fontWeight: '500' },
  awaitingBtn: {
    backgroundColor: COLORS.bgSurface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  awaitingBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.statusAwaitingText },
  emptyCard: { padding: SPACING.xl },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  emptyBody: { fontSize: 14, color: COLORS.textSecondary, marginTop: 6, lineHeight: 22 },
});
