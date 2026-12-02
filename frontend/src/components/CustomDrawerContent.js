import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING } from '../constants/theme';
import { useApp } from '../context/AppContext';

const DRAWER_SECTIONS = [
  {
    titleKey: 'nav.secCore',
    items: [
      { route: 'HomeDashboard', labelKey: 'nav.homeDashboard', icon: 'home-outline' },
      { route: 'ScanMessage', labelKey: 'nav.scanMessage', icon: 'chatbox-ellipses-outline' },
      { route: 'ScanLink', labelKey: 'nav.scanLink', icon: 'link-outline' },
      { route: 'VoiceAssistant', labelKey: 'nav.voiceAssistant', icon: 'mic-outline' },
      { route: 'ScanHistory', labelKey: 'nav.scanHistory', icon: 'time-outline' },
      { route: 'SavedReports', labelKey: 'nav.savedReports', icon: 'bookmark-outline' },
    ],
  },
  {
    titleKey: 'nav.secCommunity',
    items: [
      { route: 'ReportScam', labelKey: 'nav.reportScam', icon: 'flag-outline' },
      { route: 'CommunityReports', labelKey: 'nav.communityReports', icon: 'people-outline' },
      { route: 'SafetyCenter', labelKey: 'nav.safetyCenter', icon: 'shield-checkmark-outline' },
      { route: 'LearnScams', labelKey: 'nav.learnScams', icon: 'book-outline' },
      { route: 'Notifications', labelKey: 'nav.notifications', icon: 'notifications-outline', showUnread: true },
    ],
  },
  {
    titleKey: 'nav.secAccount',
    items: [
      { route: 'Account', labelKey: 'nav.account', icon: 'person-circle-outline' },
      { route: 'SettingsDrawer', labelKey: 'nav.settings', icon: 'settings-outline' },
      { route: 'Feedback', labelKey: 'nav.feedback', icon: 'star-outline' },
      { route: 'HelpSupport', labelKey: 'nav.help', icon: 'help-circle-outline' },
      { route: 'About', labelKey: 'nav.about', icon: 'information-circle-outline' },
    ],
  },
];

function getInitials(name) {
  if (!name) return 'G';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function CustomDrawerContent(props) {
  const { state, navigation } = props;
  const { colors, user, logoutUser, unreadCount, t } = useApp();
  const activeRoute = state.routeNames[state.index];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top ScamCheck Logo Banner */}
        <LinearGradient
          colors={[colors.surfaceAlt, colors.surface]}
          style={[styles.brandBanner, { borderColor: colors.border }]}
        >
          <View style={styles.brandRow}>
            <LinearGradient
              colors={[colors.primary, colors.accent]}
              style={styles.logoBadge}
            >
              <Ionicons name="shield-checkmark" size={24} color="#FFFFFF" />
            </LinearGradient>
            <View style={styles.brandText}>
              <Text style={[styles.appName, { color: colors.text }]}>{t('appName')}</Text>
              <Text style={[styles.tagline, { color: colors.primary }]}>
                {t('tagline')}
              </Text>
            </View>
          </View>

          {/* User Profile Card */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Account')}
            style={[
              styles.profileCard,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
          >
            <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.avatarText, { color: colors.primary }]}>
                {user ? getInitials(user.name) : 'GU'}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: colors.text }]} numberOfLines={1}>
                {user ? user.name : t('common.guestUser')}
              </Text>
              <Text style={[styles.profileSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {user ? user.email : t('nav.signInPrompt')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        </LinearGradient>

        {/* Menu Sections */}
        {DRAWER_SECTIONS.map((section) => (
          <View key={section.titleKey} style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
              {t(section.titleKey)}
            </Text>

            {section.items.map((item) => {
              const isActive = activeRoute === item.route;
              return (
                <TouchableOpacity
                  key={item.route}
                  activeOpacity={0.78}
                  onPress={() => navigation.navigate(item.route)}
                  style={[
                    styles.menuItem,
                    isActive && {
                      backgroundColor: colors.primarySoft,
                      borderColor: `${colors.primary}55`,
                    },
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={isActive ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.menuLabel,
                      { color: isActive ? colors.primary : colors.text },
                      isActive && styles.menuLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {t(item.labelKey)}
                  </Text>

                  {item.showUnread && unreadCount > 0 ? (
                    <View style={[styles.unreadPill, { backgroundColor: colors.danger }]}>
                      <Text style={styles.unreadText}>{unreadCount}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </DrawerContentScrollView>

      {/* Footer Logout / Version */}
      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
        {user ? (
          <TouchableOpacity
            onPress={() => {
              logoutUser();
              navigation.closeDrawer();
            }}
            style={[styles.logoutBtn, { backgroundColor: colors.dangerBg }]}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={[styles.logoutText, { color: colors.danger }]}>
              {t('nav.logout')}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={() => navigation.navigate('Account')}
            style={[styles.logoutBtn, { backgroundColor: colors.primarySoft }]}
          >
            <Ionicons name="log-in-outline" size={18} color={colors.primary} />
            <Text style={[styles.logoutText, { color: colors.primary }]}>
              {t('nav.signInPrompt')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: SPACING.md,
    paddingHorizontal: SPACING.sm + 2,
    paddingBottom: SPACING.lg,
  },
  brandBanner: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    marginLeft: SPACING.sm + 2,
  },
  appName: {
    fontSize: 19,
    fontWeight: '800',
  },
  tagline: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  profileName: {
    fontSize: 14,
    fontWeight: '700',
  },
  profileSub: {
    fontSize: 11,
    marginTop: 1,
  },
  sectionBlock: {
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginLeft: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: SPACING.sm + 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 2,
  },
  menuLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    marginLeft: SPACING.sm + 2,
  },
  menuLabelActive: {
    fontWeight: '700',
  },
  unreadPill: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  footer: {
    padding: SPACING.md,
    borderTopWidth: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
});
