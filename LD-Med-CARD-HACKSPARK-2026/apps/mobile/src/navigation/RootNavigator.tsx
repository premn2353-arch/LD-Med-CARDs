import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { FileText, LayoutDashboard, QrCode, ShieldCheck, User } from 'lucide-react-native';
import { useMobileAuth } from '../context/AuthContext';
import { useMobileLanguage } from '../context/LanguageContext';
import { LoginScreen, RegisterScreen } from '../screens/AuthScreens';
import { AiReportScreen } from '../screens/AiReportScreen';
import {
  AppointmentsScreen,
  DashboardScreen,
  MediIdCardScreen,
  NotificationsAndProfileScreen,
  RecordsAndPrescriptionsScreen,
} from '../screens/PatientScreens';
import { ConsentsScreen, EmergencyQrScreen, QrScannerScreen } from '../screens/QrAndConsentScreens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function PatientTabs() {
  const { t } = useMobileLanguage();
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#0F4C81',
        tabBarInactiveTintColor: '#64748B',
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTitleStyle: { fontWeight: '700', color: '#0F172A' },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: t('dashboard'), tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Records"
        component={RecordsAndPrescriptionsScreen}
        options={{ title: t('records'), tabBarIcon: ({ color, size }) => <FileText color={color} size={size} /> }}
      />
      <Tab.Screen
        name="EmergencyQR"
        component={EmergencyQrScreen}
        options={{ title: t('emergencyQr'), tabBarIcon: ({ color, size }) => <QrCode color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Consents"
        component={ConsentsScreen}
        options={{ title: t('consents'), tabBarIcon: ({ color, size }) => <ShieldCheck color={color} size={size} /> }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationsAndProfileScreen}
        options={{ title: t('profile'), tabBarIcon: ({ color, size }) => <User color={color} size={size} /> }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { user, loading } = useMobileAuth();
  const { t } = useMobileLanguage();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#0F4C81" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Patient Registration' }} />
            <Stack.Screen name="EmergencyScanner" component={QrScannerScreen} options={{ title: 'Emergency QR Scanner' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={PatientTabs} options={{ headerShown: false }} />
            <Stack.Screen name="AIReport" component={AiReportScreen} options={{ title: t('aiTitle') }} />
            <Stack.Screen name="MediIdCard" component={MediIdCardScreen} options={{ title: t('viewMediIdCard') }} />
            <Stack.Screen name="Appointments" component={AppointmentsScreen} options={{ title: t('appointments') }} />
            <Stack.Screen name="EmergencyScanner" component={QrScannerScreen} options={{ title: t('scanEmergencyQr') }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
