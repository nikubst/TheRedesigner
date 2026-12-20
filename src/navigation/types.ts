export type MainTabParamList = {
  Today: undefined;
  Goals: undefined;
  Progress: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  GoalForm: { goalId?: string };
  StepForm: { goalId: string; stepId?: string };
  FocusTimer: { stepId: string };
  OutcomeFlow: { stepId: string; initialNotDone?: boolean };
  StepHistory: { stepId: string };
};
