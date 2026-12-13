import React, { useEffect, useState, useCallback } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { mobileApi } from '../services/api';

export function EmergencyQrScreen() {
  const [tokens, setTokens] = useState<any[]>([]);

  const load = useCallback(() => {
    mobileApi.get('/emergency/tokens').then((res) => setTokens(res.data.tokens || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const active = tokens.find((t) => t.status === 'active');

  const generateNew = async () => {
    await mobileApi.post('/emergency/generate', {
      expiresInHours: 720,
      sharedFields: {
        showName: true,
        showMediId: true,
        showBloodGroup: true,
        showEmergencyContact: true,
        showAllergies: true,
        showCriticalInfo: true,
        showInstructions: true,
      },
    });
    load();
  };

  const revoke = async () => {
    if (!active) return;
    await mobileApi.post('/emergency/revoke', { tokenId: active.id });
    load();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Emergency QR Control</Text>
        <Text style={styles.subtitle}>
          Generates an unguessable revocable token disclosing only emergency fields—never full history.
        </Text>
        {active ? (
          <>
            {active.qrDataUrl && <Image source={{ uri: active.qrDataUrl }} style={styles.qrImage} />}
            <Text style={styles.meta}>Token: {active.token}</Text>
            <Text style={styles.meta}>Expires: {new Date(active.expiresAt).toLocaleDateString()} · Scans: {active.accessCount}</Text>
            <TouchableOpacity style={styles.dangerBtn} onPress={revoke}>
              <Text style={styles.dangerBtnText}>Revoke Emergency QR Immediately</Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={styles.meta}>No active Emergency QR token.</Text>
        )}
        <TouchableOpacity style={styles.primaryBtn} onPress={generateNew}>
          <Text style={styles.primaryBtnText}>{active ? 'Rotate & Generate New QR' : 'Generate Emergency QR'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

export function QrScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [error, setError] = useState('');

  const handleBarcode = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    setError('');
    try {
      const token = data.includes('/emergency/') ? data.split('/emergency/')[1] : data.trim();
      const res = await mobileApi.get(`/emergency/${encodeURIComponent(token)}`);
      setProfile(res.data.emergencyProfile);
    } catch (err: any) {
      setProfile(null);
      setError(err?.response?.data?.error || 'Invalid, expired, or revoked Emergency QR code.');
    }
  };

  if (!permission) return <View style={styles.center}><Text>Checking camera permissions...</Text></View>;
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.subtitle}>Camera permission is required to scan Emergency QR codes.</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={requestPermission}>
          <Text style={styles.primaryBtnText}>Grant Camera Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {!scanned ? (
        <View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleBarcode}
          />
          <Text style={styles.scanHint}>Align an LD Med-CARD Emergency QR code inside the frame</Text>
        </View>
      ) : (
        <View style={styles.card}>
          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : (
            profile && (
              <>
                <Text style={styles.alertLabel}>EMERGENCY RESPONDER SUMMARY</Text>
                <Text style={styles.title}>{profile.patientName}</Text>
                <Text style={styles.meta}>Medi-ID: {profile.mediId} · Blood Group: {profile.bloodGroup || 'Hidden'}</Text>
                {profile.emergencyContact && (
                  <Text style={styles.body}>
                    Emergency Contact: {profile.emergencyContact.name} ({profile.emergencyContact.phone})
                  </Text>
                )}
                {profile.allergies && (
                  <View style={styles.allergyBox}>
                    <Text style={styles.alertLabel}>Known Allergies</Text>
                    {profile.allergies.map((a: any, idx: number) => (
                      <Text key={idx} style={styles.allergyText}>
                        • {a.allergenName} ({a.severity}): {a.reaction}
                      </Text>
                    ))}
                  </View>
                )}
                {profile.criticalMedicalInfo && <Text style={styles.body}>Critical Info: {profile.criticalMedicalInfo}</Text>}
                {profile.emergencyInstructions && <Text style={styles.body}>Instructions: {profile.emergencyInstructions}</Text>}
              </>
            )
          )}
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              setScanned(false);
              setProfile(null);
              setError('');
            }}
          >
            <Text style={styles.primaryBtnText}>Scan Another QR</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

export function ConsentsScreen() {
  const [consents, setConsents] = useState<any[]>([]);

  const load = useCallback(() => {
    mobileApi.get('/consents').then((res) => setConsents(res.data.consents || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async (c: any) => {
    await mobileApi.put(`/consents/${c.id}/approve`, {
      approvedCategories: c.requestedCategories,
      durationHours: c.durationHours || 72,
    });
    load();
  };

  const reject = async (id: string) => {
    await mobileApi.put(`/consents/${id}/reject`);
    load();
  };

  const revoke = async (id: string) => {
    await mobileApi.put(`/consents/${id}/revoke`);
    load();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {consents.map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.meta}>{c.requesterRole.toUpperCase()} · {c.status.toUpperCase()}</Text>
          <Text style={styles.title}>{c.requesterName}</Text>
          <Text style={styles.body}>{c.purpose}</Text>
          <Text style={styles.meta}>Categories: {c.requestedCategories.join(', ')}</Text>
          {c.status === 'pending' && (
            <View style={styles.row}>
              <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => approve(c)}>
                <Text style={styles.primaryBtnText}>Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.dangerBtn, { flex: 1 }]} onPress={() => reject(c.id)}>
                <Text style={styles.dangerBtnText}>Reject</Text>
              </TouchableOpacity>
            </View>
          )}
          {c.status === 'approved' && (
            <TouchableOpacity style={styles.dangerBtn} onPress={() => revoke(c.id)}>
              <Text style={styles.dangerBtnText}>Revoke Access</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', gap: 8 },
  title: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 13, color: '#475569' },
  meta: { fontSize: 12, color: '#64748B' },
  body: { fontSize: 13, color: '#334155' },
  qrImage: { width: 220, height: 220, alignSelf: 'center', marginVertical: 10 },
  primaryBtn: { backgroundColor: '#0F4C81', borderRadius: 8, paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  dangerBtn: { borderWidth: 1, borderColor: '#FECACA', borderRadius: 8, paddingVertical: 11, alignItems: 'center', marginTop: 6 },
  dangerBtnText: { color: '#B91C1C', fontWeight: '700', fontSize: 13 },
  row: { flexDirection: 'row', gap: 10 },
  cameraContainer: { height: 420, borderRadius: 12, overflow: 'hidden', backgroundColor: '#0F172A' },
  camera: { flex: 1 },
  scanHint: { color: '#FFFFFF', textAlign: 'center', padding: 12, fontSize: 13, backgroundColor: '#0F172A' },
  alertLabel: { fontSize: 11, fontWeight: '800', color: '#B91C1C' },
  allergyBox: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', padding: 10, borderRadius: 8 },
  allergyText: { color: '#991B1B', fontSize: 13, marginTop: 2 },
  errorText: { color: '#B91C1C', fontWeight: '700', fontSize: 14 },
});
