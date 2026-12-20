import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppButton, ChoiceCard } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import type { GoalHorizon } from '../domain/types';
import type { RootStackParamList } from '../navigation/types';
import { COLORS, RADII, SPACING } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'GoalForm'>;

export function GoalFormScreen({ route, navigation }: Props) {
  const { config, t, goals, createGoal, updateGoal } = useApp();
  const existing = route.params?.goalId
    ? goals.find((g) => g.id === route.params.goalId)
    : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [whyNote, setWhyNote] = useState(existing?.whyNote ?? '');
  const [horizon, setHorizon] = useState<GoalHorizon>(existing?.horizon ?? 'ongoing');

  const isRTL = config.isRTL;
  const align = { textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left' };

  const handleSave = async (designStepAfter: boolean) => {
    if (!title.trim()) return;
    if (existing) {
      await updateGoal(existing.id, { title, whyNote, horizon });
      navigation.goBack();
    } else {
      const created = await createGoal({ title, whyNote, horizon });
      if (designStepAfter) {
        navigation.replace('StepForm', { goalId: created.id });
      } else {
        navigation.goBack();
      }
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.question, align]}>{t.goalForm.qTitle}</Text>

      {/* Max 3 Guided Suggestions */}
      {!existing ? (
        <View style={{ gap: SPACING.sm }}>
          {t.goalForm.suggestions.slice(0, 3).map((sug) => (
            <ChoiceCard
              key={sug}
              label={sug}
              selected={title === sug}
              onPress={() => setTitle(sug)}
              isRTL={isRTL}
            />
          ))}
        </View>
      ) : null}

      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder={t.goalForm.placeholder}
        placeholderTextColor={COLORS.textMuted}
        style={[styles.input, align]}
      />

      <Text style={[styles.label, align]}>{t.goalForm.whyLabel}</Text>
      <TextInput
        value={whyNote}
        onChangeText={setWhyNote}
        placeholder={t.goalForm.whyPlaceholder}
        placeholderTextColor={COLORS.textMuted}
        style={[styles.input, align]}
      />

      <Text style={[styles.label, align]}>{t.goalForm.horizonLabel}</Text>
      <View style={{ gap: SPACING.sm }}>
        {(['this_week', 'this_month', 'ongoing'] as GoalHorizon[]).map((h) => (
          <ChoiceCard
            key={h}
            label={t.goalForm.horizons[h]}
            selected={horizon === h}
            onPress={() => setHorizon(h)}
            isRTL={isRTL}
          />
        ))}
      </View>

      <View style={{ gap: SPACING.sm, marginTop: SPACING.md }}>
        <AppButton
          label={existing ? t.common.save : t.goalForm.saveAndDesignStep}
          disabled={!title.trim()}
          onPress={() => void handleSave(!existing)}
        />
        {!existing ? (
          <AppButton
            label={t.common.save}
            variant="ghost"
            disabled={!title.trim()}
            onPress={() => void handleSave(false)}
          />
        ) : (
          <AppButton
            label={existing.status === 'active' ? t.goalForm.pauseGoal : t.goalForm.resumeGoal}
            variant="ghost"
            onPress={async () => {
              await updateGoal(existing.id, {
                status: existing.status === 'active' ? 'paused' : 'active',
              });
              navigation.goBack();
            }}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 40 },
  question: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, lineHeight: 28 },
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
});
