import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import appConfig from '../../app.json';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

export default function AboutScreen() {
  const { colors, t } = useApp();
  const version = appConfig?.expo?.version || '1.0.0';

  return (
    <ScreenContainer>
      <AppHeader title={t('aboutScreen.title')} subtitle={`${t('aboutScreen.versionPrefix')} ${version}`} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <LinearGradient
            colors={[colors.primary, colors.accent]}
            style={styles.logoBadge}
          >
            <Ionicons name="shield-checkmark" size={40} color="#FFFFFF" />
          </LinearGradient>
          <Text style={[styles.appName, { color: colors.text }]}>{t('appName')}</Text>
          <Text style={[styles.tagline, { color: colors.primary }]}>
            {t('tagline')}
          </Text>
          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            {t('settings.aboutBody')}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('aboutScreen.howItWorksTitle')}
          </Text>
          <Text style={[styles.cardBody, { color: colors.textSecondary }]}>
            • Analyzes text for OTP/PIN requests, account-blocking threats, fake prizes, APK install prompts, and UPI/QR payment pressure.{'\n'}
            • Inspects URL structure locally for shortened domains, raw IPv4 addresses, suspicious TLDs, and brand lookalikes without opening links.{'\n'}
            • Stores your scan history locally via AsyncStorage and optionally saves privacy-masked summaries to MongoDB Atlas.
          </Text>
        </View>

        <View
          style={[
            styles.disclaimerCard,
            { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}44` },
          ]}
        >
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
            {t('aboutScreen.disclaimer')}
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  heroCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.md,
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
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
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
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  disclaimerText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
