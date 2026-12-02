import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const ARTICLES = [
  {
    id: 'art-otp',
    icon: 'key-outline',
    colorKey: 'danger',
    title: 'How OTP Social Engineering Works',
    readTime: '2 min read',
    summary:
      'Scammers rarely "hack" your phone directly—they use fear or false promises to convince you to read out your own OTP.',
    example: '"Sir, your parcel is stuck. Share the 6-digit confirmation OTP we just sent to verify delivery."',
    patterns: [
      'Uses urgent deadlines ("within 5 minutes").',
      'Claims the OTP is only for cancelling or verifying—actually authorizes a debit or login.',
    ],
  },
  {
    id: 'art-upi',
    icon: 'wallet-outline',
    colorKey: 'warning',
    title: 'Why You Never Enter UPI PIN to Receive Money',
    readTime: '2 min read',
    summary:
      'In UPI apps, receiving money happens automatically. Typing your UPI PIN or scanning a QR code ONLY authorizes sending money out.',
    example: '"Scan this QR code and enter your UPI PIN to receive Rs 2,500 OLX advance."',
    patterns: [
      'Collect requests labeled as "Refund" or "Prize Received".',
      'Fake QR codes sent on WhatsApp claiming instant cashback.',
    ],
  },
  {
    id: 'art-phish',
    icon: 'link-outline',
    colorKey: 'primary',
    title: 'Spotting Lookalike Phishing Links',
    readTime: '3 min read',
    summary:
      'Attackers register domains that look almost identical to banks or courier companies—and many of them still have the HTTPS padlock.',
    example: '"Your bank KYC is pending. Update immediately: http://sbi-kyc-help.xyz/login"',
    patterns: [
      'Extra words like "-verify", "-kyc", or "-support" added to a brand name.',
      'Swapped digits like "paypa1" or "amaz0n", or shortened links hiding the domain.',
    ],
  },
  {
    id: 'art-apk',
    icon: 'download-outline',
    colorKey: 'danger',
    title: 'Dangers of ".apk" Files & Remote Screen Apps',
    readTime: '2 min read',
    summary:
      'Installing apps sent as ".apk" files on WhatsApp can silently read your SMS OTPs and capture banking screens.',
    example: '"Install customer-support.apk from this link so our team can fix your account."',
    patterns: [
      'Direct .apk download links outside Google Play Store.',
      'Fake support agents asking you to install AnyDesk or TeamViewer.',
    ],
  },
  {
    id: 'art-job',
    icon: 'briefcase-outline',
    colorKey: 'warning',
    title: 'Part-Time Task & Prepaid Job Traps',
    readTime: '2 min read',
    summary:
      'Fraudsters pay a tiny amount for 1–2 initial tasks, then demand large deposits to unlock "VIP tasks" that never pay back.',
    example: '"Earn Rs 5,000 daily by rating hotels on Telegram. Deposit Rs 2,000 for VIP batch."',
    patterns: [
      'Guaranteed high income with zero skills or interview.',
      'Asking applicants to send money first to unlock earnings.',
    ],
  },
];

