import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { getAppVariantConfig, type AppVariantConfig } from '../config/appVariant';
import { getDatabase } from '../data/database';
import { AppRepository } from '../data/repositories';
import type {
  ActivityLog,
  ActivityOutcome,
  ConfidenceLevel,
  EnergyLevel,
  Goal,
  GoalHorizon,
  GoalStatus,
  ObstacleCategory,
  ObstacleCode,
  ProposalAction,
  Step,
  StepChangeType,
  StepHistoryEntry,
  StepPatch,
  TimeSlot,
} from '../domain/types';
import { getMessagesForVariant, type AppMessages } from '../i18n';
import { getTodayIsoDate } from '../services/localeUtils';
import {
  cancelStepReminder,
  computeNeutralCheckInStatus,
  findStepsNeedingNeutralCheckIn,
  scheduleGentleStepReminder,
} from '../services/notificationService';

interface AppContextValue {
  config: AppVariantConfig;
  t: AppMessages;
  ready: boolean;
  goals: Goal[];
  steps: Step[];
  recentLogs: ActivityLog[];
  recentRedesignCount: number;
  energy: EnergyLevel;
  defaultStepMinutes: number;
  toastMessage: string | null;
  dismissToast: () => void;
  showToast: (msg: string) => void;
  setEnergy: (level: EnergyLevel) => Promise<void>;
  setDefaultStepMinutes: (minutes: number) => Promise<void>;
  createGoal: (input: { title: string; whyNote?: string | null; horizon?: GoalHorizon }) => Promise<Goal>;
  updateGoal: (id: string, patch: Partial<Pick<Goal, 'title' | 'whyNote' | 'horizon' | 'status'>>) => Promise<void>;
  createStep: (input: {
    goalId: string;
    title: string;
    estimatedMinutes?: number;
    scheduledDate?: string | null;
    timeSlot?: TimeSlot;
    habitAnchor?: string | null;
    reminderAt?: string | null;
    confidenceLevel?: ConfidenceLevel | null;
  }) => Promise<Step>;
  applyConfirmedStepChange: (
    stepId: string,
    patch: StepPatch & { reminderAt?: string | null },
    meta: { changeType: StepChangeType; obstacleCode?: ObstacleCode | null; proposalAction: ProposalAction }
  ) => Promise<void>;
  logOutcome: (input: {
    stepId: string;
    outcome: ActivityOutcome;
    obstacleCategory?: ObstacleCategory | null;
    obstacleCode?: ObstacleCode | null;
    note?: string | null;
  }) => Promise<void>;
  getStepHistory: (stepId: string) => Promise<StepHistoryEntry[]>;
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const config = useMemo(() => getAppVariantConfig(), []);
  const t = useMemo(() => getMessagesForVariant(config.variant), [config.variant]);

