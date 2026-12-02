import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import { useApp } from '../context/AppContext';
import {
  getExpoNotificationSupportStatus,
  getNotificationCategoryLabel,
  NOTIFICATION_CATEGORIES,
} from '../services/notifications';
import { RADIUS, SPACING } from '../constants/theme';

export default function NotificationsScreen() {
  const {
    colors,
    prefs,
    notifications,
    unreadCount,
    syncNotificationCenter,
    markNotificationsRead,
    clearAllNotifications,
    t,
  } = useApp();

  const catLabels = {
    all: t('notifications.catAll'),
    scam_alert: t('notifications.catScamAlert'),
    safety_update: t('notifications.catSafetyUpdate'),
    report_status: t('notifications.catReportStatus'),
    announcement: t('notifications.catAnnouncement'),
  };

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const supportStatus = useMemo(() => getExpoNotificationSupportStatus(), []);

  const filteredNotifications = useMemo(() => {
    if (selectedCategory === 'all') return notifications;
    return notifications.filter(
      (n) => (n.category || 'safety_update') === selectedCategory
    );
  }, [notifications, selectedCategory]);

  async function handleSync() {
    setSyncing(true);
    setSyncMessage('');
    const addedCount = await syncNotificationCenter();
    setSyncing(false);
    setSyncMessage(
      addedCount > 0
        ? `Added ${addedCount} genuine update${addedCount > 1 ? 's' : ''}.`
        : 'All alerts and report statuses are up to date.'
    );
  }

  return (
    <ScreenContainer>
      <AppHeader
        title={t('notifications.title')}
        subtitle={`${unreadCount} ${t('notifications.unreadSuffix')}`}
        rightAction={
          notifications.length > 0 ? (
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={markNotificationsRead}
                style={[styles.smallBtn, { backgroundColor: colors.primarySoft }]}
              >
                <Text style={[styles.smallBtnText, { color: colors.primary }]}>
                  {t('notifications.readAll')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={clearAllNotifications}
                style={[styles.smallBtn, { backgroundColor: colors.dangerBg }]}
              >
                <Text style={[styles.smallBtnText, { color: colors.danger }]}>
                  {t('notifications.clear')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : undefined
        }
      />

      {/* Category Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterRow}
        contentContainerStyle={styles.filterContent}
      >
        {NOTIFICATION_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setSelectedCategory(cat.id)}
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
                {catLabels[cat.id] || cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredNotifications}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View
            style={[
              styles.statusCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.statusTop}>
              <View style={styles.statusLeft}>
                <Ionicons
                  name={
                    prefs.notificationsEnabled === false
                      ? 'notifications-off-outline'
                      : 'notifications-outline'
                  }
                  size={18}
                  color={
                    prefs.notificationsEnabled === false ? colors.warning : colors.primary
                  }
                />
                <Text style={[styles.statusTitle, { color: colors.text }]}>
                  {prefs.notificationsEnabled === false
                    ? t('notifications.statusPaused')
                    : t('notifications.statusActive')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleSync}
                disabled={syncing}
                style={[styles.syncBtn, { backgroundColor: colors.primarySoft }]}
              >
                <Ionicons name="refresh-outline" size={14} color={colors.primary} />
                <Text style={[styles.syncBtnText, { color: colors.primary }]}>
                  {syncing ? t('notifications.checking') : t('notifications.checkUpdates')}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.statusDesc, { color: colors.textSecondary }]}>
              {supportStatus.reason}
            </Text>
            {syncMessage ? (
              <Text style={[styles.syncNote, { color: colors.safe }]}>{syncMessage}</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="notifications-off-outline" size={38} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('notifications.emptyTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>
              {t('notifications.emptyBody')}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const accent =
            item.severity === 'danger'
              ? colors.danger
              : item.severity === 'warning'
              ? colors.warning
              : colors.primary;

          return (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: item.read ? colors.border : `${accent}66`,
                },
              ]}
            >
              <View style={styles.rowTop}>
                <View style={[styles.iconBox, { backgroundColor: `${accent}20` }]}>
                  <Ionicons
                    name={
                      item.severity === 'danger'
                        ? 'alert-circle-outline'
                        : item.severity === 'warning'
                        ? 'warning-outline'
                        : 'shield-checkmark-outline'
                    }
                    size={18}
                    color={accent}
                  />
                </View>
                <View style={styles.body}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.title, { color: colors.text }]}>
                      {item.title}
                    </Text>
                    {!item.read ? (
                      <View style={[styles.unreadDot, { backgroundColor: accent }]} />
                    ) : null}
                  </View>
                  <View style={styles.metaRow}>
                    <View
                      style={[
                        styles.catBadge,
                        { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.catBadgeText, { color: accent }]}>
                        {catLabels[item.category || 'safety_update'] ||
                          getNotificationCategoryLabel(item.category)}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.desc, { color: colors.textSecondary }]}>
                    {item.body}
                  </Text>
                  <Text style={[styles.time, { color: colors.textMuted }]}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    gap: 6,
  },
  smallBtn: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smallBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  filterRow: {
    maxHeight: 42,
    marginBottom: SPACING.xs + 2,
  },
  filterContent: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  statusCard: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  statusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 8,
  },
  statusTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginLeft: 6,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  syncBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  statusDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  syncNote: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  body: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 14.5,
    fontWeight: '700',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  metaRow: {
    flexDirection: 'row',
    marginTop: 4,
    marginBottom: 4,
  },
  catBadge: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  catBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  desc: {
    fontSize: 13,
    lineHeight: 18,
  },
  time: {
    fontSize: 11,
    marginTop: 5,
  },
  emptyCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: SPACING.sm,
  },
  emptyBody: {
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 6,
  },
});
