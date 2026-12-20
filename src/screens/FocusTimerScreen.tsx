import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../navigation/types';
import { formatNumber } from '../services/localeUtils';
import { COLORS, RADII, SPACING } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'FocusTimer'>;

export function FocusTimerScreen({ route, navigation }: Props) {
  const { config, t, steps } = useApp();
  const step = steps.find((s) => s.id === route.params.stepId);
  const initialSeconds = (step?.estimatedMinutes ?? 5) * 60;
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [running, secondsLeft]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const formattedTimer = formatNumber(`${mins}:${secs}`, config.variant);

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t.focus.badge}</Text>
        </View>
        <Text style={styles.title}>{step?.title ?? ''}</Text>

        <View style={styles.circle}>
          <Text style={styles.timer}>{formattedTimer}</Text>
          <Text style={styles.hint}>{t.focus.calmHint}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <AppButton
          label={t.focus.finishBtn}
          onPress={() => {
            if (step) {
              navigation.replace('OutcomeFlow', { stepId: step.id });
            } else {
              navigation.goBack();
            }
          }}
        />
        <AppButton
          label={running ? t.focus.pauseBtn : t.today.startBtn}
          variant="ghost"
          onPress={() => setRunning((r) => !r)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
    padding: SPACING.xl,
    justifyContent: 'space-between',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
  },
  badge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  badgeText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    paddingHorizontal: SPACING.md,
  },
  circle: {
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: COLORS.bgHeroTint,
    borderWidth: 6,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  timer: { fontSize: 34, fontWeight: '700', color: COLORS.textPrimary },
  hint: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  actions: { gap: SPACING.sm, paddingBottom: SPACING.md },
});
