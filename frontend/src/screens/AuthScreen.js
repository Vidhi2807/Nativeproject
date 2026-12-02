import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import FormInput from '../components/FormInput';
import PrimaryButton from '../components/PrimaryButton';
import StatusBanner from '../components/StatusBanner';
import { DEFAULT_API_URL, loginUserAccount, registerUserAccount } from '../services/api';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen({ navigation }) {
  const { colors, loginUser, t } = useApp();
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  function switchMode(nextMode) {
    if (loading) return;
    setAuthMode(nextMode);
    setErrorMessage('');
  }

  function returnToDashboard() {
    if (navigation?.navigate) {
      navigation.navigate('HomeDashboard');
    } else if (navigation?.goBack) {
      navigation.goBack();
    }
  }

  async function handleSubmit() {
    if (loading) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (authMode === 'register' && cleanName.length < 2) {
      setErrorMessage(t('auth.errNameRequired'));
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMessage(t('auth.errInvalidEmail'));
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage(t('auth.errPasswordLength'));
      return;
    }

    setErrorMessage('');
    setLoading(true);

    try {
      const account =
        authMode === 'register'
          ? await registerUserAccount(DEFAULT_API_URL, {
              name: cleanName,
              email: cleanEmail,
              password,
            })
          : await loginUserAccount(DEFAULT_API_URL, {
              email: cleanEmail,
              password,
            });

      await loginUser(account);
      setPassword('');
      returnToDashboard();
    } catch (error) {
      if (error.name === 'AbortError' || /Network request failed/i.test(error.message || '')) {
        setErrorMessage(t('auth.errNetwork'));
      } else {
        setErrorMessage(error.message || t('auth.errGeneric'));
      }
    } finally {
      setLoading(false);
    }
  }

  const isRegister = authMode === 'register';

  return (
    <MainLayout
      title={t('account.loginTitle')}
      subtitle={t('account.loginSub')}
      scrollable
      keyboardAware
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.centerContainer}>
        {/* Centered Brand Emblem */}
        <View style={styles.heroHeader}>
          <LinearGradient
            colors={[colors.primary, colors.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoBadge}
          >
            <Ionicons name="shield-checkmark" size={30} color="#FFFFFF" />
          </LinearGradient>
          <Text style={[styles.appName, { color: colors.text }]}>{t('appName')}</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            {t('auth.gateSubtitle')}
          </Text>
        </View>

        <SectionCard style={styles.authCard}>
          {/* Segmented Mode Tabs */}
          <View
            style={[
              styles.tabsRow,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => switchMode('login')}
              style={[
                styles.tabBtn,
                !isRegister && { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: !isRegister ? colors.primary : colors.textSecondary },
                ]}
              >
                {t('account.loginTab')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => switchMode('register')}
              style={[
                styles.tabBtn,
                isRegister && { backgroundColor: colors.primarySoft },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: isRegister ? colors.primary : colors.textSecondary },
                ]}
              >
                {t('account.registerTab')}
              </Text>
            </TouchableOpacity>
          </View>

          <StatusBanner
            variant="danger"
            message={errorMessage}
            onDismiss={() => setErrorMessage('')}
            style={styles.errorBanner}
          />

          {isRegister ? (
            <FormInput
              label={t('account.nameLabel')}
              value={name}
              onChangeText={(val) => {
                setName(val);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder={t('account.namePlaceholder')}
              editable={!loading}
            />
          ) : null}

          <FormInput
            label={t('account.emailLabel')}
            value={email}
            onChangeText={(val) => {
              setEmail(val);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="name@example.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            editable={!loading}
          />

          {/* Password field with visibility toggle */}
          <View style={styles.passwordField}>
            <Text style={[styles.label, { color: colors.text }]}>
              {t('account.passwordLabel')}
            </Text>
            <View
              style={[
                styles.passwordWrap,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <TextInput
                value={password}
                onChangeText={(val) => {
                  setPassword(val);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder={t('account.passwordPlaceholder')}
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                style={[styles.passwordInput, { color: colors.text }]}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.submitWrap}>
            <PrimaryButton
              title={
                loading
                  ? t('account.pleaseWait')
                  : isRegister
                  ? t('account.createAccountBtn')
                  : t('account.signInBtn')
              }
              icon={isRegister ? 'person-add-outline' : 'log-in-outline'}
              disabled={loading}
              onPress={handleSubmit}
            />
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                  {t('auth.authenticating')}
                </Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            onPress={() => switchMode(isRegister ? 'login' : 'register')}
            disabled={loading}
            style={styles.switchPrompt}
          >
            <Text style={[styles.switchPromptText, { color: colors.textSecondary }]}>
              {isRegister ? t('auth.haveAccount') : t('auth.noAccount')}{' '}
              <Text style={{ color: colors.primary, fontWeight: '700' }}>
                {isRegister ? t('account.loginTab') : t('account.registerTab')}
              </Text>
            </Text>
          </TouchableOpacity>
        </SectionCard>

        {/* Continue as Guest / Return to Dashboard */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={returnToDashboard}
          disabled={loading}
          style={[
            styles.guestBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="arrow-back-outline" size={16} color={colors.primary} />
          <Text style={[styles.guestBtnText, { color: colors.primary }]}>
            {t('auth.continueGuest')}
          </Text>
        </TouchableOpacity>
      </View>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  centerContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  heroHeader: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs + 2,
  },
  appName: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
    paddingHorizontal: SPACING.sm,
  },
  authCard: {
    width: '100%',
    padding: SPACING.md + 2,
    marginBottom: SPACING.sm + 4,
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
  errorBanner: {
    marginBottom: SPACING.sm + 2,
  },
  passwordField: {
    marginBottom: SPACING.xs,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: SPACING.xs + 2,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  submitWrap: {
    marginTop: SPACING.md,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
    gap: 8,
  },
  loadingText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  switchPrompt: {
    marginTop: SPACING.md,
    alignItems: 'center',
  },
  switchPromptText: {
    fontSize: 13,
  },
  guestBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: 12,
    gap: 8,
  },
  guestBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
