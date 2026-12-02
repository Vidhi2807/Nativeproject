import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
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
import {
  fetchCommunityReports,
  fetchCommunitySummary,
  flagCommunityReport,
  upvoteCommunityReport,
} from '../services/api';
import { getLocalReports } from '../services/storage';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const FILTERS = ['All', 'SMS', 'WhatsApp', 'Link', 'UPI', 'Call/App'];

export default function CommunityReportsScreen({ navigation }) {
  const { colors, prefs, t } = useApp();
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadReports = useCallback(async () => {
    setRefreshing(true);
    const [remote, remoteSummary, local] = await Promise.all([
      prefs.useBackendApi
        ? fetchCommunityReports(prefs.apiUrl, selectedCategory)
        : Promise.resolve({ ok: false, reports: [] }),
      prefs.useBackendApi
        ? fetchCommunitySummary(prefs.apiUrl)
        : Promise.resolve(null),
      getLocalReports(),
    ]);

    // Merge local-only reports (when submitted offline) without duplicating backend IDs
    const remoteIds = new Set((remote.reports || []).map((r) => String(r._id)));
    const localOnly = local.filter(
      (r) =>
        !remoteIds.has(String(r._id)) &&
        (selectedCategory === 'All' || r.category === selectedCategory)
    );

    setReports([...(remote.reports || []), ...localOnly]);
    setSummary(remoteSummary);
    setRefreshing(false);
  }, [prefs.useBackendApi, prefs.apiUrl, selectedCategory]);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  async function handleUpvote(item) {
    if (String(item._id).startsWith('local-')) {
      setReports((prev) =>
        prev.map((r) => (r._id === item._id ? { ...r, upvotes: (r.upvotes || 0) + 1 } : r))
      );
      return;
    }

    const updated = await upvoteCommunityReport(prefs.apiUrl, item._id);
    if (updated) {
      setReports((prev) => prev.map((r) => (r._id === item._id ? updated : r)));
    }
  }

  function handleFlag(item) {
    Alert.alert(
      'Flag Report for Moderation',
      'Does this report look like spam or inappropriate content?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Flag',
          style: 'destructive',
          onPress: async () => {
            if (String(item._id).startsWith('local-')) {
              setReports((prev) => prev.filter((r) => r._id !== item._id));
              return;
            }
            const updated = await flagCommunityReport(prefs.apiUrl, item._id);
            if (updated?.moderationStatus === 'flagged') {
              setReports((prev) => prev.filter((r) => r._id !== item._id));
              Alert.alert('Hidden for Review', 'This report was flagged for moderation.');
            } else {
              Alert.alert('Flag Recorded', 'Thank you—this report was marked for review.');
            }
          },
        },
      ]
    );
  }

  const visibleReports = reports.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title?.toLowerCase().includes(q) ||
      item.contentPreview?.toLowerCase().includes(q) ||
      item.category?.toLowerCase().includes(q)
    );
  });

  const categoryCounts = summary?.categoryCounts || {};
  const topPatterns = summary?.topPatterns || [];
  const safetyAlerts = summary?.safetyAlerts || [
    'Community-submitted reports are unverified until reviewed—always verify independently.',
  ];

  return (
    <ScreenContainer>
      <AppHeader
        title={t('community.title')}
        subtitle={t('community.subtitle')}
        rightAction={
          <TouchableOpacity
            onPress={() => navigation.navigate('ReportScam')}
            style={[styles.addBtn, { backgroundColor: colors.primarySoft }]}
          >
            <Ionicons name="add" size={18} color={colors.primary} />
            <Text style={[styles.addBtnText, { color: colors.primary }]}>{t('community.reportBtn')}</Text>
          </TouchableOpacity>
        }
      />

      <FlatList
        data={visibleReports}
        keyExtractor={(item) => String(item._id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={loadReports}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            {/* Unverified Disclaimer Banner */}
            <View
              style={[
                styles.unverifiedBanner,
                { backgroundColor: colors.warningBg, borderColor: `${colors.warning}55` },
              ]}
            >
              <Ionicons name="warning-outline" size={18} color={colors.warning} />
              <Text style={[styles.unverifiedText, { color: colors.text }]}>
                {t('community.unverifiedBanner')}
              </Text>
            </View>

            {/* Safety Alerts & Category Counts */}
            <View
              style={[
                styles.insightsCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.insightsTop}>
                <Text style={[styles.insightsTitle, { color: colors.text }]}>
                  {t('community.insightsTitle')}
                </Text>
                <Text style={[styles.countBadge, { color: colors.primary }]}>
                  {summary?.totalSubmissions ?? reports.length} {t('community.totalSuffix')}
                </Text>
              </View>

              {safetyAlerts.slice(0, 2).map((alert) => (
                <Text
                  key={alert}
                  style={[styles.alertLine, { color: colors.textSecondary }]}
                >
                  • {alert}
                </Text>
              ))}

              {Object.keys(categoryCounts).length > 0 ? (
                <View style={styles.miniChipsWrap}>
                  {Object.entries(categoryCounts).map(([cat, count]) => (
                    <View
                      key={cat}
                      style={[
                        styles.miniStatChip,
                        { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.miniStatText, { color: colors.text }]}>
                        {cat}: {count}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {topPatterns.length > 0 ? (
                <View style={styles.patternsBox}>
                  <Text style={[styles.patternsHeading, { color: colors.textMuted }]}>
                    {t('community.flaggedPatterns')}
                  </Text>
                  <View style={styles.miniChipsWrap}>
                    {topPatterns.slice(0, 4).map((item) => (
                      <View
                        key={item.pattern}
                        style={[styles.patternTag, { backgroundColor: colors.dangerBg }]}
                      >
                        <Text style={[styles.patternTagText, { color: colors.danger }]}>
                          {item.pattern} ({item.count}x)
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>

            {/* Search Box */}
            <View
              style={[
                styles.searchBox,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('community.searchPlaceholder')}
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
            </View>

            {/* Category Chips */}
            <View style={styles.filtersRow}>
              {FILTERS.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        { color: active ? colors.primary : colors.textSecondary },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="people-outline" size={38} color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('community.emptyTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>
              {t('community.emptyBody')}
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('ReportScam')}
              style={[styles.reportCta, { backgroundColor: colors.primaryDark }]}
            >
              <Text style={styles.reportCtaText}>{t('report.title')}</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.reportCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cardTop}>
              <View style={styles.badgesLeft}>
                <View style={[styles.catBadge, { backgroundColor: colors.dangerBg }]}>
                  <Text style={[styles.catText, { color: colors.danger }]}>
                    {item.category}
                  </Text>
                </View>
                <View style={[styles.unverifiedPill, { backgroundColor: colors.warningBg }]}>
                  <Text style={[styles.unverifiedPillText, { color: colors.warning }]}>
                    {t('community.unverifiedBadge')}
                  </Text>
                </View>
                {(item.reportCount || 1) > 1 ? (
                  <View style={[styles.dupPill, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.dupPillText, { color: colors.primary }]}>
                      Reported {item.reportCount}x
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.dateText, { color: colors.textMuted }]}>
                {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>

            <Text style={[styles.reportTitle, { color: colors.text }]}>{item.title}</Text>
            <View
              style={[
                styles.previewBox,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.previewText, { color: colors.textSecondary }]} numberOfLines={3}>
                {item.contentPreview}
              </Text>
              {item.urlPreview ? (
                <Text style={[styles.urlPreviewText, { color: colors.primary }]} numberOfLines={1}>
                  URL: {item.urlPreview}
                </Text>
              ) : null}
            </View>

            {item.notes ? (
              <Text style={[styles.notesText, { color: colors.textSecondary }]}>
                Note: {item.notes}
              </Text>
            ) : null}

            <View style={styles.cardBottom}>
              <Text style={[styles.reporterText, { color: colors.textMuted }]}>
                By {item.reporterName || 'Anonymous User'}
              </Text>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  onPress={() => handleUpvote(item)}
                  style={[
                    styles.upvoteBtn,
                    { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}44` },
                  ]}
                >
                  <Ionicons name="thumbs-up-outline" size={14} color={colors.primary} />
                  <Text style={[styles.upvoteText, { color: colors.primary }]}>
                    {t('community.upvote')} ({item.upvotes || 0})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleFlag(item)}
                  style={[styles.flagBtn, { borderColor: colors.border }]}
                >
                  <Ionicons name="flag-outline" size={14} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  addBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    marginLeft: 3,
  },
  listContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  unverifiedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.sm + 2,
  },
  unverifiedText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12,
    lineHeight: 17,
  },
  insightsCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  insightsTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  insightsTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  countBadge: {
    fontSize: 12,
    fontWeight: '800',
  },
  alertLine: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 3,
  },
  miniChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  miniStatChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  miniStatText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  patternsBox: {
    marginTop: 8,
  },
  patternsHeading: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  patternTag: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  patternTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 8,
    marginBottom: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.md,
  },
  filterChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  reportCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  badgesLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  catBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  catText: {
    fontSize: 11,
    fontWeight: '700',
  },
  unverifiedPill: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  unverifiedPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dupPill: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dupPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 11.5,
  },
  reportTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    marginBottom: 8,
  },
  previewBox: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.sm,
    marginBottom: 8,
  },
  previewText: {
    fontSize: 13,
    lineHeight: 18,
  },
  urlPreviewText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  notesText: {
    fontSize: 12.5,
    marginBottom: 8,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reporterText: {
    fontSize: 11.5,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  upvoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  upvoteText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  flagBtn: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    padding: 6,
  },
  emptyCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: SPACING.sm,
  },
  emptyBody: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: SPACING.md,
  },
  reportCta: {
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 11,
  },
  reportCtaText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
