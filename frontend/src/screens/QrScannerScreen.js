import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import PrimaryButton from '../components/PrimaryButton';
import StatusBanner from '../components/StatusBanner';
import RiskMeter from '../components/RiskMeter';
import { analyzeContent } from '../services/api';
import { getPreferences, saveHistoryItem } from '../services/storage';
import { extractUrls, isValidLinkInput } from '../utils/scamAnalyzer';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const ZOOM_STEPS = [
  { label: '1x', value: 0 },
  { label: '1.5x', value: 0.25 },
  { label: '2x', value: 0.5 },
];

function parseQrPayload(raw) {
  if (typeof raw !== 'string') {
    return { type: 'invalid', raw: '' };
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length < 2) {
    return { type: 'invalid', raw: '' };
  }

  // Collapse accidental line breaks inside multi-line QR URLs cleanly
  const compactSingleLine = trimmed.replace(/[\r\n]+/g, '');
  if (!/\s/.test(compactSingleLine) && isValidLinkInput(compactSingleLine)) {
    return { type: 'url', url: compactSingleLine, raw: trimmed };
  }

  if (!/^upi:\/\//i.test(trimmed)) {
    const urls = extractUrls(trimmed);
    if (urls.length > 0 && isValidLinkInput(urls[0])) {
      return { type: 'url', url: urls[0], raw: trimmed };
    }
  }

  return {
    type: /^upi:\/\//i.test(trimmed) ? 'upi' : 'text',
    raw: trimmed,
  };
}

