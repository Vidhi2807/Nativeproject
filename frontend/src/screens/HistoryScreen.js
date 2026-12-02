import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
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
import {
  clearHistory,
  deleteHistoryItem,
  getHistory,
} from '../services/storage';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const TYPE_FILTERS = [
  { id: 'all', labelKey: 'history.allTypes' },
  { id: 'message', labelKey: 'history.messages' },
  { id: 'link', labelKey: 'history.links' },
];

const RISK_FILTERS = [
  { id: 'all', labelKey: 'history.allRisk' },
  { id: 'danger', labelKey: 'history.likelyScam' },
  { id: 'warning', labelKey: 'history.suspicious' },
  { id: 'safe', labelKey: 'history.noRedFlags' },
];

function getSeverityColors(severity, colors) {
  if (severity === 'danger') {
    return { color: colors.danger, bg: colors.dangerBg, icon: 'alert-circle' };
  }
  if (severity === 'warning') {
    return { color: colors.warning, bg: colors.warningBg, icon: 'warning' };
  }
  return { color: colors.safe, bg: colors.safeBg, icon: 'shield-checkmark' };
}

function formatDate(isoString) {
  try {
    const date = new Date(isoString);
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function HistoryScreen({ navigation }) {
  const { colors, refreshDashboardData, t, localizeResult } = useApp();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');

  const loadItems = useCallback(async () => {
    setLoading(true);
    const data = await getHistory();
    setItems(data);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [loadItems])
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const mode = item.analysis?.mode === 'link' ? 'link' : 'message';
      const sev = item.analysis?.severity || 'safe';

      if (typeFilter !== 'all' && mode !== typeFilter) return false;
      if (riskFilter !== 'all' && sev !== riskFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const textMatch = (item.inputText || '').toLowerCase().includes(q);
        const verdictMatch = (item.analysis?.verdict || '').toLowerCase().includes(q);
        if (!textMatch && !verdictMatch) return false;
      }

      return true;
    });
  }, [items, typeFilter, riskFilter, searchQuery]);

  function handleDeleteOne(id) {
    Alert.alert('Delete Scan', 'Remove this check from your device history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = await deleteHistoryItem(id);
          if (updated) {
            setItems(updated);
            refreshDashboardData();
          }
        },
      },
    ]);
  }

  function handleClearAll() {
    Alert.alert(
      'Clear All History',
      'Delete every saved scan from this device? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await clearHistory();
            setItems([]);
            refreshDashboardData();
          },
        },
      ]
    );
  }

  function renderHistoryCard({ item }) {
    const { analysis, inputText, source, createdAt, id } = item;
    const loc = localizeResult(analysis);
    const badge = getSeverityColors(loc?.severity, colors);
    const modeLabel = loc?.mode === 'link' ? t('history.links') : t('history.messages');

    return (
      <TouchableOpacity
        activeOpacity={0.82}
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        onPress={() =>
          navigation.navigate('Result', {
            inputText,
            analysis,
            source,
            fromHistory: true,
          })
        }
      >
        <View style={styles.cardTopRow}>
          <View style={[styles.verdictBadge, { backgroundColor: badge.bg }]}>
            <Ionicons name={badge.icon} size={14} color={badge.color} />
            <Text style={[styles.verdictText, { color: badge.color }]}>
              {loc?.verdict || 'Checked'}
            </Text>
          </View>

          <View style={styles.rightMeta}>
            <View
              style={[
                styles.modeChip,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.modeChipText, { color: colors.textSecondary }]}>
                {modeLabel}
              </Text>
            </View>
            <Text style={[styles.scorePill, { color: badge.color }]}>
              {loc?.score ?? 0}/100
            </Text>
            <TouchableOpacity
              onPress={() => handleDeleteOne(id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.deleteBtn}
            >
              <Ionicons name="trash-outline" size={17} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.previewText, { color: colors.text }]} numberOfLines={2}>
          {inputText}
        </Text>

        <View style={[styles.cardFooter, { borderTopColor: colors.border }]}>
          <Text style={[styles.dateText, { color: colors.textMuted }]}>
            {formatDate(createdAt)}
          </Text>
          <View style={styles.openLink}>
            <Text style={[styles.openText, { color: colors.primary }]}>
              {t('common.openReport')}
            </Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <ScreenContainer>
      <AppHeader
        title={t('history.title')}
        subtitle={`${filteredItems.length} / ${items.length}`}
        rightAction={
          items.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearAll}
              style={[
                styles.clearAllBtn,
                { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` },
              ]}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
              <Text style={[styles.clearAllText, { color: colors.danger }]}>
                {t('common.clearAll')}
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {items.length > 0 ? (
        <View style={styles.filtersContainer}>
          {/* Search Input */}
          <View
            style={[
              styles.searchBox,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={17} color={colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('history.searchPlaceholder')}
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Type & Risk Level Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {TYPE_FILTERS.map((f) => {
              const active = typeFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => setTypeFilter(f.id)}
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
                    {t(f.labelKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <View style={[styles.chipDivider, { backgroundColor: colors.border }]} />

            {RISK_FILTERS.map((f) => {
              const active = riskFilter === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => setRiskFilter(f.id)}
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
                    {t(f.labelKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {!loading && items.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={[styles.emptyIconBox, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="time-outline" size={38} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {t('history.emptyTitle')}
          </Text>
          <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>
            {t('history.emptyBody')}
          </Text>
          <TouchableOpacity
            style={[styles.goHomeBtn, { backgroundColor: colors.primaryDark }]}
            onPress={() => navigation.navigate('ScanMessage')}
          >
            <Text style={styles.goHomeText}>{t('history.checkMessageBtn')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderHistoryCard}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.noMatchBox}>
              <Text style={[styles.noMatchText, { color: colors.textSecondary }]}>
                No scans match your current search or filter.
              </Text>
            </View>
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  clearAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  clearAllText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 4,
  },
  filtersContainer: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 8,
    marginBottom: SPACING.xs + 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13.5,
  },
  chipsScroll: {
    alignItems: 'center',
    paddingVertical: 2,
    gap: 6,
  },
  filterChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chipDivider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },
  listContent: {
    paddingBottom: SPACING.xl,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  verdictBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  verdictText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginLeft: 5,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modeChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginRight: 6,
  },
  modeChipText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  scorePill: {
    fontSize: 12,
    fontWeight: '800',
    marginRight: SPACING.xs + 2,
  },
  deleteBtn: {
    padding: 4,
  },
  previewText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: SPACING.sm + 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
  },
  dateText: {
    fontSize: 11.5,
  },
  openLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  openText: {
    fontSize: 12,
    fontWeight: '700',
    marginRight: 2,
  },
  emptyCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptyBody: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  goHomeBtn: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  goHomeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  noMatchBox: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
  noMatchText: {
    fontSize: 13.5,
  },
});
