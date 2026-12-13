import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { mobileApi } from '../services/api';
import { useMobileLanguage } from '../context/LanguageContext';

interface AiExplanationResult {
  documentTitle: string;
  englishExplanation: string;
  tamilExplanation: string;
  medicalTerms: Array<{ term: string; meaningEn: string; meaningTa: string }>;
  questionsForDoctor: string[];
  disclaimer: string;
}

export function AiReportScreen({ route }: any) {
  const { lang, setLang, t } = useMobileLanguage();
  const initialRecordId = route?.params?.recordId || '';

  const [records, setRecords] = useState<any[]>([]);
  const [selectedRecordId, setSelectedRecordId] = useState<string>(initialRecordId);
  const [reportText, setReportText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AiExplanationResult | null>(null);

  useEffect(() => {
    mobileApi
      .get('/patients/records')
      .then((res) => setRecords(res.data.records || []))
      .catch(() => undefined);
  }, []);

  const handleAnalyze = async () => {
    setError('');
    if (!selectedRecordId && !reportText.trim()) {
      setError('Select a saved record or paste report text first.');
      return;
    }

    setLoading(true);
    try {
      const payload: Record<string, string> = {
        targetLanguage: 'bilingual',
      };
      if (selectedRecordId) {
        payload.recordId = selectedRecordId;
      } else {
        payload.reportText = reportText.trim();
      }

      const res = await mobileApi.post('/ai/explain-report', payload, { timeout: 45000 });
      setResult(res.data.explanation);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          'Unable to explain report. Ensure GEMINI_API_KEY is configured on the LD Med-CARD server.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('aiTitle')}</Text>
          <Text style={styles.subtitle}>{t('aiSubtitle')}</Text>
        </View>
        <TouchableOpacity
          style={styles.langToggle}
          onPress={() => setLang(lang === 'en' ? 'ta' : 'en')}
        >
          <Text style={styles.langToggleText}>{lang === 'en' ? 'தமிழ்' : 'EN'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.disclaimerBox}>
        <Text style={styles.disclaimerText}>{t('aiDisclaimer')}</Text>
      </View>

      {records.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.label}>{t('savedRecordLabel')}</Text>
          {records.slice(0, 5).map((r) => {
            const active = selectedRecordId === r.id;
            return (
              <TouchableOpacity
                key={r.id}
                style={[styles.recordOption, active && styles.recordOptionActive]}
                onPress={() => {
                  setSelectedRecordId(active ? '' : r.id);
                  if (!active) setReportText('');
                }}
              >
                <Text style={[styles.recordTitle, active && styles.recordTitleActive]}>
                  {r.title}
                </Text>
                <Text style={[styles.recordMeta, active && styles.recordMetaActive]}>
                  {r.recordDate} · {r.category.replace(/_/g, ' ')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.label}>{t('pasteReportLabel')}</Text>
        <TextInput
          style={styles.textArea}
          multiline
          numberOfLines={4}
          placeholder="e.g., HbA1c 7.1%, Fasting Glucose 124 mg/dL, LDL 118 mg/dL..."
          value={reportText}
          onChangeText={(txt) => {
            setReportText(txt);
            if (txt.trim()) setSelectedRecordId('');
          }}
        />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
          onPress={handleAnalyze}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnText}>{t('analyzeBtn')}</Text>
          )}
        </TouchableOpacity>
      </View>

      {result && (
        <View style={styles.resultStack}>
          <View style={styles.card}>
            <Text style={styles.sectionHeading}>{t('englishSummary')}</Text>
            <Text style={styles.bodyText}>{result.englishExplanation}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionHeading}>{t('tamilSummary')}</Text>
            <Text style={styles.bodyText}>{result.tamilExplanation}</Text>
          </View>

          {result.medicalTerms?.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>{t('keyTerms')}</Text>
              {result.medicalTerms.map((item, idx) => (
                <View key={idx} style={styles.termRow}>
                  <Text style={styles.termName}>{item.term}</Text>
                  <Text style={styles.bodyText}>{item.meaningEn}</Text>
                  <Text style={styles.tamilSubText}>{item.meaningTa}</Text>
                </View>
              ))}
            </View>
          )}

          {result.questionsForDoctor?.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>{t('questionsForDoctor')}</Text>
              {result.questionsForDoctor.map((q, idx) => (
                <Text key={idx} style={styles.bodyText}>
                  • {q}
                </Text>
              ))}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 19, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  langToggle: {
    borderWidth: 1,
    borderColor: '#0F4C81',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
  },
  langToggleText: { color: '#0F4C81', fontWeight: '700', fontSize: 12 },
  disclaimerBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 10,
    padding: 12,
  },
  disclaimerText: { fontSize: 12, color: '#92400E', lineHeight: 17 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  recordOption: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    backgroundColor: '#F8FAFC',
  },
  recordOptionActive: {
    borderColor: '#0F4C81',
    backgroundColor: '#EFF6FF',
  },
  recordTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  recordTitleActive: { color: '#0F4C81' },
  recordMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
  recordMetaActive: { color: '#0F4C81' },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    minHeight: 90,
    textAlignVertical: 'top',
    fontSize: 13,
    color: '#0F172A',
  },
  errorText: { fontSize: 12, color: '#B91C1C', fontWeight: '600' },
  primaryBtn: {
    backgroundColor: '#0F4C81',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.7 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  resultStack: { gap: 12 },
  sectionHeading: { fontSize: 14, fontWeight: '800', color: '#0F4C81' },
  bodyText: { fontSize: 13, color: '#334155', lineHeight: 19 },
  tamilSubText: { fontSize: 13, color: '#0D9488', lineHeight: 19 },
  termRow: { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8, gap: 2 },
  termName: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
});