const QUIZ_QUESTIONS = [
  {
    id: 'q1',
    question: 'A buyer on a marketplace sends a QR code and asks you to scan it and enter your UPI PIN to receive Rs 3,000. What happens if you enter your PIN?',
    options: [
      'Money is credited to your bank account',
      'Money is debited FROM your bank account',
      'Nothing happens until the bank approves',
    ],
    correctIndex: 1,
    explanation: 'Entering your UPI PIN always authorizes an outgoing payment—never an incoming receipt.',
  },
  {
    id: 'q2',
    question: 'A website link starts with "https://" and shows a padlock icon. Does that prove the website is legitimate?',
    options: [
      'Yes, HTTPS means the website is verified safe',
      'No, HTTPS only encrypts traffic—phishing sites also use HTTPS',
      'Only if it ends with .xyz',
    ],
    correctIndex: 1,
    explanation: 'HTTPS only encrypts the connection between your phone and the server. Always inspect the actual domain spelling.',
  },
  {
    id: 'q3',
    question: 'Which official helpline number in India should you call immediately if money has been stolen through cyber fraud?',
    options: ['1930', '1000', '9999'],
    correctIndex: 0,
    explanation: 'Dial 1930 (24x7 National Cybercrime Helpline) and report at cybercrime.gov.in as fast as possible.',
  },
  {
    id: 'q4',
    question: 'Someone claiming to be bank support sends "bank-update.apk" on WhatsApp and asks you to install it. What should you do?',
    options: [
      'Install it quickly so the account is not blocked',
      'Do not install it, block the sender, and check your official bank app',
      'Forward it to friends to test it first',
    ],
    correctIndex: 1,
    explanation: 'Unknown APK files outside official app stores can steal SMS OTPs and banking credentials.',
  },
  {
    id: 'q5',
    question: 'You receive a suspicious scam SMS or call, but did NOT lose any money. Which official Indian portal lets you report it?',
    options: [
      'Sanchar Saathi (Chakshu portal)',
      'Any random WhatsApp group',
      'Nowhere—only money loss can be reported',
    ],
    correctIndex: 0,
    explanation: 'Sanchar Saathi’s Chakshu facility (sancharsaathi.gov.in) lets citizens report suspected fraud calls, SMS, and WhatsApp messages even without financial loss.',
  },
];

const CYBER_TIPS = [
  {
    icon: 'lock-closed-outline',
    title: 'Enable Two-Factor Authentication (2FA)',
    text: 'Turn on Two-Step Verification on WhatsApp, Gmail, Instagram, and banking apps.',
  },
  {
    icon: 'eye-off-outline',
    title: 'Never Share OTPs, PINs, or CVVs',
    text: 'Banks, RBI, UPI apps, and delivery services never ask for confidential codes over call or chat.',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'Use Official App Stores & Portals',
    text: 'Download apps only from Google Play Store / Apple App Store, and type official bank URLs manually.',
  },
  {
    icon: 'id-card-outline',
    title: 'Protect Aadhaar & PAN Copies',
    text: 'Use Masked Aadhaar when full Aadhaar is not required and never upload ID photos on unverified links.',
  },
  {
    icon: 'call-outline',
    title: 'Verify Urgent Money Requests by Voice',
    text: 'If a friend messages asking for emergency UPI money, call their known phone number first.',
  },
];

