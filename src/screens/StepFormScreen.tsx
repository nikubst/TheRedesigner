import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppButton, ChoiceCard, SurfaceCard } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import { evaluateStepFeasibility, extractMinutesFromText } from '../domain/feasibilityEngine';
import type { ConfidenceLevel } from '../domain/types';
import type { RootStackParamList } from '../navigation/types';
import { addDaysIso, formatMinutes, getTodayIsoDate } from '../services/localeUtils';
import { COLORS, RADII, SPACING } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'StepForm'>;

export function StepFormScreen({ route, navigation }: Props) {
  const { config, t, steps, defaultStepMinutes, createStep, applyConfirmedStepChange } = useApp();
  const existing = route.params.stepId
    ? steps.find((s) => s.id === route.params.stepId)
    : undefined;

  const todayIso = getTodayIsoDate();
  const tomorrowIso = addDaysIso(todayIso, 1);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [minutes, setMinutes] = useState<number>(existing?.estimatedMinutes ?? defaultStepMinutes);
  const [confidence, setConfidence] = useState<ConfidenceLevel>(existing?.confidenceLevel ?? 'high');
  const [scheduleChoice, setScheduleChoice] = useState<'today' | 'tomorrow' | 'flexible'>(() => {
    if (!existing) return 'today';
    if (existing.scheduledDate === todayIso) return 'today';
    if (existing.scheduledDate === tomorrowIso) return 'tomorrow';
    return 'flexible';
  });
  const [enableReminder, setEnableReminder] = useState<boolean>(Boolean(existing?.reminderAt));
  const [pickedFeasibilityId, setPickedFeasibilityId] = useState<string | null>(null);

  const isRTL = config.isRTL;
  const align = { textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left' };
  const rowDir = { flexDirection: (isRTL ? 'row-reverse' : 'row') as 'row' | 'row-reverse' };

  const feasibility = useMemo(
    () =>
      title.trim().length > 0
        ? evaluateStepFeasibility({ title, estimatedMinutes: minutes, confidence }, config.variant)
        : null,
    [title, minutes, confidence, config.variant]
  );

  const handleTitleChange = (text: string) => {
    setTitle(text);
    const detected = extractMinutesFromText(text);
    if (detected) setMinutes(detected);
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    const scheduledDate =
      scheduleChoice === 'today' ? todayIso : scheduleChoice === 'tomorrow' ? tomorrowIso : null;
    const reminderAt = enableReminder ? new Date(Date.now() + 3600_000).toISOString() : null;

    if (existing) {
      await applyConfirmedStepChange(
        existing.id,
        {
          title,
          estimatedMinutes: minutes,
          scheduledDate,
          timeSlot: scheduleChoice === 'flexible' ? 'flexible' : 'morning',
          reminderAt,
          status: 'scheduled',
        },
        { changeType: 'edited', proposalAction: 'manual' }
      );
    } else {
      await createStep({
        goalId: route.params.goalId,
        title,
        estimatedMinutes: minutes,
        scheduledDate,
        timeSlot: scheduleChoice === 'flexible' ? 'flexible' : 'morning',
        reminderAt,
        confidenceLevel: confidence,
      });
    }
    navigation.goBack();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.question, align]}>{t.stepForm.qTitle}</Text>

      <TextInput
        value={title}
        onChangeText={handleTitleChange}
        placeholder={t.stepForm.placeholder}
        placeholderTextColor={COLORS.textMuted}
        style={[styles.input, align]}
      />

      {/* Quick Duration Chips */}
      <Text style={[styles.label, align]}>{t.stepForm.durationLabel}</Text>
      <View style={[styles.chipRow, rowDir]}>
        {[5, 10, 15, 30].map((m) => {
          const active = minutes === m;
          return (
            <Pressable
              key={m}
              onPress={() => setMinutes(m)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {formatMinutes(m, config.variant)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Confidence Check */}
      <Text style={[styles.label, align]}>{t.stepForm.confidenceLabel}</Text>
      <View style={{ gap: SPACING.sm }}>
        {(
          [
            ['high', t.stepForm.confidenceHigh],
            ['medium', t.stepForm.confidenceMedium],
            ['low', t.stepForm.confidenceLow],
          ] as Array<[ConfidenceLevel, string]>
        ).map(([lvl, label]) => (
          <ChoiceCard
            key={lvl}
            label={label}
            selected={confidence === lvl}
            onPress={() => setConfidence(lvl)}
            isRTL={isRTL}
          />
        ))}
      </View>

      {/* Conditional Rule-based Feasibility Check (Max 3 Proposals) */}
      {feasibility?.needsAttention ? (
        <SurfaceCard style={styles.feasibilityBox}>
          <Text style={[styles.feasTitle, align]}>{t.stepForm.feasibilityTitle}</Text>
          <Text style={[styles.feasMsg, align]}>{feasibility.message}</Text>
          <View style={{ gap: SPACING.sm, marginTop: SPACING.sm }}>
            {feasibility.proposals.map((p) => (
              <ChoiceCard
                key={p.id}
                label={p.label}
                subtitle={p.description}
                selected={pickedFeasibilityId === p.id}
                onPress={() => {
                  setPickedFeasibilityId(p.id);
                  if (p.patch.title) setTitle(p.patch.title);
                  if (p.patch.estimatedMinutes) setMinutes(p.patch.estimatedMinutes);
                  setConfidence('high');
                }}
                isRTL={isRTL}
              />
            ))}
          </View>
        </SurfaceCard>
      ) : null}

      {/* Scheduling */}
      <Text style={[styles.label, align]}>{t.stepForm.scheduleLabel}</Text>
      <View style={[styles.chipRow, rowDir]}>
        {(
          [
            ['today', t.stepForm.scheduleToday],
            ['tomorrow', t.stepForm.scheduleTomorrow],
            ['flexible', t.stepForm.scheduleFlexible],
          ] as Array<['today' | 'tomorrow' | 'flexible', string]>
        ).map(([key, label]) => {
          const active = scheduleChoice === key;
          return (
            <Pressable
              key={key}
              onPress={() => setScheduleChoice(key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Optional Gentle Reminder */}
      <ChoiceCard
        label={t.stepForm.reminderToggle}
        selected={enableReminder}
        onPress={() => setEnableReminder((v) => !v)}
        isRTL={isRTL}
      />

      <AppButton
        label={existing ? t.common.save : t.stepForm.saveStep}
        disabled={!title.trim()}
        onPress={() => void handleSave()}
        style={{ marginTop: SPACING.sm }}
      />

      {/* Entry Point to Step History (P3 Usability Fix) */}
      {existing ? (
        <AppButton
          label={t.stepForm.historyLink}
          variant="ghost"
          onPress={() => navigation.navigate('StepHistory', { stepId: existing.id })}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 40 },
  question: { fontSize: 19, fontWeight: '700', color: COLORS.textPrimary, lineHeight: 28 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginTop: SPACING.xs },
  input: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    minHeight: 50,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  chipRow: { flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADII.full,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.primary },
  feasibilityBox: {
    backgroundColor: COLORS.statusRedesignBg,
    borderColor: COLORS.statusRedesignBorder,
  },
  feasTitle: { fontSize: 13, fontWeight: '700', color: COLORS.statusRedesignText },
  feasMsg: { fontSize: 13, color: COLORS.textPrimary, marginTop: 4, lineHeight: 20 },
});
