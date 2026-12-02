import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../i18n';
import { RADIUS, SPACING } from '../constants/theme';

/**
 * Prominent Dashboard language selector with bottom-sheet Modal showing all 5 languages
 * in both native script and English. Automatically syncs with AppContext & SettingsScreen.
 */
export function DashboardLanguageSwitcher() {
  const { colors, language, setLanguage, t } = useApp();
  const [visible, setVisible] = useState(false);

  const activeLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
  const activeDisplay =
    activeLang.englishName && activeLang.englishName !== activeLang.nativeLabel
      ? `${activeLang.nativeLabel} • ${activeLang.englishName}`
      : activeLang.nativeLabel;

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setVisible(true)}
        style={[
          styles.languageBar,
          {
            backgroundColor: colors.surface,
            borderColor: `${colors.primary}66`,
          },
        ]}
      >
        <View style={styles.barLeft}>
          <View style={[styles.globeBox, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="globe-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.barText}>
            <Text style={[styles.barLabel, { color: colors.textMuted }]}>
              {t('dashboard.languageBarLabel')}
            </Text>
            <Text style={[styles.barValue, { color: colors.text }]} numberOfLines={1}>
              {activeDisplay}
            </Text>
          </View>
        </View>
        <View style={[styles.changePill, { backgroundColor: colors.primarySoft }]}>
          <Text style={[styles.changeText, { color: colors.primary }]}>
            {t('dashboard.changeLanguage')}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.primary} />
        </View>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setVisible(false)}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={[styles.globeBox, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="language-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.modalTitleGroup}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    {t('dashboard.chooseLanguageTitle')}
                  </Text>
                  <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
                    {t('dashboard.chooseLanguageSub')}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setVisible(false)}
                style={[styles.closeBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.langList}>
              {LANGUAGES.map((lang) => {
                const selected = language === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    activeOpacity={0.82}
                    onPress={async () => {
                      await setLanguage(lang.code);
                      setVisible(false);
                    }}
                    style={[
                      styles.optionRow,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceAlt,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View>
                      <Text
                        style={[
                          styles.nativeText,
                          { color: selected ? colors.primary : colors.text },
                        ]}
                      >
                        {lang.nativeLabel}
                      </Text>
                      <Text style={[styles.englishText, { color: colors.textSecondary }]}>
                        {lang.englishName}
                      </Text>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={selected ? colors.primary : colors.textMuted}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/**
 * Compact 5-language wrap grid used on SettingsScreen.
 */
export function LanguageChipGrid() {
  const { colors, language, setLanguage } = useApp();

  return (
    <View style={styles.chipsGrid}>
      {LANGUAGES.map((lang) => {
        const active = language === lang.code;
        return (
          <TouchableOpacity
            key={lang.code}
            onPress={() => setLanguage(lang.code)}
            style={[
              styles.gridChip,
              {
                backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                borderColor: active ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.gridNative,
                { color: active ? colors.primary : colors.textSecondary },
              ]}
            >
              {lang.nativeLabel}
            </Text>
            {lang.englishName !== lang.nativeLabel ? (
              <Text
                style={[
                  styles.gridEnglish,
                  { color: active ? colors.primary : colors.textMuted },
                ]}
              >
                {lang.englishName}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  languageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  barLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.sm,
  },
  globeBox: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  barText: {
    flex: 1,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  barValue: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 1,
  },
  changePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
    gap: 4,
  },
  changeText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'flex-end',
    padding: SPACING.md,
  },
  sheet: {
    borderRadius: RADIUS.xl || RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.sm,
  },
  modalTitleGroup: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langList: {
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
  },
  nativeText: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  englishText: {
    fontSize: 12,
    marginTop: 1,
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridChip: {
    minWidth: '30%',
    flexGrow: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  gridNative: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  gridEnglish: {
    fontSize: 10.5,
    marginTop: 1,
  },
});
