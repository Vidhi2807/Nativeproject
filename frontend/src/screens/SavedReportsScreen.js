import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

export default function SavedReportsScreen({ navigation }) {
  const { colors, savedReports, toggleSaveReport, t, localizeResult } = useApp();

  return (
    <ScreenContainer>
      <AppHeader
        title={t('saved.title')}
        subtitle={`${t('saved.subtitlePrefix')} (${savedReports.length})`}
      />

      <FlatList
        data={savedReports}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="bookmark-outline" size={38} color={colors.primary} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('saved.emptyTitle')}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.textSecondary }]}>
              {t('saved.emptyBody')}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const localized = localizeResult(item.analysis);
          const sev = localized?.severity;
          const color =
            sev === 'danger'
              ? colors.danger
              : sev === 'warning'
              ? colors.warning
              : colors.safe;

          return (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() =>
                navigation.navigate('Result', {
                  inputText: item.inputText,
                  analysis: item.analysis,
                  source: item.source,
                  fromHistory: true,
                })
              }
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.topRow}>
                <Text style={[styles.verdict, { color }]}>
                  {localized?.verdict} ({localized?.score ?? 0}/100)
                </Text>
                <TouchableOpacity onPress={() => toggleSaveReport(item)}>
                  <Ionicons name="bookmark" size={20} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.preview, { color: colors.text }]} numberOfLines={2}>
                {item.inputText}
              </Text>
              <Text style={[styles.dateText, { color: colors.textMuted }]}>
                {t('saved.savedPrefix')} {new Date(item.savedAt).toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  verdict: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  preview: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6,
  },
  dateText: {
    fontSize: 11.5,
  },
  emptyCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    marginTop: SPACING.md,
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
  },
});
