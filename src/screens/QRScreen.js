import { useCallback, useRef } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import QRCode from 'react-native-qrcode-svg';
import { colors } from '../constants/colors';
import { STAMP_GOAL } from '../constants/loyalty';
import { useAppState } from '../context/AppStateContext';

const STORE_QR_VALUE = 'BONBAB-STORE-CHECKIN';

// QR generators / mobile keyboards often add a trailing newline, swap the
// hyphen for a lookalike dash, or change case — normalize before comparing.
function normalizeQrValue(value) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[‐-―]/g, '-');
}

export default function QRScreen() {
  const { stamps, memberId, qrMode, setQrMode, rewards, scanStamp, useReward } = useAppState();
  const [permission, requestPermission] = useCameraPermissions();
  const isFocused = useIsFocused();
  const scanLockRef = useRef(false);

  const ready = stamps >= STAMP_GOAL || rewards.some((r) => r.status === 'available');
  const cameraActive = qrMode === 'store' && isFocused && permission?.granted;

  const handleBarcodeScanned = useCallback(
    async ({ data }) => {
      if (scanLockRef.current) return;
      scanLockRef.current = true;

      try {
        if (normalizeQrValue(data) === STORE_QR_VALUE) {
          // Forward the raw scanned text (not just the 'store' label) so the
          // server can independently verify it actually saw the store QR —
          // this local check is a fast-fail UX gate only, not the real proof.
          //
          // Awaited (not fire-and-forget): the camera keeps emitting
          // onBarcodeScanned while the same code is in frame, and the old
          // fixed-2.5s unlock timer started counting down immediately —
          // if the RPC round-trip took longer than that (slow network), the
          // lock released before the first call finished, letting a second
          // scan fire a second real add_stamp call for one physical scan
          // (confirmed live: one scan → two stamps recorded, one toast
          // seen). The lock must cover the request itself, not just a
          // fixed timer.
          await scanStamp('store', data);
        } else {
          Alert.alert('Not a BONBAB code', "That QR code isn't a valid BONBAB store code.");
        }
      } finally {
        setTimeout(() => {
          scanLockRef.current = false;
        }, 2500);
      }
    },
    [scanStamp]
  );

  async function handleEnableCamera() {
    if (permission && !permission.granted && !permission.canAskAgain) {
      Alert.alert(
        'Camera permission needed',
        'Camera access is off for BONBAB. Please enable it in your phone Settings to scan the store QR code.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }
    await requestPermission();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Scan &amp; Stamp</Text>

      <View style={styles.segmented}>
        <Pressable
          style={[styles.segmentBtn, qrMode === 'store' && styles.segmentBtnActive]}
          onPress={() => setQrMode('store')}
        >
          <Text style={[styles.segmentText, qrMode === 'store' && styles.segmentTextActive]}>
            Scan Store QR
          </Text>
        </Pressable>
        <Pressable
          style={[styles.segmentBtn, qrMode === 'self' && styles.segmentBtnActive]}
          onPress={() => setQrMode('self')}
        >
          <Text style={[styles.segmentText, qrMode === 'self' && styles.segmentTextActive]}>
            Show My Code
          </Text>
        </Pressable>
      </View>

      {qrMode === 'store' ? (
        <View>
          <View style={styles.scanFrame}>
            {cameraActive && (
              <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={handleBarcodeScanned}
              />
            )}
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
            {!cameraActive && <Text style={styles.scanIcon}>▦</Text>}
          </View>
          <Text style={styles.caption}>Point camera at the store QR code</Text>
          {!permission?.granted && (
            <Pressable style={styles.primaryButton} onPress={handleEnableCamera}>
              <Text style={styles.primaryButtonText}>Enable Camera</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View>
          <View style={styles.qrCodeWrap}>
            <QRCode
              value={`BONBAB-MEMBER-${memberId}`}
              size={200}
              color={colors.brown}
              backgroundColor="#ffffff"
            />
          </View>
          <Text style={styles.memberId}>BONBAB · {memberId}</Text>
          <Text style={styles.caption}>Show this code to staff</Text>
          {__DEV__ && (
            <>
              <Pressable style={styles.secondaryButton} onPress={() => scanStamp('staff')}>
                <Text style={styles.secondaryButtonText}>(Demo) Staff Scanned → Add Stamp</Text>
              </Pressable>
              <Text style={styles.demoTag}>In-store, staff scan this directly with the POS scanner</Text>
            </>
          )}
        </View>
      )}

      {ready && (
        <View style={styles.rewardSection}>
          <View style={styles.rewardBanner}>
            <Text style={styles.rewardBannerText}>🎁 1 Free Item Available!</Text>
          </View>
          <Pressable style={styles.primaryButton} onPress={useReward}>
            <Text style={styles.primaryButtonText}>Redeem Reward</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  title: {
    textAlign: 'center',
    fontWeight: '700',
    color: colors.brown,
    fontSize: 16,
    marginTop: 14,
    marginBottom: 18,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.beige,
    borderRadius: 12,
    padding: 4,
    marginBottom: 22,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  segmentTextActive: {
    color: colors.brown,
  },
  scanFrame: {
    width: 220,
    height: 220,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: colors.beige,
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: colors.gold,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
  scanIcon: {
    fontSize: 50,
    color: colors.gold,
  },
  caption: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.muted,
    marginTop: 18,
  },
  qrCodeWrap: {
    alignSelf: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
  },
  memberId: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: colors.brown,
    marginTop: 14,
    marginBottom: 4,
    letterSpacing: 1,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: colors.red,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 22,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    width: '100%',
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: colors.gold,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brown,
  },
  demoTag: {
    textAlign: 'center',
    fontSize: 10,
    color: colors.muted,
    marginTop: 8,
  },
  rewardSection: {
    marginTop: 24,
  },
  rewardBanner: {
    backgroundColor: '#fff3f3',
    borderWidth: 1,
    borderColor: colors.red,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  rewardBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brown,
  },
});
