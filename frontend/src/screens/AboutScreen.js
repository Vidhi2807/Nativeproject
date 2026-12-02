import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import StatusBanner from '../components/StatusBanner';
import appConfig from '../../app.json';
import { useApp } from '../context/AppContext';
import { SPACING } from '../constants/theme';

export default function AboutScreen() {
  const { colors, t } = useApp();
  const version = appConfig?.expo?.version || '1.0.0';

  return (
    <MainLayout
      title={t('aboutScreen.title')}
      subtitle={`${t('aboutScreen.versionPrefix')} ${version}`}
      scrollable
    >
      <SectionCard style={styles.heroCard}>
        <LinearGradient
          colors={[colors.primary, colors.accent]}
          style={styles.logoBadge}
        >
          <Ionicons name="shield-checkmark" size={40} color="#FFFFFF" />
        </LinearGradient>
        <Text style={[styles.appName, { color: colors.text }]}>{t('appName')}</Text>
        <Text style={[styles.tagline, { color: colors.primary }]}>{t('tagline')}</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          {t('settings.aboutBody')}
        </Text>
      </SectionCard>

      <SectionCard>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          {t('aboutScreen.howItWorksTitle')}
        </Text>
        <Text style={[styles.cardBody, { color: colors.textSecondary }]}>
          • Analyzes text for OTP/PIN requests, account-blocking threats, fake prizes, APK install prompts, and UPI/QR payment pressure.{'\n'}
          • Inspects URL structure locally for shortened domains, raw IPv4 addresses, suspicious TLDs, and brand lookalikes without opening links.{'\n'}
          • Stores your scan history locally via AsyncStorage and optionally saves privacy-masked summaries to MongoDB Atlas.
        </Text>
      </SectionCard>

      <StatusBanner
        variant="info"
        icon="information-circle-outline"
        message={t('aboutScreen.disclaimer')}
      />
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  logoBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  appName: {
    fontSize: 24,
    fontWeight: '800',
  },
  tagline: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: SPACING.sm,
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: SPACING.xs + 2,
  },
  cardBody: {
    fontSize: 13.5,
    lineHeight: 21,
  },
});
