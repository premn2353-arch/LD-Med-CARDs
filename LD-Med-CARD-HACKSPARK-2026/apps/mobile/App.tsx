import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { MobileAuthProvider } from './src/context/AuthContext';
import { MobileLanguageProvider } from './src/context/LanguageContext';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <MobileLanguageProvider>
      <MobileAuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </MobileAuthProvider>
    </MobileLanguageProvider>
  );
}
