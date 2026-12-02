import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import AuthScreen from './AuthScreen';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

export default function AccountScreen({ navigation }) {
  const { colors, user, logoutUser, historyStats, t } = useApp();

  if (!user) {
    return <AuthScreen navigation={navigation} />;
  }

  return (
    <MainLayout
      title={t('account.myAccountTitle')}
      subtitle={t('account.myAccountSub')}
      scrollable
    >
      <SectionCard style={styles.profileCard}>
        <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="person" size={34} color={colors.primary} />
        </View>
        <Text style={[styles.userName, { color: colors.text }]}>{user.name}</Text>
        <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
          {user.email}
        </Text>

        <View
          style={[
            styles.statsBox,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statsValue, { color: colors.primary }]}>
            {historyStats.totalScans}
          </Text>
          <Text style={[styles.statsLabel, { color: colors.textSecondary }]}>
            {t('account.deviceScansLabel')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={logoutUser}
          style={[
            styles.logoutBtn,
            { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}44` },
          ]}
        >
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>{t('nav.logout')}</Text>
        </TouchableOpacity>
      </SectionCard>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm + 2,
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
  },
  userEmail: {
    fontSize: 13.5,
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  statsBox: {
    width: '100%',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  statsValue: {
    fontSize: 26,
    fontWeight: '800',
  },
  statsLabel: {
    fontSize: 12.5,
    marginTop: 2,
  },
  logoutBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: 13,
  },
  logoutText: {
    fontSize: 14.5,
    fontWeight: '700',
    marginLeft: 8,
  },
});
