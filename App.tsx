import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { getAppVariantConfig } from './src/config/appVariant';
import { AppProvider, useApp } from './src/context/AppContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { COLORS, RADII, SPACING } from './src/theme/tokens';

// Enforce RTL for Persian app build and LTR for English app build
const initialVariant = getAppVariantConfig();
if (I18nManager.isRTL !== initialVariant.isRTL) {
  I18nManager.allowRTL(initialVariant.isRTL);
  I18nManager.forceRTL(initialVariant.isRTL);
}

function AppShell() {
  const { ready, toastMessage, dismissToast } = useApp();

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar style="dark" />
      <RootNavigator />
      {toastMessage ? (
        <Pressable onPress={dismissToast} style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bgCanvas },
  loading: {
    flex: 1,
    backgroundColor: COLORS.bgCanvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    position: 'absolute',
    bottom: 76,
    left: SPACING.lg,
    right: SPACING.lg,
    backgroundColor: COLORS.statusCompletedBg,
    borderWidth: 1,
    borderColor: COLORS.borderHero,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  toastText: {
    color: COLORS.statusCompletedText,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
