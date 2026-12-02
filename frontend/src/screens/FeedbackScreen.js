import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import PrimaryButton from '../components/PrimaryButton';
import { fetchFeedbackList, submitUserFeedback } from '../services/api';
import { getLocalFeedback, saveLocalFeedback } from '../services/storage';
import { useApp } from '../context/AppContext';
import appConfig from '../../app.json';
import { RADIUS, SPACING } from '../constants/theme';

const FEEDBACK_CATEGORIES = [
  'General',
  'Suggestion',
  'Bug Report',
  'Detection Accuracy',
  'Design & UI',
];

const TOPIC_PLACEHOLDERS = {
  General: 'Share your experience or general feedback about ScamCheck...',
  Suggestion: 'Describe a feature or improvement you would like to see...',
  'Bug Report': 'Describe what happened, which screen you were on, and steps to reproduce...',
  'Detection Accuracy': 'Tell us about a message or URL where detection could be clearer...',
  'Design & UI': 'Share feedback on layout, readability, or accessibility...',
};

export default function FeedbackScreen() {
  const { colors, prefs, user, t } = useApp();
  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState('General');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviews, setReviews] = useState([]);

  const appVersion = appConfig?.expo?.version || '1.0.0';
  const androidPackage = appConfig?.expo?.android?.package || 'com.scamcheck.app';

  const loadReviews = useCallback(async () => {
    const [remote, local] = await Promise.all([
      prefs.useBackendApi ? fetchFeedbackList(prefs.apiUrl) : Promise.resolve({ ok: false, feedback: [] }),
      getLocalFeedback(),
    ]);
    const combined = [...(remote.feedback || []), ...local];
    const seen = new Set();
    const deduped = combined.filter((item) => {
      const key = `${item.category}-${item.message}-${item.userName}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setReviews(deduped);
  }, [prefs.useBackendApi, prefs.apiUrl]);

  useFocusEffect(
    useCallback(() => {
      loadReviews();
    }, [loadReviews])
  );

  async function handleSubmit() {
    const cleanMsg = message.trim();
    if (cleanMsg.length < 5) {
      Alert.alert(
        'Feedback Required',
        'Please write a short comment (at least 5 characters) before submitting.'
      );
      return;
    }

    setSubmitting(true);
    const payload = {
      rating,
      category,
      message: cleanMsg,
      userName: user?.name || 'Guest User',
      appVersion,
    };

    const res = prefs.useBackendApi
      ? await submitUserFeedback(prefs.apiUrl, payload)
      : { ok: false };

    if (!res.ok) {
      await saveLocalFeedback({
        _id: `fb-local-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
      });
    }

    setMessage('');
    setSubmitting(false);
    await loadReviews();
    Alert.alert(
      category === 'Bug Report' ? 'Bug Report Recorded' : 'Thank You!',
      res.ok
        ? 'Your feedback has been saved for the ScamCheck team.'
        : 'Backend was offline, so your feedback was saved locally on this device.'
    );
  }

  function handleOpenPlayStore() {
    const marketUrl = `market://details?id=${androidPackage}`;
    const webPlayUrl = `https://play.google.com/store/apps/details?id=${androidPackage}`;

    Alert.alert(
      'Google Play Store Review',
      `This opens the public Google Play Store page for "${androidPackage}" once ScamCheck is published. Would you like to open the Play Store link now?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Store Page',
          onPress: async () => {
            try {
              const canMarket = await Linking.canOpenURL(marketUrl);
              await Linking.openURL(canMarket ? marketUrl : webPlayUrl);
            } catch {
              Alert.alert(
                'Store Page Unavailable',
                `ScamCheck (${androidPackage}) may not be published on Google Play yet or the Play Store app is unavailable on this device.`
              );
            }
          },
        },
      ]
    );
  }

  return (
    <ScreenContainer>
      <AppHeader title={t('feedback.title')} subtitle={t('feedback.subtitle')} />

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
          <Text style={[styles.label, { color: colors.text }]}>{t('feedback.rateLabel')}</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setRating(star)} style={styles.starBtn}>
                <Ionicons
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={28}
                  color={star <= rating ? colors.warning : colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.text }]}>{t('feedback.topicLabel')}</Text>
          <View style={styles.chipsWrap}>
            {FEEDBACK_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, { color: colors.text }]}>{t('feedback.yourFeedbackLabel')}</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder={TOPIC_PLACEHOLDERS[category] || TOPIC_PLACEHOLDERS.General}
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <View style={[styles.versionStrip, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
            <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
            <Text style={[styles.versionStripText, { color: colors.textSecondary }]}>
              {t('settings.appVersion')}: v{appVersion} ({Platform.OS})
            </Text>
          </View>

          <PrimaryButton
            title={
              submitting
                ? t('feedback.submittingBtn')
                : category === 'Bug Report'
                ? t('feedback.submitBugBtn')
                : t('feedback.submitBtn')
            }
            icon="send-outline"
            disabled={submitting}
            onPress={handleSubmit}
          />
        </View>

        {/* Google Play Store Rating Card (Post-Publish) */}
        <View
          style={[
            styles.playCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.playTop}>
            <View style={[styles.playIconBox, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="logo-google-playstore" size={22} color={colors.primary} />
            </View>
            <View style={styles.playBody}>
              <Text style={[styles.playTitle, { color: colors.text }]}>
                {t('feedback.playTitle')}
              </Text>
              <Text style={[styles.playSub, { color: colors.textSecondary }]}>
                {t('feedback.playSub')}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={handleOpenPlayStore}
            style={[styles.playBtn, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          >
            <Text style={[styles.playBtnText, { color: colors.primary }]}>
              {t('feedback.playBtn')}
            </Text>
            <Ionicons name="open-outline" size={16} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('feedback.reviewsSection')} ({reviews.length})
        </Text>

        {reviews.length === 0 ? (
          <View
            style={[
              styles.emptyReviews,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="chatbox-outline" size={28} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('feedback.emptyTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>
              {t('feedback.emptyBody')}
            </Text>
          </View>
        ) : (
          reviews.map((item) => (
            <View
              key={String(item._id)}
              style={[
                styles.reviewCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.reviewTop}>
                <Text style={[styles.reviewer, { color: colors.text }]}>
                  {item.userName || 'Guest User'}
                </Text>
                <Text style={[styles.starsText, { color: colors.warning }]}>
                  {'★'.repeat(item.rating || 5)}
                </Text>
              </View>
              <Text style={[styles.reviewCat, { color: colors.primary }]}>
                {item.category}
                {item.appVersion ? ` • v${item.appVersion}` : ''}
              </Text>
              <Text style={[styles.reviewBody, { color: colors.textSecondary }]}>
                {item.message}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: SPACING.xs + 2,
    marginTop: SPACING.xs,
  },
  starsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  starBtn: {
    marginRight: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.md,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    minHeight: 90,
    fontSize: 14,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  reviewCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewer: {
    fontSize: 14,
    fontWeight: '700',
  },
  starsText: {
    fontSize: 14,
  },
  reviewCat: {
    fontSize: 11.5,
    fontWeight: '700',
    marginVertical: 3,
  },
  reviewBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  versionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 8,
    marginBottom: SPACING.md,
  },
  versionStripText: {
    fontSize: 12.5,
    fontWeight: '600',
    marginLeft: 6,
  },
  playCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  playTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm + 2,
  },
  playIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  playBody: {
    flex: 1,
  },
  playTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  playSub: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  playBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  emptyReviews: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
  },
  emptyBody: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 4,
  },
});
