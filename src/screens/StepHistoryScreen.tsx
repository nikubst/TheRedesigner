import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SurfaceCard } from '../components/UIPrimitives';
import { useApp } from '../context/AppContext';
import { getObstacleByCode } from '../domain/obstacles';
import type { StepHistoryEntry } from '../domain/types';
import type { RootStackParamList } from '../navigation/types';
import { formatMinutes, formatNumber } from '../services/localeUtils';
import { COLORS, RADII, SPACING } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'StepHistory'>;

export function StepHistoryScreen({ route }: Props) {
  const { config, t, getStepHistory } = useApp();
  const [entries, setEntries] = useState<StepHistoryEntry[]>([]);
  const isRTL = config.isRTL;
  const align = { textAlign: (isRTL ? 'right' : 'left') as 'right' | 'left' };

  useEffect(() => {
    void getStepHistory(route.params.stepId).then(setEntries);
  }, [route.params.stepId, getStepHistory]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {entries.length === 0 ? (
        <SurfaceCard>
          <Text style={[styles.emptyText, align]}>{t.history.empty}</Text>
        </SurfaceCard>
      ) : (
        entries.map((entry) => (
          <SurfaceCard key={entry.id} style={{ gap: SPACING.xs }}>
            <Text style={[styles.typeLabel, align]}>{t.history.types[entry.changeType]}</Text>
            <Text style={[styles.dateLabel, align]}>
              {formatNumber(entry.createdAt.slice(0, 10), config.variant)}
            </Text>
            {entry.obstacleCode ? (
              <View style={styles.obsChip}>
                <Text style={styles.obsText}>
                  {getObstacleByCode(entry.obstacleCode).label[config.variant]}
                </Text>
              </View>
            ) : null}
            {entry.previousSnapshot ? (
              <Text style={[styles.prevText, align]}>
                {t.outcome.previousLabel} {entry.previousSnapshot.title} (
                {formatMinutes(entry.previousSnapshot.estimatedMinutes, config.variant)})
              </Text>
            ) : null}
            <Text style={[styles.newText, align]}>
              {t.outcome.newLabel} {entry.newSnapshot.title} (
              {formatMinutes(entry.newSnapshot.estimatedMinutes, config.variant)})
            </Text>
          </SurfaceCard>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgCanvas },
  content: { padding: SPACING.lg, gap: SPACING.md, paddingBottom: 40 },
  emptyText: { fontSize: 14, color: COLORS.textSecondary },
  typeLabel: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  dateLabel: { fontSize: 12, color: COLORS.textMuted },
  obsChip: {
    backgroundColor: COLORS.statusRedesignBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    alignSelf: 'flex-start',
  },
  obsText: { fontSize: 12, fontWeight: '600', color: COLORS.statusRedesignText },
  prevText: { fontSize: 13, color: COLORS.textMuted },
  newText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
});