export default function LearnScamsScreen() {
  const { colors, t, learnProgress, markArticleRead, markQuizPassed } = useApp();
  const [activeTab, setActiveTab] = useState('articles'); // 'articles' | 'quiz' | 'tips'
  const [expandedArticleId, setExpandedArticleId] = useState('art-otp');

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);

  const readCount = learnProgress.readArticles.length;
  const quizPassedCount = learnProgress.passedQuizzes.length;
  const totalItems = ARTICLES.length + QUIZ_QUESTIONS.length;
  const completedTotal = readCount + quizPassedCount;
  const masteryPercent = Math.round((completedTotal / totalItems) * 100);

  const currentQuestion = QUIZ_QUESTIONS[quizIndex];
  const isAnswered = selectedOption !== null;
  const isCorrect = isAnswered && selectedOption === currentQuestion.correctIndex;

  async function handleSelectOption(optionIdx) {
    if (isAnswered) return;
    setSelectedOption(optionIdx);
    if (optionIdx === currentQuestion.correctIndex) {
      await markQuizPassed(currentQuestion.id);
    }
  }

  function handleNextQuestion() {
    setSelectedOption(null);
    setQuizIndex((prev) => (prev + 1) % QUIZ_QUESTIONS.length);
  }

  return (
    <ScreenContainer>
      <AppHeader title={t('learn.title')} subtitle={t('learn.subtitle')} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Knowledge Progress Card */}
        <View
          style={[
            styles.progressCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.progressTop}>
            <Text style={[styles.progressTitle, { color: colors.text }]}>
              {t('learn.progressTitle')}
            </Text>
            <Text style={[styles.masteryPct, { color: colors.primary }]}>
              {masteryPercent}%
            </Text>
          </View>

          <View style={[styles.progressTrack, { backgroundColor: colors.background }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${masteryPercent}%`, backgroundColor: colors.primary },
              ]}
            />
          </View>

          <View style={styles.progressStats}>
            <Text style={[styles.progressStatText, { color: colors.textSecondary }]}>
              {t('learn.articlesRead')}: {readCount}/{ARTICLES.length}
            </Text>
            <Text style={[styles.progressStatText, { color: colors.textSecondary }]}>
              {t('learn.quizzesPassed')}: {quizPassedCount}/{QUIZ_QUESTIONS.length}
            </Text>
          </View>
        </View>

        {/* Sub-Navigation Tabs */}
        <View
          style={[
            styles.tabBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {[
            { id: 'articles', label: t('learn.tabArticles'), icon: 'book-outline' },
            { id: 'quiz', label: t('learn.tabQuiz'), icon: 'help-buoy-outline' },
            { id: 'tips', label: t('learn.tabTips'), icon: 'bulb-outline' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  styles.tabItem,
                  active && { backgroundColor: colors.primarySoft },
                ]}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* TAB 1: ARTICLES */}
        {activeTab === 'articles' ? (
          <View>
            {ARTICLES.map((article) => {
              const isOpen = expandedArticleId === article.id;
              const isRead = learnProgress.readArticles.includes(article.id);
              const accent = colors[article.colorKey];

              return (
                <View
                  key={article.id}
                  style={[
                    styles.card,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => setExpandedArticleId(isOpen ? null : article.id)}
                    style={styles.headerRow}
                  >
                    <View style={[styles.iconBox, { backgroundColor: `${accent}20` }]}>
                      <Ionicons name={article.icon} size={20} color={accent} />
                    </View>
                    <View style={styles.titleWrap}>
                      <View style={styles.metaRow}>
                        <Text style={[styles.readTime, { color: colors.textMuted }]}>
                          {article.readTime}
                        </Text>
                        {isRead ? (
                          <View style={[styles.donePill, { backgroundColor: colors.safeBg }]}>
                            <Ionicons name="checkmark" size={11} color={colors.safe} />
                            <Text style={[styles.donePillText, { color: colors.safe }]}>
                              {t('learn.completed')}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.title, { color: colors.text }]}>
                        {article.title}
                      </Text>
                    </View>
                    <Ionicons
                      name={isOpen ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>

                  {isOpen ? (
                    <View style={[styles.expandedBody, { borderTopColor: colors.border }]}>
                      <Text style={[styles.summary, { color: colors.textSecondary }]}>
                        {article.summary}
                      </Text>

                      <View
                        style={[
                          styles.exampleBox,
                          { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                        ]}
                      >
                        <Text style={[styles.exampleLabel, { color: accent }]}>
                          Realistic Example Message
                        </Text>
                        <Text style={[styles.exampleText, { color: colors.text }]}>
                          {article.example}
                        </Text>
                      </View>

                      <Text style={[styles.flagsHeading, { color: colors.text }]}>
                        Common Scam Patterns:
                      </Text>
                      {article.patterns.map((pattern) => (
                        <View key={pattern} style={styles.flagRow}>
                          <Ionicons name="alert-circle-outline" size={16} color={accent} />
                          <Text style={[styles.flagText, { color: colors.textSecondary }]}>
                            {pattern}
                          </Text>
                        </View>
                      ))}

                      {!isRead ? (
                        <TouchableOpacity
                          onPress={() => markArticleRead(article.id)}
                          style={[styles.markBtn, { backgroundColor: colors.primaryDark }]}
                        >
                          <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" />
                          <Text style={styles.markBtnText}>{t('learn.markRead')}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        {/* TAB 2: SHORT QUIZ */}
        {activeTab === 'quiz' ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.quizTop}>
              <Text style={[styles.quizCounter, { color: colors.primary }]}>
                Question {quizIndex + 1} of {QUIZ_QUESTIONS.length}
              </Text>
              {learnProgress.passedQuizzes.includes(currentQuestion.id) ? (
                <View style={[styles.donePill, { backgroundColor: colors.safeBg }]}>
                  <Text style={[styles.donePillText, { color: colors.safe }]}>Passed</Text>
                </View>
              ) : null}
            </View>

            <Text style={[styles.quizQuestion, { color: colors.text }]}>
              {currentQuestion.question}
            </Text>

            {currentQuestion.options.map((opt, idx) => {
              const selected = selectedOption === idx;
              const correctOpt = idx === currentQuestion.correctIndex;
              let borderColor = colors.border;
              let bgColor = colors.surfaceAlt;

              if (isAnswered) {
                if (correctOpt) {
                  borderColor = colors.safe;
                  bgColor = colors.safeBg;
                } else if (selected) {
                  borderColor = colors.danger;
                  bgColor = colors.dangerBg;
                }
              }

              return (
                <TouchableOpacity
                  key={opt}
                  disabled={isAnswered}
                  onPress={() => handleSelectOption(idx)}
                  style={[styles.optionBtn, { backgroundColor: bgColor, borderColor }]}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}

            {isAnswered ? (
              <View
                style={[
                  styles.feedbackBox,
                  {
                    backgroundColor: isCorrect ? colors.safeBg : colors.warningBg,
                    borderColor: isCorrect ? `${colors.safe}55` : `${colors.warning}55`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.feedbackTitle,
                    { color: isCorrect ? colors.safe : colors.warning },
                  ]}
                >
                  {isCorrect ? 'Correct!' : 'Not Quite Right'}
                </Text>
                <Text style={[styles.feedbackBody, { color: colors.text }]}>
                  {currentQuestion.explanation}
                </Text>

                <View style={styles.quizActions}>
                  <TouchableOpacity
                    onPress={handleNextQuestion}
                    style={[styles.nextQuizBtn, { backgroundColor: colors.primaryDark }]}
                  >
                    <Text style={styles.nextQuizText}>
                      {quizIndex === QUIZ_QUESTIONS.length - 1
                        ? t('learn.restartQuiz')
                        : t('learn.nextQuestion')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB 3: CYBERSECURITY TIPS */}
        {activeTab === 'tips' ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {CYBER_TIPS.map((tip, idx) => (
              <View
                key={tip.title}
                style={[
                  styles.tipRow,
                  idx < CYBER_TIPS.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.tipIcon, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name={tip.icon} size={18} color={colors.primary} />
                </View>
                <View style={styles.tipContent}>
                  <Text style={[styles.tipTitle, { color: colors.text }]}>
                    {tip.title}
                  </Text>
                  <Text style={[styles.tipText, { color: colors.textSecondary }]}>
                    {tip.text}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  progressCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  masteryPct: {
    fontSize: 16,
    fontWeight: '800',
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressStatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 4,
    marginBottom: SPACING.md,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },
  tabLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    marginLeft: 5,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  titleWrap: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  readTime: {
    fontSize: 11,
    fontWeight: '600',
  },
  donePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  donePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    marginLeft: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  expandedBody: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  summary: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: SPACING.sm + 2,
  },
  exampleBox: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.sm + 2,
  },
  exampleLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  exampleText: {
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 18,
  },
  flagsHeading: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  flagRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  flagText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    lineHeight: 18,
  },
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    paddingVertical: 10,
    marginTop: SPACING.sm,
  },
  markBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 6,
  },
  quizTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  quizCounter: {
    fontSize: 12.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  quizQuestion: {
    fontSize: 15.5,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: SPACING.md,
  },
  optionBtn: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  optionText: {
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
  feedbackBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginTop: SPACING.xs,
  },
  feedbackTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  feedbackBody: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: SPACING.md,
  },
  quizActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  nextQuizBtn: {
    borderRadius: RADIUS.sm,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  nextQuizText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm + 2,
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
    marginTop: 2,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 19,
  },
});
