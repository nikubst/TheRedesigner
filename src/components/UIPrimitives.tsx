import React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { StepStatus } from '../domain/types';
import { COLORS, RADII, SPACING } from '../theme/tokens';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  style?: ViewStyle;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.buttonBase,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'ghost' && styles.buttonGhost,
        pressed && !disabled && { opacity: 0.88 },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          variant === 'primary' && { color: COLORS.textOnPrimary },
          variant === 'secondary' && { color: COLORS.primary },
          variant === 'ghost' && { color: COLORS.textSecondary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function SurfaceCard({
  children,
  hero = false,
  style,
}: {
  children: React.ReactNode;
  hero?: boolean;
  style?: ViewStyle;
}) {
  return (
    <View style={[hero ? styles.heroCard : styles.surfaceCard, style]}>
      {children}
    </View>
  );
}

export function StatusBadge({ status, label }: { status: StepStatus; label: string }) {
  const palette = (() => {
    switch (status) {
      case 'completed':
        return { bg: COLORS.statusCompletedBg, fg: COLORS.statusCompletedText };
      case 'partially_completed':
        return { bg: COLORS.statusPartialBg, fg: COLORS.statusPartialText };
      case 'not_completed':
        return { bg: COLORS.statusRedesignBg, fg: COLORS.statusRedesignText };
      case 'awaiting_checkin':
        return { bg: COLORS.statusAwaitingBg, fg: COLORS.statusAwaitingText };
      default:
        return { bg: COLORS.statusPausedBg, fg: COLORS.statusPausedText };
    }
  })();

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

export function ChoiceCard({
  label,
  subtitle,
  selected,
  onPress,
  isRTL,
}: {
  label: string;
  subtitle?: string;
  selected?: boolean;
  onPress: () => void;
  isRTL: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      style={[
        styles.choiceCard,
        selected && styles.choiceCardSelected,
      ]}
    >
      <Text
        style={[
          styles.choiceTitle,
          { textAlign: isRTL ? 'right' : 'left' },
        ]}
      >
        {label}
      </Text>
      {subtitle ? (
        <Text
          style={[
            styles.choiceSub,
            { textAlign: isRTL ? 'right' : 'left' },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonBase: {
    minHeight: 50,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPrimary: {
    backgroundColor: COLORS.primary,
  },
  buttonSecondary: {
    backgroundColor: COLORS.primarySoft,
    minHeight: 48,
  },
  buttonGhost: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    minHeight: 48,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  surfaceCard: {
    backgroundColor: COLORS.bgSurface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    padding: SPACING.lg,
  },
  heroCard: {
    backgroundColor: COLORS.bgHeroTint,
    borderRadius: RADII.xl,
    borderWidth: 1.5,
    borderColor: COLORS.borderHero,
    padding: SPACING.xl,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  choiceCard: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADII.md,
    padding: SPACING.lg,
    minHeight: 52,
    justifyContent: 'center',
  },
  choiceCardSelected: {
    backgroundColor: COLORS.bgHeroTint,
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  choiceTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  choiceSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
