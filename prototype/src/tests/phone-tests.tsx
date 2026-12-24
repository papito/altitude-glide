import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { PixelRatio, Platform, ScrollView, useWindowDimensions } from 'react-native';
import { useTheme } from '@/theme';
import { ServerAddress } from './address';
import { Formats } from './formats';
import { LoginHeaderOnImages } from './images';
import { Button, Buttons, Note, Section } from './parts';
import { replace, share } from './report';
import { WhatTheServerSaw } from './server-log';
import { UncaughtErrors } from './uncaught';
import { Video } from './video';

/** PROTOTYPE. The tests of "Phone tests before the specs are final" that need a real phone and the stand-in server. */
export function PhoneTests() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  useEffect(() => {
    replace('Device', [
      `Platform: ${Platform.OS}`,
      `System: ${Device.osName} ${Device.osVersion}${Device.platformApiLevel ? `, API level ${Device.platformApiLevel}` : ''}`,
      `Model: ${Device.manufacturer} ${Device.modelName}${Device.modelId ? ` (${Device.modelId})` : ''}, a ${Device.DeviceType[Device.deviceType ?? 0].toLowerCase()}`,
      `Runs in: ${isRunningInExpoGo() ? `Expo Go ${Constants.expoVersion}` : 'a build of its own'} (${Constants.executionEnvironment})`,
      `Mode: ${__DEV__ ? 'development' : 'release'}`,
      `Expo SDK: ${Constants.expoConfig?.sdkVersion ?? 'not in the app config'}`,
      `Window: ${Math.round(width)} × ${Math.round(height)} points, ${PixelRatio.get()} pixels per point`,
    ]);
  }, [width, height]);
  return (
    // The bottom padding keeps the last section clear of the prototype's switcher bar.
    <ScrollView style={{ backgroundColor: theme.page }} contentContainerStyle={{ padding: 16, paddingBottom: 200, gap: 28 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Phone tests (prototype)' }} />
      <Note>These tests need “npm run stand-in” on the Mac. Every result is shown as text, and “Share results” sends all of them.</Note>
      <Buttons>
        <Button title="Share results" onPress={share} />
        <Button title="Go to Photos" onPress={() => router.dismissTo('/')} />
      </Buttons>
      <Section name="Device" />
      <ServerAddress />
      <LoginHeaderOnImages />
      <Video />
      <Formats />
      <WhatTheServerSaw />
      <UncaughtErrors />
      <Buttons>
        <Button title="Share results" onPress={share} />
      </Buttons>
    </ScrollView>
  );
}