  const [repo, setRepo] = useState<AppRepository | null>(null);
  const [ready, setReady] = useState(false);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);
  const [recentRedesignCount, setRecentRedesignCount] = useState(0);
  const [energy, setEnergyState] = useState<EnergyLevel>('normal');
  const [defaultStepMinutes, setDefaultStepMinutesState] = useState<number>(10);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const loadData = useCallback(async (repository: AppRepository) => {
    const todayIso = getTodayIsoDate();
    const [g, s, logs, redesigns, savedEnergy, savedDefaultMin] = await Promise.all([
      repository.listGoals(),
      repository.listSteps(),
      repository.listRecentActivityLogs(7),
      repository.countRecentRedesigns(7),
      repository.getTodayEnergy(todayIso),
      repository.getPreference('default_step_minutes'),
    ]);

    // P0 Reconciliation: move unanswered past reminders neutrally to awaiting_checkin
    const needingCheckIn = findStepsNeedingNeutralCheckIn(s);
    if (needingCheckIn.length > 0) {
      for (const item of needingCheckIn) {
        const neutralStatus = computeNeutralCheckInStatus(item);
        await repository.applyConfirmedStepChange(
          item.id,
          { status: neutralStatus },
          { changeType: 'status_changed', proposalAction: 'manual' }
        );
      }
      const refreshedSteps = await repository.listSteps();
      setSteps(refreshedSteps);
    } else {
      setSteps(s);
    }

    setGoals(g);
    setRecentLogs(logs);
    setRecentRedesignCount(redesigns);
    setEnergyState(savedEnergy);
    if (savedDefaultMin) {
      const parsed = parseInt(savedDefaultMin, 10);
      if (!Number.isNaN(parsed) && parsed > 0) setDefaultStepMinutesState(parsed);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const db = await getDatabase(config.dbName);
      const repository = new AppRepository(db);
      if (!active) return;
      setRepo(repository);
      await loadData(repository);
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [config.dbName, loadData]);

  // Re-run neutral reminder reconciliation whenever the app returns to foreground
  useEffect(() => {
    if (!repo) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void loadData(repo);
      }
    });
    return () => sub.remove();
  }, [repo, loadData]);

  const refreshAll = useCallback(async () => {
    if (!repo) return;
    await loadData(repo);
  }, [repo, loadData]);

  const setEnergy = useCallback(
    async (level: EnergyLevel) => {
      if (!repo) return;
      await repo.setTodayEnergy(getTodayIsoDate(), level);
      setEnergyState(level);
    },
    [repo]
  );

  const setDefaultStepMinutes = useCallback(
    async (minutes: number) => {
      if (!repo) return;
      await repo.setPreference('default_step_minutes', String(minutes));
      setDefaultStepMinutesState(minutes);
    },
    [repo]
  );

  const createGoal = useCallback(
    async (input: { title: string; whyNote?: string | null; horizon?: GoalHorizon }) => {
      if (!repo) throw new Error('Database not ready');
      const created = await repo.createGoal(input);
      await loadData(repo);
      return created;
    },
    [repo, loadData]
  );

  const updateGoal = useCallback(
    async (id: string, patch: Partial<Pick<Goal, 'title' | 'whyNote' | 'horizon' | 'status'>>) => {
      if (!repo) return;
      await repo.updateGoal(id, patch);
      await loadData(repo);
    },
    [repo, loadData]
  );

  const createStep = useCallback(
    async (input: {
      goalId: string;
      title: string;
      estimatedMinutes?: number;
      scheduledDate?: string | null;
      timeSlot?: TimeSlot;
      habitAnchor?: string | null;
      reminderAt?: string | null;
      confidenceLevel?: ConfidenceLevel | null;
    }) => {
      if (!repo) throw new Error('Database not ready');
      let notificationId: string | null = null;
      if (input.reminderAt) {
        notificationId = await scheduleGentleStepReminder(
          { id: 'pending', title: input.title, reminderAt: input.reminderAt },
          config.variant
        );
      }
      const created = await repo.createStep({ ...input, notificationId });
      await loadData(repo);
      return created;
    },
    [repo, config.variant, loadData]
  );

  const applyConfirmedStepChange = useCallback(
    async (
      stepId: string,
      patch: StepPatch & { reminderAt?: string | null },
      meta: { changeType: StepChangeType; obstacleCode?: ObstacleCode | null; proposalAction: ProposalAction }
    ) => {
      if (!repo) return;
      const existing = await repo.getStepById(stepId);
      let nextNotifId = existing?.notificationId ?? null;
      if (patch.reminderAt !== undefined || patch.scheduledDate !== undefined || patch.status === 'paused') {
        await cancelStepReminder(existing?.notificationId ?? null);
        nextNotifId = null;
        if (patch.reminderAt && patch.status !== 'paused') {
          nextNotifId = await scheduleGentleStepReminder(
            { id: stepId, title: patch.title ?? existing?.title ?? '', reminderAt: patch.reminderAt },
            config.variant
          );
        }
      }
      await repo.applyConfirmedStepChange(stepId, { ...patch, notificationId: nextNotifId }, meta);
      await loadData(repo);
    },
    [repo, config.variant, loadData]
  );

  const logOutcome = useCallback(
    async (input: {
      stepId: string;
      outcome: ActivityOutcome;
      obstacleCategory?: ObstacleCategory | null;
      obstacleCode?: ObstacleCode | null;
      note?: string | null;
    }) => {
      if (!repo) return;
      const existing = await repo.getStepById(input.stepId);
      await cancelStepReminder(existing?.notificationId ?? null);
      await repo.logActivityOutcome(input);
      await loadData(repo);
    },
    [repo, loadData]
  );

  const getStepHistory = useCallback(
    async (stepId: string) => {
      if (!repo) return [];
      return repo.listStepHistory(stepId);
    },
    [repo]
  );

  return (
    <AppContext.Provider
      value={{
        config,
        t,
        ready,
        goals,
        steps,
        recentLogs,
        recentRedesignCount,
        energy,
        defaultStepMinutes,
        toastMessage,
        dismissToast,
        showToast,
        setEnergy,
        setDefaultStepMinutes,
        createGoal,
        updateGoal,
        createStep,
        applyConfirmedStepChange,
        logOutcome,
        getStepHistory,
        refreshAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
