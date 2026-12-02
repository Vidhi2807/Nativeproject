import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import ScanScreen from '../screens/ScanScreen';
import AnalysisScreen from '../screens/AnalysisScreen';
import ResultScreen from '../screens/ResultScreen';
import HistoryScreen from '../screens/HistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import ReportScamScreen from '../screens/ReportScamScreen';
import CommunityReportsScreen from '../screens/CommunityReportsScreen';
import SafetyCenterScreen from '../screens/SafetyCenterScreen';
import LearnScamsScreen from '../screens/LearnScamsScreen';
import SavedReportsScreen from '../screens/SavedReportsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import FeedbackScreen from '../screens/FeedbackScreen';
import AboutScreen from '../screens/AboutScreen';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import AccountScreen from '../screens/AccountScreen';
import AuthScreen from '../screens/AuthScreen';
import QrScannerScreen from '../screens/QrScannerScreen';
import VoiceAssistantScreen from '../screens/VoiceAssistantScreen';
import SafetyTipsScreen from '../screens/SafetyTipsScreen';
import CustomDrawerContent from '../components/CustomDrawerContent';
import { useApp } from '../context/AppContext';

const RootStack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();
const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home: { active: 'home', inactive: 'home-outline' },
  History: { active: 'time', inactive: 'time-outline' },
  SafetyTips: { active: 'shield-checkmark', inactive: 'shield-checkmark-outline' },
  Settings: { active: 'settings', inactive: 'settings-outline' },
};

function MainTabsNavigator() {
  const { colors, t } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) => {
          const iconSet = TAB_ICONS[route.name];
          const iconName = focused ? iconSet.active : iconSet.inactive;
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: t('nav.home') }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ tabBarLabel: t('nav.history') }}
      />
      <Tab.Screen
        name="SafetyTips"
        component={SafetyTipsScreen}
        options={{ tabBarLabel: t('nav.safetyTips') }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: t('nav.settings') }}
      />
    </Tab.Navigator>
  );
}

function ScanMessageScreen(props) {
  return <ScanScreen {...props} initialMode="message" />;
}

function ScanLinkScreen(props) {
  return <ScanScreen {...props} initialMode="link" />;
}

function DrawerNavigator() {
  const { colors } = useApp();

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: {
          width: 295,
          backgroundColor: colors.background,
        },
        overlayColor: 'rgba(2, 6, 23, 0.65)',
      }}
    >
      <Drawer.Screen name="HomeDashboard" component={MainTabsNavigator} />
      <Drawer.Screen name="ScanMessage" component={ScanMessageScreen} />
      <Drawer.Screen name="ScanLink" component={ScanLinkScreen} />
      <Drawer.Screen name="VoiceAssistant" component={VoiceAssistantScreen} />
      <Drawer.Screen name="ScanHistory" component={HistoryScreen} />
      <Drawer.Screen name="SavedReports" component={SavedReportsScreen} />
      <Drawer.Screen name="ReportScam" component={ReportScamScreen} />
      <Drawer.Screen name="CommunityReports" component={CommunityReportsScreen} />
      <Drawer.Screen name="SafetyCenter" component={SafetyCenterScreen} />
      <Drawer.Screen name="LearnScams" component={LearnScamsScreen} />
      <Drawer.Screen name="Notifications" component={NotificationsScreen} />
      <Drawer.Screen name="SettingsDrawer" component={SettingsScreen} />
      <Drawer.Screen name="Feedback" component={FeedbackScreen} />
      <Drawer.Screen name="About" component={AboutScreen} />
      <Drawer.Screen name="HelpSupport" component={HelpSupportScreen} />
      <Drawer.Screen name="Account" component={AccountScreen} />
    </Drawer.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="DrawerRoot" component={DrawerNavigator} />
      <RootStack.Screen name="Analysis" component={AnalysisScreen} />
      <RootStack.Screen name="Result" component={ResultScreen} />
      <RootStack.Screen name="QrScanner" component={QrScannerScreen} />
      <RootStack.Screen name="Auth" component={AuthScreen} />
    </RootStack.Navigator>
  );
}
