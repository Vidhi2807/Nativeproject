import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import PrimaryButton from '../components/PrimaryButton';
import { loginUserAccount, registerUserAccount } from '../services/api';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

export default function AccountScreen() {
  const { colors, prefs, user, loginUser, logoutUser, historyStats, t } = useApp();
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail || !password) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    if (authMode === 'register' && (!cleanName || password.length < 6)) {
      Alert.alert(
        'Check Details',
        'Please enter your name and a password of at least 6 characters.'
      );
      return;
    }

    setLoading(true);
    try {
      let account;
      if (prefs.useBackendApi) {
        account =
          authMode === 'register'
            ? await registerUserAccount(prefs.apiUrl, {
                name: cleanName,
                email: cleanEmail,
                password,
              })
            : await loginUserAccount(prefs.apiUrl, {
                email: cleanEmail,
                password,
              });
      } else {
        account = {
          id: `local-${Date.now()}`,
          name: cleanName || cleanEmail.split('@')[0],
          email: cleanEmail,
        };
      }

      await loginUser(account);
      setPassword('');
      Alert.alert('Success', `Signed in as ${account.name}.`);
    } catch (error) {
      // Allow local offline profile sign-in if server is unreachable
      if (error.name === 'AbortError' || /Network request failed/i.test(error.message)) {
        const offlineUser = {
          id: `offline-${Date.now()}`,
          name: cleanName || cleanEmail.split('@')[0],
          email: cleanEmail,
        };
        await loginUser(offlineUser);
        setPassword('');
        Alert.alert(
          'Signed In (Offline)',
          'Backend server was unreachable, so your profile was saved locally on this device.'
        );
      } else {
        Alert.alert('Authentication Error', error.message || 'Could not sign in.');
      }
    } finally {
      setLoading(false);
    }
  }

  if (user) {
    return (
      <ScreenContainer>
        <AppHeader title={t('account.myAccountTitle')} subtitle={t('account.myAccountSub')} />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View
            style={[
              styles.profileCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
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
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <AppHeader title={t('account.loginTitle')} subtitle={t('account.loginSub')} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.tabsRow,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity
                onPress={() => setAuthMode('login')}
                style={[
                  styles.tabBtn,
                  authMode === 'login' && { backgroundColor: colors.primarySoft },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: authMode === 'login' ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {t('account.loginTab')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setAuthMode('register')}
                style={[
                  styles.tabBtn,
                  authMode === 'register' && { backgroundColor: colors.primarySoft },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: authMode === 'register' ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {t('account.registerTab')}
                </Text>
              </TouchableOpacity>
            </View>

            {authMode === 'register' ? (
              <>
                <Text style={[styles.label, { color: colors.text }]}>{t('account.nameLabel')}</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={t('account.namePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceAlt,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </>
            ) : null}

            <Text style={[styles.label, { color: colors.text }]}>{t('account.emailLabel')}</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="student@example.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.text }]}>{t('account.passwordLabel')}</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={t('account.passwordPlaceholder')}
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <View style={styles.submitWrap}>
              <PrimaryButton
                title={
                  loading
                    ? t('account.pleaseWait')
                    : authMode === 'register'
                    ? t('account.createAccountBtn')
                    : t('account.signInBtn')
                }
                icon="person-outline"
                disabled={loading}
                onPress={handleSubmit}
              />
            </View>

            <Text style={[styles.guestNote, { color: colors.textMuted }]}>
              {t('account.guestNote')}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
  },
  tabsRow: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 4,
    marginBottom: SPACING.md,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: SPACING.xs + 2,
  },
  input: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 11,
    fontSize: 14,
  },
  submitWrap: {
    marginTop: SPACING.lg,
  },
  guestNote: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: SPACING.md,
    lineHeight: 17,
  },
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
