import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppButton, ChoiceCard, SurfaceCard } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import { getObstacleByCode, getQuickPickObstacles, OBSTACLES } from '../domain/obstacles';
import { generateRedesignProposals } from '../domain/redesignEngine';
import type { ObstacleCode, RedesignProposal } from '../domain/types';
import type { RootStackParamList } from '../navigation/types';
import { addDaysIso, formatDisplayDate, formatMinutes, getTodayIsoDate } from '../services/localeUtils';
import { COLORS, RADII, SPACING } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'OutcomeFlow'>;
type Stage = 'outcome' | 'obstacle' | 'redesign';

export function OutcomeFlowScreen({ route, navigation }: Props) {
  const { config, t, steps, logOutcome, applyConfirmedStepChange, showToast } = useApp();
  const step = steps.find((s) => s.id === route.params.stepId);

  const [stage, setStage] = useState<Stage>(route.params.initialNotDone ? 'obstacle' : 'outcome');
  const [showAllObstacles, setShowAllObstacles] = useState(false);
  const [selectedObstacle, setSelectedObstacle] = useState<ObstacleCode | null>(null);
  const [selectedProposalIdx, setSelectedProposalIdx] = useState(0);
  const [isEditingProposal, setIsEditingProposal] = useState(false);
  const [customTitle, setCustomTitle] = useState('');

  const isRTL = config.isRTL;
  const align = { textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left' };
  const rowDir = { flexDirection: (isRTL ? 'row-reverse' : 'row') as 'row' | 'row-reverse' };

  const quickObstacles = useMemo(() => getQuickPickObstacles(), []);
  const proposals: RedesignProposal[] = useMemo(() => {
    if (!step || !selectedObstacle) return [];
    return generateRedesignProposals(step, selectedObstacle, config.variant);
  }, [step, selectedObstacle, config.variant]);

  if (!step) {
    return null;
  }

  const activeProposal = proposals[selectedProposalIdx] ?? null;

  const handleLogCompleted = async () => {
    await logOutcome({ stepId: step.id, outcome: 'completed' });
    showToast(t.outcome.completedPraise);
    navigation.goBack();
  };

  const handleLogPartial = async () => {
    await logOutcome({ stepId: step.id, outcome: 'partially_completed' });
    showToast(t.outcome.partialPraise);
    navigation.goBack();
  };

  const handleLogNotCompleted = async () => {
    await logOutcome({ stepId: step.id, outcome: 'not_completed' });
    setStage('obstacle');
  };

  const handleSkipToTomorrow = async () => {
    const tomorrow = addDaysIso(getTodayIsoDate(), 1);
    await applyConfirmedStepChange(
      step.id,
      { scheduledDate: tomorrow, status: 'scheduled' },
      { changeType: 'rescheduled', proposalAction: 'manual' }
    );
    showToast(t.outcome.redesignPraise);
    navigation.goBack();
  };

  const handleSelectObstacle = (code: ObstacleCode) => {
    setSelectedObstacle(code);
    setSelectedProposalIdx(0);
    setIsEditingProposal(false);
    setStage('redesign');
  };

  const handleAcceptProposal = async () => {
    if (!activeProposal || !selectedObstacle) return;
    const obsDef = getObstacleByCode(selectedObstacle);
    const patch = isEditingProposal && customTitle.trim()
      ? { ...activeProposal.patch, title: customTitle.trim() }
      : activeProposal.patch;

    await logOutcome({
      stepId: step.id,
      outcome: 'not_completed',
      obstacleCategory: obsDef.category,
      obstacleCode: selectedObstacle,
    });
    await applyConfirmedStepChange(step.id, patch, {
      changeType: 'redesigned',
      obstacleCode: selectedObstacle,
      proposalAction: isEditingProposal ? 'edited' : 'accepted',
    });
    showToast(t.outcome.redesignPraise);
    navigation.goBack();
  };

  const handleRejectProposal = () => {
    showToast(t.outcome.rejectedNote);
    navigation.goBack();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Stage 1: Exact 3 Outcome Options */}
      {stage === 'outcome' ? (
        <>
          <Text style={[styles.question, align]}>{t.outcome.question}</Text>
          <Text style={[styles.stepSubtitle, align]}>
            {step.title} · {formatMinutes(step.estimatedMinutes, config.variant)}
          </Text>

          <View style={{ gap: SPACING.md, marginTop: SPACING.sm }}>
            <Pressable
              onPress={() => void handleLogCompleted()}
              style={[styles.outcomeBtn, { backgroundColor: COLORS.statusCompletedBg }]}
            >
              <Text style={[styles.outcomeBtnText, { color: COLORS.statusCompletedText }, align]}>
                {t.outcome.completed}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleLogPartial()}
              style={[styles.outcomeBtn, { backgroundColor: COLORS.statusPartialBg }]}
            >
              <Text style={[styles.outcomeBtnText, { color: COLORS.statusPartialText }, align]}>
                {t.outcome.partial}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleLogNotCompleted()}
              style={[
                styles.outcomeBtn,
                {
                  backgroundColor: COLORS.statusRedesignBg,
                  borderWidth: 1,
                  borderColor: COLORS.statusRedesignBorder,
                },
              ]}
            >
              <Text style={[styles.outcomeBtnText, { color: COLORS.statusRedesignText }, align]}>
                {t.outcome.notCompleted}
              </Text>
            </Pressable>
          </View>
        </>
      ) : null}

      {/* Stage 2: Optional Obstacle Selection */}
      {stage === 'obstacle' ? (
        <>
          <SurfaceCard style={styles.supportBox}>
            <Text style={[styles.supportText, align]}>{t.outcome.notCompletedSupport}</Text>
          </SurfaceCard>

          <Text style={[styles.question, align]}>{t.outcome.obstacleQuestion}</Text>
          <Text style={[styles.sectionLabel, align]}>{t.outcome.quickObstaclesLabel}</Text>

          <View style={{ gap: SPACING.sm }}>
            {(showAllObstacles ? OBSTACLES : quickObstacles).map((obs) => (
              <ChoiceCard
                key={obs.code}
                label={obs.label[config.variant]}
                onPress={() => handleSelectObstacle(obs.code)}
                isRTL={isRTL}
              />
            ))}
          </View>

          {!showAllObstacles ? (
            <AppButton
              label={t.outcome.moreObstaclesBtn}
              variant="secondary"
              onPress={() => setShowAllObstacles(true)}
            />
          ) : null}

          <View style={{ gap: SPACING.sm, marginTop: SPACING.sm }}>
            <AppButton
              label={t.outcome.skipToTomorrow}
              variant="ghost"
              onPress={() => void handleSkipToTomorrow()}
            />
            <AppButton
              label={t.outcome.skipToKeep}
              variant="ghost"
              onPress={() => navigation.goBack()}
            />
          </View>
        </>
      ) : null}

      {/* Stage 3: Rule-based Redesign Proposals (Max 3) + Explicit Accept / Edit / Reject */}
      {stage === 'redesign' && selectedObstacle ? (
        <>
          <View style={[styles.betweenRow, rowDir]}>
            <View style={styles.obsBadge}>
              <Text style={styles.obsBadgeText}>
                {getObstacleByCode(selectedObstacle).label[config.variant]}
              </Text>
            </View>
            <Pressable onPress={() => setStage('obstacle')}>
              <Text style={styles.backLink}>{t.common.back}</Text>
            </Pressable>
          </View>

          <Text style={[styles.supportText, align]}>
            {getObstacleByCode(selectedObstacle).supportiveMessage[config.variant]}
          </Text>

          <Text style={[styles.question, align]}>{t.outcome.redesignQuestion}</Text>

          <View style={{ gap: SPACING.sm }}>
            {proposals.map((p, idx) => (
              <ChoiceCard
                key={p.id}
                label={p.label}
                subtitle={p.description}
                selected={selectedProposalIdx === idx}
                onPress={() => {
                  setSelectedProposalIdx(idx);
                  setIsEditingProposal(false);
                }}
                isRTL={isRTL}
              />
            ))}
          </View>

          {/* Calm Before/After Preview Card (NO strikethrough!) */}
          {activeProposal ? (
            <SurfaceCard style={{ gap: SPACING.xs }}>
              <Text style={[styles.previewHeader, align]}>{t.outcome.previewTitle}</Text>
              <Text style={[styles.prevLine, align]}>
                {t.outcome.previousLabel} {step.title} ·{' '}
                {formatDisplayDate(step.scheduledDate, config.variant)}
              </Text>
              <Text style={[styles.newLine, align]}>
                {t.outcome.newLabel}{' '}
                {isEditingProposal && customTitle.trim()
                  ? customTitle.trim()
                  : activeProposal.previewSummary}
              </Text>
            </SurfaceCard>
          ) : null}

          {isEditingProposal ? (
            <TextInput
              value={customTitle}
              onChangeText={setCustomTitle}
              placeholder={t.outcome.customEditPlaceholder}
              placeholderTextColor={COLORS.textMuted}
              style={[styles.input, align]}
            />
          ) : null}

          <View style={{ gap: SPACING.sm, marginTop: SPACING.sm }}>
            <AppButton
              label={t.outcome.acceptBtn}
              onPress={() => void handleAcceptProposal()}
            />
            <View style={[styles.betweenRow, rowDir]}>
              <AppButton
                label={t.common.edit}
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => {
                  setCustomTitle(activeProposal?.patch.title ?? step.title);
                  setIsEditingProposal(true);
                }}
              />
              <AppButton
                label={t.common.reject}
                variant="ghost"
                style={{ flex: 1 }}
                onPress={handleRejectProposal}
              />
            </View>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 40 },
  question: { fontSize: 19, fontWeight: '700', color: COLORS.textPrimary, lineHeight: 28 },
  stepSubtitle: { fontSize: 13, color: COLORS.textSecondary },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  outcomeBtn: {
    minHeight: 58,
    borderRadius: RADII.lg,
    paddingHorizontal: SPACING.lg,
    justifyContent: 'center',
  },
  outcomeBtnText: { fontSize: 16, fontWeight: '700' },
  supportBox: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryBorder,
  },
  supportText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  betweenRow: { alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  obsBadge: {
    backgroundColor: COLORS.statusRedesignBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  obsBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.statusRedesignText },
  backLink: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  previewHeader: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  prevLine: { fontSize: 13, color: COLORS.textMuted },
  newLine: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  input: {
    backgroundColor: COLORS.bgSurface,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
});
