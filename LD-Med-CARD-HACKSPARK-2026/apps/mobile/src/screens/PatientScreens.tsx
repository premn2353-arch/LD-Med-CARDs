import React, { useEffect, useState, useCallback } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { mobileApi } from '../services/api';
import { useMobileAuth } from '../context/AuthContext';
import { useMobileLanguage } from '../context/LanguageContext';

export function DashboardScreen({ navigation }: any) {
  const { user, profile } = useMobileAuth();
  const { lang, setLang, t } = useMobileLanguage();
  const [data, setData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await mobileApi.get('/patients/dashboard');
      setData(res.data);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={styles.identityBanner}>
        <View style={styles.bannerTopRow}>
          <Text style={styles.bannerLabel}>{t('identityBanner')}</Text>
          <TouchableOpacity
            style={styles.langBtn}
            onPress={() => setLang(lang === 'en' ? 'ta' : 'en')}
          >
            <Text style={styles.langBtnText}>{lang === 'en' ? 'தமிழ்' : 'EN'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.bannerName}>{user?.fullName}</Text>
        <Text style={styles.bannerMediId}>{profile?.mediId || data?.profile?.mediId}</Text>
        <Text style={styles.bannerMeta}>
          {t('bloodGroup')}: {profile?.bloodGroup || 'Not Set'} · {data?.profileCompletion ?? 0}% {t('profileComplete')}
        </Text>
      </View>

      {data?.summary && (
        <View style={styles.grid}>
          <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Records')}>
            <Text style={styles.statValue}>{data.summary.totalRecords}</Text>
            <Text style={styles.statLabel}>{t('medicalRecords')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Consents')}>
            <Text style={styles.statValue}>{data.summary.pendingConsents}</Text>
            <Text style={styles.statLabel}>{t('pendingConsents')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('Appointments')}>
            <Text style={styles.statValue}>{data.summary.upcomingAppointments}</Text>
            <Text style={styles.statLabel}>{t('appointments')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('EmergencyQR')}>
            <Text style={styles.statValue}>{data.summary.allergiesCount}</Text>
            <Text style={styles.statLabel}>{t('allergies')}</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('quickActions')}</Text>
        <TouchableOpacity style={styles.aiActionRow} onPress={() => navigation.navigate('AIReport')}>
          <Text style={styles.aiActionText}>{t('aiReportAssistant')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate('MediIdCard')}>
          <Text style={styles.actionText}>{t('viewMediIdCard')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate('EmergencyQR')}>
          <Text style={styles.actionText}>{t('manageEmergencyQr')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate('EmergencyScanner')}>
          <Text style={styles.actionText}>{t('scanEmergencyQr')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate('Appointments')}>
          <Text style={styles.actionText}>{t('viewAppointments')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionRow} onPress={() => navigation.navigate('Notifications')}>
          <Text style={styles.actionText}>{t('notificationsProfile')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

export function MediIdCardScreen() {
  const [card, setCard] = useState<any>(null);

  useEffect(() => {
    mobileApi.get('/patients/medi-id').then((res) => setCard(res.data.card));
  }, []);

  if (!card) return <View style={styles.center}><Text>Loading Medi-ID Card...</Text></View>;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.cardBox}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardBrand}>LD Med-CARD</Text>
          <Text style={styles.cardIssued}>Issued {card.cardIssuedAt}</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardName}>{card.fullName}</Text>
          <Text style={styles.cardMediId}>{card.mediId}</Text>
          <Text style={styles.metaLine}>DOB: {card.dateOfBirth} · Blood Group: {card.bloodGroup}</Text>
          <Text style={styles.metaLine}>
            Emergency: {card.emergencyContactName} ({card.emergencyContactPhone})
          </Text>
          {card.qrDataUrl && (
            <Image source={{ uri: card.qrDataUrl }} style={styles.qrImage} resizeMode="contain" />
          )}
          <Text style={styles.privacyNote}>
            Privacy Protected: Private medical history is never stored inside this identity card.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

export function RecordsAndPrescriptionsScreen({ navigation }: any) {
  const { t } = useMobileLanguage();
  const [timeline, setTimeline] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [tab, setTab] = useState<'timeline' | 'records' | 'prescriptions'>('timeline');

  useEffect(() => {
    mobileApi.get('/patients/timeline').then((res) => setTimeline(res.data.timeline || [])).catch(() => undefined);
    mobileApi.get('/patients/records').then((res) => setRecords(res.data.records || []));
    mobileApi.get('/prescriptions').then((res) => setPrescriptions(res.data.prescriptions || []));
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'timeline' && styles.tabBtnActive]}
          onPress={() => setTab('timeline')}
        >
          <Text style={[styles.tabText, tab === 'timeline' && styles.tabTextActive]}>
            {t('timelineTab')} ({timeline.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'records' && styles.tabBtnActive]}
          onPress={() => setTab('records')}
        >
          <Text style={[styles.tabText, tab === 'records' && styles.tabTextActive]}>
            {t('recordsTab')} ({records.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'prescriptions' && styles.tabBtnActive]}
          onPress={() => setTab('prescriptions')}
        >
          <Text style={[styles.tabText, tab === 'prescriptions' && styles.tabTextActive]}>
            {t('prescriptionsTab')} ({prescriptions.length})
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'timeline' &&
        timeline.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <Text style={styles.itemMeta}>
              {item.date} · {String(item.eventType || 'record').toUpperCase()} · {item.subtitle}
            </Text>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.itemBody}>{item.description}</Text>
            {item.eventType === 'record' && (
              <TouchableOpacity
                style={styles.aiInlineBtn}
                onPress={() => navigation.navigate('AIReport', { recordId: item.sourceId })}
              >
                <Text style={styles.aiInlineBtnText}>{t('explainWithAi')}</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}

      {tab === 'records' &&
        records.map((r) => (
          <View key={r.id} style={styles.itemCard}>
            <Text style={styles.itemMeta}>
              {r.recordDate} · {r.category.replace(/_/g, ' ')} · {r.isClinicallyVerified ? 'Verified' : 'Patient Entered'}
            </Text>
            <Text style={styles.itemTitle}>{r.title}</Text>
            <Text style={styles.itemBody}>{r.description}</Text>
            <TouchableOpacity
              style={styles.aiInlineBtn}
              onPress={() => navigation.navigate('AIReport', { recordId: r.id })}
            >
              <Text style={styles.aiInlineBtnText}>{t('explainWithAi')}</Text>
            </TouchableOpacity>
          </View>
        ))}

      {tab === 'prescriptions' &&
        prescriptions.map((rx) => (
          <View key={rx.id} style={styles.itemCard}>
            <Text style={styles.itemMeta}>
              {rx.prescriptionDate} · Dr. {rx.doctorName.replace(/^Dr\.\s*/, '')}
            </Text>
            <Text style={styles.itemTitle}>{rx.diagnosis}</Text>
            {rx.medications.map((m: any, idx: number) => (
              <Text key={idx} style={styles.itemBody}>
                • {m.medicineName} {m.dosage} — {m.frequency} ({m.duration})
              </Text>
            ))}
          </View>
        ))}
    </ScrollView>
  );
}

export function AppointmentsScreen() {
  const [appointments, setAppointments] = useState<any[]>([]);

  const load = useCallback(() => {
    mobileApi.get('/appointments').then((res) => setAppointments(res.data.appointments || []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancelApt = async (id: string) => {
    await mobileApi.put(`/appointments/${id}`, { status: 'cancelled' });
    load();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {appointments.length === 0 ? (
        <Text style={styles.empty}>No appointments scheduled.</Text>
      ) : (
        appointments.map((a) => (
          <View key={a.id} style={styles.itemCard}>
            <Text style={styles.itemMeta}>{a.date} · {a.timeSlot} · {a.status.toUpperCase()}</Text>
            <Text style={styles.itemTitle}>{a.doctorName} ({a.specialization})</Text>
            <Text style={styles.itemBody}>{a.reason}</Text>
            {(a.status === 'scheduled' || a.status === 'confirmed') && (
              <TouchableOpacity style={styles.cancelBtn} onPress={() => cancelApt(a.id)}>
                <Text style={styles.cancelBtnText}>Cancel Appointment</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

export function NotificationsAndProfileScreen() {
  const { user, profile, logout } = useMobileAuth();
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    mobileApi.get('/notifications').then((res) => setNotifications(res.data.notifications || []));
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.itemCard}>
        <Text style={styles.itemTitle}>{user?.fullName}</Text>
        <Text style={styles.itemBody}>{user?.email} · {profile?.mediId}</Text>
        <TouchableOpacity style={styles.cancelBtn} onPress={logout}>
          <Text style={styles.cancelBtnText}>Sign Out (Clears SecureStore Token)</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Recent Notifications</Text>
      {notifications.map((n) => (
        <View key={n.id} style={styles.itemCard}>
          <Text style={styles.itemMeta}>{n.type.replace('_', ' ')} · {new Date(n.createdAt).toLocaleDateString()}</Text>
          <Text style={styles.itemTitle}>{n.title}</Text>
          <Text style={styles.itemBody}>{n.message}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  identityBanner: { backgroundColor: '#0F4C81', borderRadius: 12, padding: 18 },
  bannerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  langBtn: { borderWidth: 1, borderColor: '#7DD3FC', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  langBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  bannerLabel: { fontSize: 10, color: '#BAE6FD', fontWeight: '700', letterSpacing: 0.8, flex: 1 },
  bannerName: { fontSize: 22, color: '#FFFFFF', fontWeight: '800', marginTop: 4 },
  bannerMediId: { fontSize: 15, color: '#5EEAD4', fontWeight: '700', marginTop: 4 },
  bannerMeta: { fontSize: 12, color: '#E0F2FE', marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { width: '48%', backgroundColor: '#FFFFFF', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  statValue: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  statLabel: { fontSize: 12, color: '#64748B', marginTop: 2 },
  section: { marginTop: 4, gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  aiActionRow: { backgroundColor: '#0D9488', padding: 14, borderRadius: 10 },
  aiActionText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  actionRow: { backgroundColor: '#FFFFFF', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  actionText: { fontSize: 14, fontWeight: '600', color: '#0F4C81' },
  aiInlineBtn: { marginTop: 8, alignSelf: 'flex-start', borderWidth: 1, borderColor: '#0D9488', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  aiInlineBtnText: { color: '#0D9488', fontWeight: '700', fontSize: 11 },
  cardBox: { backgroundColor: '#FFFFFF', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: '#CBD5E1' },
  cardHeader: { backgroundColor: '#0F4C81', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardBrand: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  cardIssued: { color: '#BAE6FD', fontSize: 11 },
  cardBody: { padding: 18, alignItems: 'center' },
  cardName: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  cardMediId: { fontSize: 16, fontWeight: '700', color: '#0D9488', marginTop: 4 },
  metaLine: { fontSize: 13, color: '#475569', marginTop: 6 },
  qrImage: { width: 180, height: 180, marginVertical: 16 },
  privacyNote: { fontSize: 11, color: '#64748B', textAlign: 'center' },
  tabs: { flexDirection: 'row', gap: 8 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#E2E8F0', alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#0F4C81' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  tabTextActive: { color: '#FFFFFF' },
  itemCard: { backgroundColor: '#FFFFFF', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  itemMeta: { fontSize: 11, color: '#64748B', fontWeight: '600' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  itemBody: { fontSize: 13, color: '#475569', marginTop: 4 },
  cancelBtn: { marginTop: 10, borderWidth: 1, borderColor: '#FECACA', borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  cancelBtnText: { color: '#B91C1C', fontWeight: '700', fontSize: 12 },
  empty: { textAlign: 'center', color: '#64748B', marginTop: 32 },
});