export default function QrScannerScreen({ navigation }) {
  const {
    colors,
    t,
    localizeResult,
    pushNotification,
    refreshDashboardData,
    setLatestScanResult,
  } = useApp();
  const { height: windowHeight } = useWindowDimensions();
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();

  const [scanState, setScanState] = useState('scanning'); // 'scanning' | 'analyzing' | 'url_result' | 'text_result' | 'error'
  const [torchOn, setTorchOn] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraKey, setCameraKey] = useState(1);
  const [extractedInfo, setExtractedInfo] = useState(null);
  const [scanOutcome, setScanOutcome] = useState(null); // { rawAnalysis, localized, source, url }
  const [errorMsg, setErrorMsg] = useState('');

  const processingRef = useRef(false);
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  const cameraHeight = Math.max(290, Math.min(430, Math.round(windowHeight * 0.48)));

  useEffect(() => {
    if (scanState !== 'scanning' || !isFocused || !permission?.granted) {
      scanLineAnim.stopAnimation();
      return;
    }

    scanLineAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [scanState, isFocused, permission?.granted, scanLineAnim]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setTorchOn(false);
      };
    }, [])
  );

  const handleScanAgain = useCallback(() => {
    processingRef.current = false;
    setScanOutcome(null);
    setExtractedInfo(null);
    setErrorMsg('');
    setCameraReady(false);
    setScanState('scanning');
  }, []);

  async function handleBarcodeScanned(event) {
    if (processingRef.current || scanState !== 'scanning') return;
    processingRef.current = true;
    setTorchOn(false);

    const parsed = parseQrPayload(event?.data);
    if (parsed.type === 'invalid') {
      setErrorMsg(t('qr.errUnreadable'));
      setScanState('error');
      return;
    }

    if (parsed.type !== 'url') {
      setExtractedInfo(parsed);
      setScanState('text_result');
      return;
    }

    setExtractedInfo(parsed);
    setScanState('analyzing');

    try {
      const prefs = await getPreferences();
      const response = await analyzeContent({
        text: parsed.url,
        mode: 'link',
        useBackend: prefs.useBackendApi,
        apiUrl: prefs.apiUrl,
      });

      if (prefs.saveHistory) {
        await saveHistoryItem({
          inputText: parsed.url,
          analysis: response.result,
          source: response.source,
        });
      }

      if (
        prefs.notificationsEnabled !== false &&
        prefs.highRiskAlerts !== false &&
        response.result?.severity === 'danger'
      ) {
        await pushNotification({
          title: 'High-Risk QR Link Detected',
          body: `Score ${response.result.score}/100: ${response.result.verdict}. Avoid opening the scanned QR URL.`,
          severity: 'danger',
          category: 'scam_alert',
        });
      }

      await refreshDashboardData();
      setLatestScanResult?.(response.result);

      const localized = localizeResult(response.result);
      setScanOutcome({
        url: parsed.url,
        rawAnalysis: response.result,
        localized,
        source: response.source,
      });
      setScanState('url_result');
    } catch (error) {
      setErrorMsg(error?.message || t('qr.errAnalyzeFailed'));
      setScanState('error');
    }
  }

  async function handleCopyContent(textToCopy) {
    if (!textToCopy) return;
    await Clipboard.setStringAsync(textToCopy);
    Alert.alert(t('qr.copiedTitle'), t('qr.copiedBody'));
  }

  function getSeverityAppearance(severity) {
    if (severity === 'danger') {
      return { color: colors.danger, bg: colors.dangerBg, icon: 'alert-circle' };
    }
    if (severity === 'warning') {
      return { color: colors.warning, bg: colors.warningBg, icon: 'warning' };
    }
    return { color: colors.safe, bg: colors.safeBg, icon: 'shield-checkmark' };
  }

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 196],
  });

  function renderCameraArea() {
    if (!permission) {
      return (
        <SectionCard style={styles.stateCard}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.stateBody, { color: colors.textSecondary, marginTop: SPACING.md }]}>
            {t('common.loading')}
          </Text>
        </SectionCard>
      );
    }

    if (!permission.granted) {
      const permanentlyDenied = permission.canAskAgain === false;
      return (
        <SectionCard style={styles.stateCard}>
          <View style={[styles.iconCircle, { backgroundColor: colors.warningBg }]}>
            <Ionicons name="videocam-off-outline" size={34} color={colors.warning} />
          </View>
          <Text style={[styles.stateTitle, { color: colors.text }]}>
            {permanentlyDenied ? t('qr.permDeniedTitle') : t('qr.permTitle')}
          </Text>
          <Text style={[styles.stateBody, { color: colors.textSecondary }]}>
            {permanentlyDenied ? t('qr.permDeniedBody') : t('qr.permBody')}
          </Text>

          <View style={styles.fullBtnWrap}>
            <PrimaryButton
              title={permanentlyDenied ? t('qr.openSettingsBtn') : t('qr.grantPermBtn')}
              icon={permanentlyDenied ? 'settings-outline' : 'camera-outline'}
              onPress={() => {
                if (permanentlyDenied) {
                  Linking.openSettings();
                } else {
                  requestPermission();
                }
              }}
            />
          </View>

          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={[
              styles.secondaryBtn,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>
              {t('common.back')}
            </Text>
          </TouchableOpacity>
        </SectionCard>
      );
    }

    if (scanState === 'scanning') {
      const activeZoom = ZOOM_STEPS[zoomIndex] || ZOOM_STEPS[0];

      return (
        <>
          <View
            style={[
              styles.cameraBox,
              {
                height: cameraHeight,
                backgroundColor: '#020617',
                borderColor: `${colors.primary}66`,
              },
            ]}
          >
            {isFocused ? (
              <CameraView
                key={cameraKey}
                style={StyleSheet.absoluteFillObject}
                facing="back"
                enableTorch={torchOn}
                zoom={activeZoom.value}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onCameraReady={() => setCameraReady(true)}
                onMountError={(event) => {
                  setErrorMsg(
                    event?.message ||
                      'Camera preview could not start on this device. Please retry or check permissions.'
                  );
                  setScanState('error');
                }}
                onBarcodeScanned={handleBarcodeScanned}
              />
            ) : null}

            {!cameraReady ? (
              <View style={styles.cameraLoadingMask}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : null}

            {/* Viewfinder Frame Overlay with Animated Laser */}
            <View pointerEvents="none" style={styles.overlayWrap}>
              <View style={styles.reticleBox}>
                <View style={[styles.corner, styles.cornerTL, { borderColor: colors.primary }]} />
                <View style={[styles.corner, styles.cornerTR, { borderColor: colors.primary }]} />
                <View style={[styles.corner, styles.cornerBL, { borderColor: colors.primary }]} />
                <View style={[styles.corner, styles.cornerBR, { borderColor: colors.primary }]} />

                <Animated.View
                  style={[
                    styles.scanLine,
                    {
                      backgroundColor: colors.primary,
                      transform: [{ translateY: scanLineTranslateY }],
                    },
                  ]}
                />
              </View>
            </View>

            {/* Camera Controls Top Bar */}
            <View style={styles.cameraTopBar}>
              <View style={styles.liveBadge}>
                <View style={[styles.liveDot, { backgroundColor: colors.safe }]} />
                <Text style={styles.liveText}>{t('qr.cameraActive')}</Text>
              </View>

              <View style={styles.cameraActions}>
                <TouchableOpacity
                  onPress={() => setZoomIndex((prev) => (prev + 1) % ZOOM_STEPS.length)}
                  style={styles.controlChip}
                  accessibilityLabel="Toggle zoom"
                >
                  <Ionicons name="search-outline" size={14} color="#FFFFFF" />
                  <Text style={styles.controlChipText}>{activeZoom.label}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setTorchOn((prev) => !prev)}
                  style={[
                    styles.torchBtn,
                    torchOn && { backgroundColor: colors.primary },
                  ]}
                  accessibilityLabel="Toggle flashlight"
                >
                  <Ionicons
                    name={torchOn ? 'flashlight' : 'flashlight-outline'}
                    size={17}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <StatusBanner
            variant="info"
            icon="qr-code-outline"
            message={t('qr.pointHint')}
            style={styles.bannerGap}
          />

          <View style={styles.flexActionsRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setCameraKey((k) => k + 1)}
              style={[
                styles.halfBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="refresh-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.flexBtnText, { color: colors.textSecondary }]}>
                {t('qr.refreshCamera')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate('ScanLink')}
              style={[
                styles.halfBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="link-outline" size={16} color={colors.primary} />
              <Text style={[styles.flexBtnText, { color: colors.primary }]}>
                {t('qr.pasteLinkInstead')}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      );
    }

    if (scanState === 'analyzing') {
      return (
        <SectionCard style={styles.stateCard}>
          <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
          <Text style={[styles.stateTitle, { color: colors.text }]}>
            {t('qr.analyzingTitle')}
          </Text>
          <Text style={[styles.stateBody, { color: colors.textSecondary }]}>
            {t('qr.analyzingSub')}
          </Text>
          {extractedInfo?.url ? (
            <View
              style={[
                styles.urlBox,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.urlBoxText, { color: colors.primary }]} selectable>
                {extractedInfo.url}
              </Text>
            </View>
          ) : null}
        </SectionCard>
      );
    }

    if (scanState === 'url_result' && scanOutcome) {
      const { localized, rawAnalysis, source, url } = scanOutcome;
      const sevTheme = getSeverityAppearance(localized.severity);
      const reasons = localized.reasons || [];

      return (
        <SectionCard borderColor={`${sevTheme.color}66`}>
          <View style={styles.resultTopRow}>
            <View style={[styles.sevIconBox, { backgroundColor: sevTheme.bg }]}>
              <Ionicons name={sevTheme.icon} size={26} color={sevTheme.color} />
            </View>
            <View style={styles.resultTitleGroup}>
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: colors.textMuted }]}>
                  {t('qr.detectedUrlLabel')}
                </Text>
                <View style={[styles.sourcePill, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.sourcePillText, { color: colors.primary }]}>
                    {source === 'backend' ? 'API' : 'On-Device'}
                  </Text>
                </View>
              </View>
              <Text style={[styles.verdictText, { color: sevTheme.color }]}>
                {localized.verdict}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.urlBox,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Ionicons name="link-outline" size={16} color={colors.primary} />
            <Text style={[styles.urlBoxText, { color: colors.text }]} selectable>
              {url}
            </Text>
          </View>

          <RiskMeter score={localized.score} color={sevTheme.color} />

          <Text style={[styles.summaryBody, { color: colors.textSecondary }]}>
            {localized.summary}
          </Text>

          {reasons.length > 0 ? (
            <View style={styles.reasonsList}>
              {reasons.slice(0, 3).map((reason, idx) => (
                <View key={`${idx}-${reason}`} style={styles.reasonRow}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={15}
                    color={sevTheme.color}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={[styles.reasonText, { color: colors.textSecondary }]}>
                    {reason}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.resultActions}>
            <PrimaryButton
              title={t('qr.viewFullReport')}
              icon="document-text-outline"
              onPress={() =>
                navigation.navigate('Result', {
                  inputText: url,
                  analysis: rawAnalysis,
                  source,
                })
              }
            />

            <TouchableOpacity
              onPress={handleScanAgain}
              style={[
                styles.secondaryBtn,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Ionicons name="qr-code-outline" size={18} color={colors.primary} />
              <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>
                {t('qr.scanAgain')}
              </Text>
            </TouchableOpacity>
          </View>
        </SectionCard>
      );
    }

    if (scanState === 'text_result' && extractedInfo) {
      const isUpi = extractedInfo.type === 'upi';
      return (
        <SectionCard>
          <View style={styles.resultTopRow}>
            <View
              style={[
                styles.sevIconBox,
                { backgroundColor: isUpi ? colors.warningBg : colors.primarySoft },
              ]}
            >
              <Ionicons
                name={isUpi ? 'wallet-outline' : 'document-text-outline'}
                size={24}
                color={isUpi ? colors.warning : colors.primary}
              />
            </View>
            <View style={styles.resultTitleGroup}>
              <Text style={[styles.metaLabel, { color: colors.textMuted }]}>
                {isUpi ? t('qr.upiPayloadBadge') : t('qr.plainTextBadge')}
              </Text>
              <Text style={[styles.verdictText, { color: colors.text }]}>
                {t('qr.extractedTitle')}
              </Text>
            </View>
          </View>

          {isUpi ? (
            <StatusBanner
              variant="warning"
              message={t('qr.upiWarning')}
              style={styles.bannerGap}
            />
          ) : null}

          <View
            style={[
              styles.textPayloadBox,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.textPayloadValue, { color: colors.text }]} selectable>
              {extractedInfo.raw}
            </Text>
          </View>

          <View style={styles.resultActions}>
            <PrimaryButton
              title={t('qr.analyzeAsMessage')}
              icon="shield-checkmark-outline"
              onPress={() =>
                navigation.navigate('Analysis', {
                  text: extractedInfo.raw,
                  mode: 'message',
                })
              }
            />

            <View style={styles.twoBtnRow}>
              <TouchableOpacity
                onPress={() => handleCopyContent(extractedInfo.raw)}
                style={[
                  styles.halfBtn,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <Ionicons name="copy-outline" size={17} color={colors.text} />
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                  {t('qr.copyBtn')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleScanAgain}
                style={[
                  styles.halfBtn,
                  { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
                ]}
              >
                <Ionicons name="qr-code-outline" size={17} color={colors.primary} />
                <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>
                  {t('qr.scanAgain')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </SectionCard>
      );
    }

    return (
      <SectionCard style={styles.stateCard}>
        <View style={[styles.iconCircle, { backgroundColor: colors.dangerBg }]}>
          <Ionicons name="alert-circle-outline" size={34} color={colors.danger} />
        </View>
        <Text style={[styles.stateTitle, { color: colors.text }]}>{t('qr.errTitle')}</Text>
        <Text style={[styles.stateBody, { color: colors.textSecondary }]}>
          {errorMsg || t('qr.errUnreadable')}
        </Text>
        <View style={styles.fullBtnWrap}>
          <PrimaryButton
            title={t('qr.scanAgain')}
            icon="refresh-outline"
            onPress={handleScanAgain}
          />
        </View>
      </SectionCard>
    );
  }

  return (
    <MainLayout title={t('qr.title')} subtitle={t('qr.subtitle')} scrollable>
      {renderCameraArea()}

      <StatusBanner
        variant="info"
        icon="shield-outline"
        message={t('qr.safetyNote')}
        style={styles.safetyFooter}
      />
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  cameraBox: {
    width: '100%',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  cameraLoadingMask: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 6, 23, 0.5)',
  },
  overlayWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 6, 23, 0.2)',
  },
  reticleBox: {
    width: 214,
    height: 214,
    position: 'relative',
    overflow: 'hidden',
  },
  scanLine: {
    height: 2.5,
    width: '86%',
    alignSelf: 'center',
    borderRadius: 2,
    opacity: 0.9,
  },
  corner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderWidth: 4,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 14,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 14,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 14,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 14,
  },
  cameraTopBar: {
    position: 'absolute',
    top: SPACING.sm + 2,
    left: SPACING.sm + 2,
    right: SPACING.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  cameraActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  controlChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    gap: 4,
  },
  controlChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  torchBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerGap: {
    marginTop: SPACING.md,
  },
  flexActionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  flexBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  stateCard: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  stateBody: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: SPACING.md,
  },
  fullBtnWrap: {
    width: '100%',
    marginTop: SPACING.xs,
  },
  secondaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: 13,
    marginTop: SPACING.sm,
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  resultTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
  },
  sevIconBox: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultTitleGroup: {
    flex: 1,
    marginLeft: SPACING.sm + 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  sourcePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  sourcePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  verdictText: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 2,
  },
  urlBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    gap: 8,
    marginBottom: SPACING.md,
  },
  urlBoxText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  summaryBody: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: SPACING.sm,
  },
  reasonsList: {
    marginTop: SPACING.sm + 2,
    gap: 6,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  reasonText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  resultActions: {
    marginTop: SPACING.md,
  },
  textPayloadBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginTop: SPACING.xs,
  },
  textPayloadValue: {
    fontSize: 14,
    lineHeight: 21,
  },
  twoBtnRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  halfBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: 12,
    gap: 6,
  },
  safetyFooter: {
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
});
