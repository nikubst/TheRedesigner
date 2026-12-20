import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { useApp } from '../context/AppContext';
import { FocusTimerScreen } from '../screens/FocusTimerScreen';
import { GoalFormScreen } from '../screens/GoalFormScreen';
import { GoalsScreen } from '../screens/GoalsScreen';
import { OutcomeFlowScreen } from '../screens/OutcomeFlowScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { StepFormScreen } from '../screens/StepFormScreen';
import { StepHistoryScreen } from '../screens/StepHistoryScreen';
import { TodayScreen } from '../screens/TodayScreen';
import { COLORS } from '../theme/tokens';
import type { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  const { t } = useApp();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.bgSurface,
          borderTopColor: COLORS.borderSubtle,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 13,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: t.nav.today }} />
      <Tab.Screen name="Goals" component={GoalsScreen} options={{ title: t.nav.goals }} />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: t.nav.progress }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { t } = useApp();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.bgCanvas },
          headerTintColor: COLORS.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: COLORS.bgCanvas },
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="GoalForm"
          component={GoalFormScreen}
          options={{ title: t.goalForm.createTitle, presentation: 'modal' }}
        />
        <Stack.Screen
          name="StepForm"
          component={StepFormScreen}
          options={{ title: t.stepForm.createTitle, presentation: 'modal' }}
        />
        <Stack.Screen
          name="FocusTimer"
          component={FocusTimerScreen}
          options={{ title: t.focus.header }}
        />
        <Stack.Screen
          name="OutcomeFlow"
          component={OutcomeFlowScreen}
          options={{ title: t.outcome.title, presentation: 'modal' }}
        />
        <Stack.Screen
          name="StepHistory"
          component={StepHistoryScreen}
          options={{ title: t.history.title }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
