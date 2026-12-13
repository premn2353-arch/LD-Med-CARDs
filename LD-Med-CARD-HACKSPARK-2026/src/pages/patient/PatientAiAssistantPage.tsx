import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, BookOpen, FileText, HelpCircle, Languages, Sparkles, Upload } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

interface AiExplanation {
  sourceLabel: string;
  extractedTextSummary: string;
  englishExplanation: string;
  tamilExplanation: string;
  keyTerms: Array<{
    term: string;
    englishMeaning: string;
    tamilMeaning: string;
  }>;
  keySections: Array<{
    heading: string;
    englishSummary: string;
    tamilSummary: string;
  }>;
  doctorDiscussionPoints: Array<{
    english: string;
    tamil: string;
  }>;
  disclaimer: {
    english: string;
    tamil: string;
  };
  model: string;
  generatedAt: string;
}

export function PatientAiAssistantPage() {
  const { language, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialRecordId = searchParams.get('recordId') || '';

  const [records, setRecords] = useState<any[]>([]);
  const [mode, setMode] = useState<'record' | 'upload' | 'text'>(initialRecordId ? 'record' : 'record');
  const [selectedRecordId, setSelectedRecordId] = useState(initialRecordId);
  const [reportText, setReportText] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AiExplanation | null>(null);
  const [viewMode, setViewMode] = useState<'bilingual' | 'en' | 'ta'>(language === 'ta' ? 'bilingual' : 'bilingual');

  useEffect(() => {
    api
      .get('/patients/records')
      .then((res) => {
        const list = res.data.records || [];
        setRecords(list);
        if (!initialRecordId && list.length > 0) {
          const preferred = list.find((r: any) => r.category === 'lab_report' || r.category === 'diagnostic_report') || list[0];
          setSelectedRecordId(preferred.id);
        }
      })
      .catch(() => setRecords([]));
  }, [initialRecordId]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);

    try {
      let response;
      if (mode === 'upload') {
        if (!file) {
          setError('Please select a PDF, PNG, JPG, or TXT medical report file first.');
          setLoading(false);
          return;
        }
        const fd = new FormData();
        fd.append('file', file);
        if (reportText.trim()) fd.append('reportText', reportText.trim());
        response = await api.post('/ai/explain-report', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else if (mode === 'record') {
        if (!selectedRecordId) {
          setError('Please choose one of your saved medical records to explain.');
          setLoading(false);
          return;
        }
        response = await api.post('/ai/explain-report', {
          recordId: selectedRecordId,
          reportText: reportText.trim() || undefined,
        });
      } else {
        if (reportText.trim().length < 15) {
          setError('Please paste at least 15 characters of medical report text.');
          setLoading(false);
          return;
        }
        response = await api.post('/ai/explain-report', {
          reportText: reportText.trim(),
        });
      }

      setResult(response.data.explanation);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">{t('ai.title')}</h2>
        <p className="text-sm text-slate-600 mt-0.5">{t('ai.subtitle')}</p>
      </div>

      {/* Prominent Clinical Safety Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-950">{t('ai.safetyHeader')}</p>
          <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">{t('ai.safetyBody')}</p>
        </div>
      </div>

      {/* Input Source Form */}
      <form onSubmit={handleAnalyze} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'record', label: 'Select Saved Record', icon: FileText },
            { id: 'upload', label: 'Upload PDF / Image / TXT', icon: Upload },
            { id: 'text', label: 'Paste Report Text', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id as any);
                  setError('');
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-sky-800 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {mode === 'record' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Choose a Medical Record from Your Profile
            </label>
            {records.length === 0 ? (
              <p className="text-sm text-slate-500">No medical records saved yet. Use Upload or Paste Text instead.</p>
            ) : (
              <select
                value={selectedRecordId}
                onChange={(e) => setSelectedRecordId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {records.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.recordDate} · {r.title} ({r.category.replace(/_/g, ' ')})
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {mode === 'upload' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Upload Medical Report (PDF, PNG, JPG, TXT — max 5 MB)
            </label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-900 hover:file:bg-sky-100"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {mode === 'text'
              ? 'Paste Lab Results or Clinical Report Text'
              : 'Optional Additional Context / Questions (e.g., lab values to clarify)'}
          </label>
          <textarea
            rows={mode === 'text' ? 5 : 2}
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="Example: Fasting Total Cholesterol: 184 mg/dL, LDL: 108 mg/dL, HDL: 52 mg/dL, HbA1c: 5.4%, eGFR > 90..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-800 hover:bg-sky-900 disabled:opacity-60 rounded-lg"
        >
          <Sparkles className="w-4 h-4" />
          {loading ? t('ai.analyzing') : t('ai.analyzeButton')}
        </button>
      </form>

      {/* Structured AI Output */}
      {result && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-semibold text-teal-700 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5" />
                  AI-Generated Educational Explanation · {result.sourceLabel}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  Generated {new Date(result.generatedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'bilingual', label: t('ai.tabBilingual') },
                  { id: 'en', label: t('ai.tabEnglish') },
                  { id: 'ta', label: t('ai.tabTamil') },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id as any)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                      viewMode === tab.id
                        ? 'bg-teal-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Plain-Language Explanation */}
            <div className={`grid gap-5 ${viewMode === 'bilingual' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
              {(viewMode === 'bilingual' || viewMode === 'en') && (
                <div>
                  <p className="text-xs font-semibold text-sky-900 uppercase tracking-wide">Simple English Summary</p>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{result.englishExplanation}</p>
                </div>
              )}
              {(viewMode === 'bilingual' || viewMode === 'ta') && (
                <div>
                  <p className="text-xs font-semibold text-teal-800 uppercase tracking-wide">தமிழ் விளக்கம் (Tamil Summary)</p>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed">{result.tamilExplanation}</p>
                </div>
              )}
            </div>

            {/* Extracted Findings */}
            {result.extractedTextSummary && (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700">{t('ai.extractedTitle')}</p>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{result.extractedTextSummary}</p>
              </div>
            )}
          </div>

          {/* Key Terms Glossary */}
          {result.keyTerms.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-4">{t('ai.termsTitle')}</h3>
              <div className="divide-y divide-slate-100">
                {result.keyTerms.map((item, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-sm font-bold text-slate-900">{item.term}</p>
                    {(viewMode === 'bilingual' || viewMode === 'en') && (
                      <p className="text-sm text-slate-700 mt-1">{item.englishMeaning}</p>
                    )}
                    {(viewMode === 'bilingual' || viewMode === 'ta') && (
                      <p className="text-sm text-teal-900 mt-1">{item.tamilMeaning}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Sections */}
          {result.keySections.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-4">{t('ai.sectionsTitle')}</h3>
              <div className="divide-y divide-slate-100">
                {result.keySections.map((sec, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-sm font-semibold text-slate-900">{sec.heading}</p>
                    {(viewMode === 'bilingual' || viewMode === 'en') && (
                      <p className="text-sm text-slate-600 mt-1">{sec.englishSummary}</p>
                    )}
                    {(viewMode === 'bilingual' || viewMode === 'ta') && (
                      <p className="text-sm text-teal-900 mt-1">{sec.tamilSummary}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Questions for Doctor */}
          {result.doctorDiscussionPoints.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-sky-800" />
                {t('ai.doctorQuestionsTitle')}
              </h3>
              <ul className="space-y-3">
                {result.doctorDiscussionPoints.map((pt, idx) => (
                  <li key={idx} className="text-sm text-slate-700 pl-4 border-l-2 border-slate-200">
                    {(viewMode === 'bilingual' || viewMode === 'en') && <p>{pt.english}</p>}
                    {(viewMode === 'bilingual' || viewMode === 'ta') && (
                      <p className="text-teal-900 mt-0.5">{pt.tamil}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Mandatory Footer Disclaimer */}
          <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-1">
            <p>{result.disclaimer.english}</p>
            <p className="text-slate-700">{result.disclaimer.tamil}</p>
          </div>
        </div>
      )}
    </div>
  );
}
