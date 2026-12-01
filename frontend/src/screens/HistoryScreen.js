import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import {
  clearHistory,
  deleteHistoryItem,
  getHistory,
} from '../services/storage';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

function getSeverityColors(severity) {
  if (severity === 'danger') {
    return { color: COLORS.danger, bg: COLORS.dangerBg, icon: 'alert-circle' };
  }
  if (severity === 'warning') {
    return { color: COLORS.warning, bg: COLORS.warningBg, icon: 'warning' };
  }
  return { color: COLORS.safe, bg: COLORS.safeBg, icon: 'shield-checkmark' };
}

function formatDate(isoString) {
  try {
    const date = new Date(isoString);
    return date.toLocaleString(undefined, {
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
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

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
          },
        },
      ]
    );
  }

  function renderHistoryCard({ item }) {
    const { analysis, inputText, source, createdAt, id } = item;
    const badge = getSeverityColors(analysis?.severity);

    return (
      <TouchableOpacity
        activeOpacity={0.82}
        style={styles.card}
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
              {analysis?.verdict || 'Checked'}
            </Text>
          </View>

          <View style={styles.rightMeta}>
            <Text style={[styles.scorePill, { color: badge.color }]}>
              {analysis?.score ?? 0}/100
            </Text>
            <TouchableOpacity
              onPress={() => handleDeleteOne(id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.deleteBtn}
            >
              <Ionicons name="trash-outline" size={17} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.previewText} numberOfLines={2}>
          {inputText}
        </Text>

        <View style={styles.cardFooter}>
          <Text style={styles.dateText}>{formatDate(createdAt)}</Text>
          <View style={styles.openLink}>
            <Text style={styles.openText}>View Report</Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={TYPOGRAPHY.title}>Scan History</Text>
          <Text style={TYPOGRAPHY.caption}>
            Stored locally on your device ({items.length})
          </Text>
        </View>

        {items.length > 0 ? (
          <TouchableOpacity onPress={handleClearAll} style={styles.clearAllBtn}>
            <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
            <Text style={styles.clearAllText}>Clear All</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {!loading && items.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconBox}>
            <Ionicons name="time-outline" size={38} color={COLORS.primary} />
          </View>
          <Text style={[TYPOGRAPHY.subtitle, styles.emptyTitle]}>
            No Saved Checks Yet
          </Text>
          <Text style={[TYPOGRAPHY.body, styles.emptyBody]}>
            Messages and links you analyze will appear here so you can review or remove them anytime.
          </Text>
          <TouchableOpacity
            style={styles.goHomeBtn}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.goHomeText}>Check a Message</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderHistoryCard}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  clearAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearAllText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  listContent: {
    paddingBottom: SPACING.xl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scorePill: {
    fontSize: 12,
    fontWeight: '800',
    marginRight: SPACING.sm,
  },
  deleteBtn: {
    padding: 4,
  },
  previewText: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.text,
    marginBottom: SPACING.sm + 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
    borderTopColor: 'rgba(34, 53, 97, 0.65)',
  },
  dateText: {
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  openLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  openText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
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
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    marginBottom: 6,
  },
  emptyBody: {
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  goHomeBtn: {
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
  },
  goHomeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
