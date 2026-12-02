import React, { useCallback, useEffect, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import PrimaryButton from '../components/PrimaryButton';
import { submitCommunityReport } from '../services/api';
import { getLocalReports, saveLocalReport } from '../services/storage';
import { isValidLinkInput } from '../utils/scamAnalyzer';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const CATEGORIES = ['SMS', 'WhatsApp', 'Link', 'UPI', 'Call/App', 'Other'];

export default function ReportScamScreen({ route, navigation }) {
  const { colors, prefs, user, pushNotification, t } = useApp();
  const prefillContent = route?.params?.prefillContent || '';

  const [category, setCategory] = useState('SMS');
  const [title, setTitle] = useState('');
  const [suspiciousMessage, setSuspiciousMessage] = useState(prefillContent);
  const [suspiciousUrl, setSuspiciousUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissions, setSubmissions] = useState([]);

  const loadSubmissions = useCallback(async () => {
    const saved = await getLocalReports();
    setSubmissions(saved.slice(0, 5));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSubmissions();
    }, [loadSubmissions])
  );

  useEffect(() => {
    if (prefillContent) {
      if (isValidLinkInput(prefillContent)) {
        setSuspiciousUrl(prefillContent);
        setCategory('Link');
      } else {
        setSuspiciousMessage(prefillContent);
      }
    }
  }, [prefillContent]);

  async function handleSubmit() {
    const cleanTitle = title.trim();
    const cleanMsg = suspiciousMessage.trim();
    const cleanUrl = suspiciousUrl.trim();
    const cleanNotes = notes.trim();

    if (!cleanTitle || cleanTitle.length < 4) {
      Alert.alert('Title Required', 'Please enter a short descriptive title (4+ characters).');
      return;
    }

    if (!cleanMsg && !cleanUrl) {
      Alert.alert(
        'Content Required',
        'Please enter a suspicious message, a suspicious URL, or both.'
      );
      return;
    }

    if ((cleanMsg || cleanUrl).length < 8) {
      Alert.alert(
        'More Detail Needed',
        'Please provide at least 8 characters in the message or URL field.'
      );
      return;
    }

    if (cleanUrl && !isValidLinkInput(cleanUrl)) {
      Alert.alert(
        'Invalid URL',
        'Please enter a valid suspicious URL (for example: http://bit.ly/demo).'
      );
      return;
    }

    setSubmitting(true);
    const payload = {
      category,
      title: cleanTitle,
      suspiciousMessage: cleanMsg,
      suspiciousUrl: cleanUrl,
      notes: cleanNotes,
      reporterName: user?.name || 'Anonymous User',
    };

    const res = prefs.useBackendApi
      ? await submitCommunityReport(prefs.apiUrl, payload)
      : { ok: false, networkError: true };

    if (!res.ok && !res.networkError) {
      setSubmitting(false);
      Alert.alert('Could Not Submit', res.error || 'Please check your input and try again.');
      return;
    }

    const statusLabel = res.ok
      ? res.duplicateMerged
        ? `Duplicate Merged (Count: ${res.report?.reportCount || 2})`
        : 'Submitted • Pending Review (Unverified)'
      : 'Saved Locally (Offline)';

    await saveLocalReport({
      _id: res.report?._id || `local-${Date.now()}`,
      category,
      title: cleanTitle,
      contentPreview: res.report?.contentPreview || (cleanMsg || cleanUrl).slice(0, 220),
      urlPreview: res.report?.urlPreview || cleanUrl,
      notes: cleanNotes,
      reporterName: user?.name || 'Anonymous User',
      reportCount: res.report?.reportCount || 1,
      upvotes: res.report?.upvotes || 0,
      moderationStatus: 'unverified',
      submissionStatus: statusLabel,
      createdAt: new Date().toISOString(),
      isLocalOnly: !res.ok,
    });

    if (prefs.notificationsEnabled !== false) {
      await pushNotification({
        title: 'Scam Report Recorded',
        body: `"${cleanTitle}" — ${statusLabel}. Sensitive details are masked before storage.`,
        severity: 'info',
        category: 'report_status',
      });
    }

    setSubmitting(false);
    setTitle('');
    setSuspiciousMessage('');
    setSuspiciousUrl('');
    setNotes('');
    await loadSubmissions();

    Alert.alert(
      'Report Submitted',
      res.ok
        ? res.statusMessage || 'Saved for community awareness (Unverified until reviewed).'
        : 'Backend was offline, so your report status was saved locally on this device.',
      [
        { text: 'View Community Reports', onPress: () => navigation.navigate('CommunityReports') },
        { text: 'OK' },
      ]
    );
  }

  return (
    <ScreenContainer>
      <AppHeader title={t('report.title')} subtitle={t('report.subtitle')} />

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
            <Text style={[styles.label, { color: colors.text }]}>{t('report.categoryLabel')}</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((cat) => {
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

            <Text style={[styles.label, { color: colors.text }]}>{t('report.titleLabel')}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t('report.titlePlaceholder')}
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

            <Text style={[styles.label, { color: colors.text }]}>
              {t('report.messageLabel')}
            </Text>
            <TextInput
              value={suspiciousMessage}
              onChangeText={setSuspiciousMessage}
              placeholder={t('report.messagePlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.multiline,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.text }]}>
              {t('report.urlLabel')}
            </Text>
            <TextInput
              value={suspiciousUrl}
              onChangeText={setSuspiciousUrl}
              placeholder={t('report.urlPlaceholder')}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.text }]}>
              {t('report.notesLabel')}
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder={t('report.notesPlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.notesInput,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            {/* Privacy Explanation Box */}
            <View
              style={[
                styles.privacyNote,
                { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}44` },
              ]}
            >
              <Ionicons name="lock-closed-outline" size={17} color={colors.primary} />
              <Text style={[styles.privacyText, { color: colors.textSecondary }]}>
                {t('report.privacyNotice')}
              </Text>
            </View>

            <PrimaryButton
              title={submitting ? t('report.submittingBtn') : t('report.submitBtn')}
              icon="flag-outline"
              disabled={submitting}
              onPress={handleSubmit}
            />
          </View>

          {/* Recent Submission Status */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('report.statusSection')} ({submissions.length})
          </Text>
          {submissions.length === 0 ? (
            <View
              style={[
                styles.emptyStatus,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.emptyStatusText, { color: colors.textSecondary }]}>
                {t('report.emptyStatus')}
              </Text>
            </View>
          ) : (
            submissions.map((item) => (
              <View
                key={String(item._id)}
                style={[
                  styles.statusCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.statusTop}>
                  <Text style={[styles.statusTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={[styles.statusCat, { color: colors.primary }]}>
                    {item.category}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: colors.warningBg }]}>
                  <Text style={[styles.statusPillText, { color: colors.warning }]}>
                    {item.submissionStatus || 'Pending Review (Unverified)'}
                  </Text>
                </View>
              </View>
            ))
          )}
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
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: SPACING.xs + 2,
    marginTop: SPACING.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.xs,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  input: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 10,
    fontSize: 14,
  },
  multiline: {
    minHeight: 92,
  },
  notesInput: {
    minHeight: 70,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginVertical: SPACING.md,
  },
  privacyText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  emptyStatus: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  emptyStatusText: {
    fontSize: 13,
  },
  statusCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.xs + 2,
  },
  statusTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
    paddingRight: 8,
  },
  statusCat: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusPill: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
