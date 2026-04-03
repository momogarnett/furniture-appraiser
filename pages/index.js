import { useState, useRef, useCallback } from 'react';
import Head from 'next/head';

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const LOADING_MESSAGES = [
  'Examining joinery and construction details...',
  'Identifying style, period, and provenance...',
  'Searching for comparable sold listings...',
  'Analyzing Fort Worth / DFW market conditions...',
  'Assessing condition and value impact...',
  'Calculating restoration costs...',
  'Building your inspection checklist...',
  'Preparing negotiation strategy...',
  'Finalizing appraisal report...',
];

const TABS = [
  { id: 'overview', emoji: '🔍', label: 'Overview' },
  { id: 'values', emoji: '💰', label: 'Values' },
  { id: 'checklist', emoji: '✓', label: 'Checklist' },
  { id: 'negotiate', emoji: '🤝', label: 'Negotiate' },
  { id: 'restore', emoji: '🔨', label: 'Restore' },
];

const VERDICT_STYLES = {
  'Strong Buy': 'bg-green-700 text-white',
  'Buy': 'bg-green-500 text-white',
  'Neutral': 'bg-amber-500 text-white',
  'Pass': 'bg-red-400 text-white',
  'Strong Pass': 'bg-red-700 text-white',
};

const GRADE_STYLES = {
  'Excellent': 'bg-green-100 text-green-800 border border-green-300',
  'Good': 'bg-green-50 text-green-700 border border-green-200',
  'Fair': 'bg-amber-50 text-amber-700 border border-amber-300',
  'Poor': 'bg-red-50 text-red-700 border border-red-300',
};

const SEVERITY_STYLES = {
  'Major': 'border-l-red-500 bg-red-50',
  'Moderate': 'border-l-amber-400 bg-amber-50',
  'Minor': 'border-l-green-400 bg-green-50',
};

const SEVERITY_BADGE = {
  'Major': 'bg-red-100 text-red-700',
  'Moderate': 'bg-amber-100 text-amber-700',
  'Minor': 'bg-green-100 text-green-700',
};

const FLIP_STYLES = {
  'High': 'text-green-700',
  'Medium': 'text-amber-600',
  'Low': 'text-orange-500',
  'Not Recommended': 'text-red-600',
};

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

// Compress and convert image to base64 (max 1400px on longest side)
async function prepareImage(file) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      const maxDim = 1400;
      let w = img.width;
      let h = img.height;
      if (w > maxDim || h > maxDim) {
        if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
        else { w = Math.round(w * maxDim / h); h = maxDim; }
      }
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      const base64 = canvas.toDataURL('image/jpeg', 0.88).split(',')[1];
      resolve(base64);
    };
    img.src = URL.createObjectURL(file);
  });
}

function fmt(n) {
  if (n === null || n === undefined) return '—';
  return '$' + Number(n).toLocaleString();
}

// ─────────────────────────────────────────────
// SUBCOMPONENTS
// ─────────────────────────────────────────────

function SectionCard({ title, children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-amber-100 overflow-hidden ${className}`}>
      {title && (
        <div className="px-4 pt-4 pb-0">
          <h3 className="font-bold text-amber-900 text-base">{title}</h3>
        </div>
      )}
      <div className="p-4 pt-3">{children}</div>
    </div>
  );
}

function ValueBlock({ label, low, high, most_likely, notes, colorClass = 'bg-stone-50' }) {
  return (
    <div className={`p-3 rounded-xl ${colorClass}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1">{label}</p>
      <p className="text-2xl font-black text-stone-800">
        {fmt(low)} <span className="text-base font-medium text-stone-400">–</span> {fmt(high)}
      </p>
      {most_likely ? (
        <p className="text-sm text-stone-600 mt-0.5">Most likely: <strong>{fmt(most_likely)}</strong></p>
      ) : null}
      {notes && <p className="text-xs text-stone-500 mt-1 leading-relaxed">{notes}</p>}
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────
export default function FurnitureAppraiser() {
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [imageType, setImageType] = useState('image/jpeg');
  const [askingPrice, setAskingPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [appraisal, setAppraisal] = useState(null);
  const [parseError, setParseError] = useState(false);
  const [webSearchUsed, setWebSearchUsed] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [checkedItems, setCheckedItems] = useState({});
  const [negScript, setNegScript] = useState('');
  const [negScriptLoading, setNegScriptLoading] = useState(false);
  const [negScriptShown, setNegScriptShown] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);
  const loadingIntervalRef = useRef(null);

  // ── Image handling ──────────────────────────
  const handleFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setImageFile(file);
    setImageType(file.type);
    setImagePreview(URL.createObjectURL(file));
    setAppraisal(null);
    setError(null);
    setNegScript('');
    setNegScriptShown(false);
    setCheckedItems({});
    const b64 = await prepareImage(file);
    setImageBase64(b64);
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  // ── Appraise ────────────────────────────────
  const handleAppraise = async () => {
    if (!imageBase64) return;
    setLoading(true);
    setError(null);
    setLoadingMsgIdx(0);
    let idx = 0;
    loadingIntervalRef.current = setInterval(() => {
      idx = (idx + 1) % LOADING_MESSAGES.length;
      setLoadingMsgIdx(idx);
    }, 2500);

    try {
      const res = await fetch('/api/appraise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, imageType, askingPrice: askingPrice || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Appraisal failed');
      setAppraisal(data.appraisal);
      setParseError(data.parseError || false);
      setWebSearchUsed(data.webSearchUsed || false);
      setActiveTab('overview');
    } catch (err) {
      setError(err.message);
    } finally {
      clearInterval(loadingIntervalRef.current);
      setLoading(false);
    }
  };

  // ── Negotiation script ──────────────────────
  const handleGenerateScript = async () => {
    setNegScriptLoading(true);
    setNegScriptShown(true);
    try {
      const res = await fetch('/api/negotiation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appraisal, askingPrice }),
      });
      const data = await res.json();
      setNegScript(data.script || 'Could not generate script.');
    } catch {
      setNegScript('Error generating script. Please try again.');
    } finally {
      setNegScriptLoading(false);
    }
  };

  // ── Checklist toggle ────────────────────────
  const toggleCheck = (key) =>
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));

  // ── Reset ────────────────────────────────────
  const handleReset = () => {
    setImageFile(null);
    setImagePreview(null);
    setImageBase64(null);
    setAskingPrice('');
    setAppraisal(null);
    setError(null);
    setNegScript('');
    setNegScriptShown(false);
    setCheckedItems({});
  };

  // ── Derived data helpers ─────────────────────
  const id = appraisal?.piece_identification || {};
  const cond = appraisal?.condition_assessment || {};
  const mkt = appraisal?.market_values || {};
  const rec = appraisal?.purchase_recommendation || {};
  const neg = appraisal?.negotiation_strategy || {};
  const checklist = appraisal?.inspection_checklist || {};
  const restoreData = appraisal?.restoration_analysis || {};
  const flip = restoreData?.flip_analysis || {};

  // Group checklist by category
  const checksByCategory = {};
  (checklist.checks || []).forEach((check, i) => {
    const cat = check.category || 'General';
    if (!checksByCategory[cat]) checksByCategory[cat] = [];
    checksByCategory[cat].push({ ...check, idx: i });
  });

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────
  return (
    <>
      <Head>
        <title>Furniture Appraiser — Fort Worth</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <meta name="description" content="AI-powered antique and vintage furniture appraiser for the Fort Worth / DFW market" />
        <meta name="theme-color" content="#78350f" />
      </Head>

      <div className="min-h-screen bg-amber-50">
        {/* ── HEADER ── */}
        <header className="bg-amber-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-10 shadow-md">
          <div>
            <h1 className="text-base font-bold tracking-wide leading-tight">🪑 Furniture Appraiser</h1>
            <p className="text-amber-300 text-xs leading-tight">Fort Worth / DFW Market • Claude AI</p>
          </div>
          {appraisal && (
            <button
              onClick={handleReset}
              className="text-xs border border-amber-600 text-amber-200 hover:bg-amber-800 rounded-lg px-3 py-1.5 transition-colors"
            >
              + New Piece
            </button>
          )}
        </header>

        <main className="max-w-xl mx-auto px-3 pb-10">

          {/* ════════════════════════════════════════
              UPLOAD SCREEN
          ════════════════════════════════════════ */}
          {!appraisal && !loading && (
            <div className="mt-5 space-y-4">
              {/* Drop zone */}
              <div
                className={`border-2 border-dashed rounded-2xl text-center cursor-pointer transition-all ${
                  isDragging ? 'border-amber-500 bg-amber-100 scale-[0.99]' : 'border-amber-300 bg-white'
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
              >
                {imagePreview ? (
                  <div className="p-3">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="max-h-72 mx-auto rounded-xl shadow-md object-contain"
                    />
                    <p className="text-amber-600 text-sm mt-2">Tap to change photo</p>
                  </div>
                ) : (
                  <div className="py-12 px-6">
                    <div className="text-5xl mb-3">📸</div>
                    <p className="text-amber-800 font-semibold text-lg">Take or Upload a Photo</p>
                    <p className="text-amber-500 text-sm mt-1">Tap here • Camera • Drag & drop</p>
                    <p className="text-amber-400 text-xs mt-3 max-w-xs mx-auto">
                      For best results: photograph the whole piece first, then any areas of concern
                    </p>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />

              {/* Asking price */}
              <div>
                <label className="block text-sm font-semibold text-amber-900 mb-1.5">
                  Seller's Asking Price
                  <span className="font-normal text-amber-500 ml-1">(optional — helps with negotiation)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500 font-bold text-lg">$</span>
                  <input
                    type="number"
                    placeholder="e.g. 350"
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(e.target.value)}
                    className="w-full pl-8 pr-4 py-3.5 rounded-xl border border-amber-200 bg-white text-stone-800 text-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
              </div>

              {/* Appraise button */}
              {imagePreview && (
                <button
                  onClick={handleAppraise}
                  className="w-full py-4 bg-amber-800 hover:bg-amber-900 active:bg-amber-950 text-white font-bold rounded-2xl text-lg shadow-lg transition-colors"
                >
                  🔍 Appraise This Piece
                </button>
              )}

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                  ⚠️ {error}
                </div>
              )}
            </div>
          )}

          {/* ════════════════════════════════════════
              LOADING SCREEN
          ════════════════════════════════════════ */}
          {loading && (
            <div className="mt-20 text-center px-6">
              <div className="w-14 h-14 mx-auto border-4 border-amber-200 border-t-amber-700 rounded-full animate-spin mb-6" />
              <p className="text-amber-900 font-semibold text-lg">Appraising your piece...</p>
              <p className="text-amber-500 text-sm mt-2 animate-pulse">{LOADING_MESSAGES[loadingMsgIdx]}</p>
              <p className="text-amber-300 text-xs mt-4">This takes 20–40 seconds with live market data</p>
            </div>
          )}

          {/* ════════════════════════════════════════
              RESULTS SCREEN
          ════════════════════════════════════════ */}
          {appraisal && !loading && (
            <div className="mt-4">

              {/* Parse error fallback */}
              {parseError && (
                <div className="mb-4 p-4 bg-amber-50 border border-amber-300 rounded-xl">
                  <p className="text-amber-800 text-sm font-medium">⚠️ Structured display unavailable — showing raw appraisal</p>
                  <pre className="text-xs text-stone-600 mt-2 whitespace-pre-wrap font-mono overflow-auto max-h-96">
                    {appraisal.raw}
                  </pre>
                </div>
              )}

              {!parseError && (
                <>
                  {/* Piece header card */}
                  <div className="bg-amber-900 rounded-2xl p-4 text-white shadow-md mb-4">
                    <div className="flex items-start gap-3">
                      {imagePreview && (
                        <img
                          src={imagePreview}
                          alt="Piece"
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border-2 border-amber-700"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-amber-400 text-xs font-medium uppercase tracking-wide">{id.furniture_type}</p>
                        <h2 className="text-lg font-bold leading-tight mt-0.5">{id.style}</h2>
                        <p className="text-amber-300 text-sm">{id.period}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {id.classification && (
                        <span className="text-xs bg-amber-700 text-amber-100 px-2 py-1 rounded-full">
                          {id.classification}
                        </span>
                      )}
                      {cond.overall_grade && (
                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${GRADE_STYLES[cond.overall_grade] || 'bg-stone-100 text-stone-700'}`}>
                          {cond.overall_grade} Condition
                        </span>
                      )}
                      {webSearchUsed && (
                        <span className="text-xs bg-blue-700 text-blue-100 px-2 py-1 rounded-full">
                          🌐 Live Market Data
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tab bar */}
                  <div className="flex bg-white rounded-2xl shadow-sm border border-amber-100 overflow-hidden mb-4">
                    {TABS.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-xs font-medium transition-colors ${
                          activeTab === tab.id
                            ? 'bg-amber-800 text-white'
                            : 'text-amber-700 hover:bg-amber-50'
                        }`}
                      >
                        <span className="text-base leading-none">{tab.emoji}</span>
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* ── TAB: OVERVIEW ── */}
                  {activeTab === 'overview' && (
                    <div className="space-y-4">
                      <SectionCard title="Piece Identification">
                        <p className="text-stone-700 text-sm leading-relaxed">{id.description}</p>
                        {(id.origin || id.wood_type) && (
                          <div className="grid grid-cols-2 gap-3 mt-3">
                            {id.origin && (
                              <div>
                                <p className="text-xs text-stone-400 uppercase">Origin</p>
                                <p className="text-sm font-medium text-stone-700">{id.origin}</p>
                              </div>
                            )}
                            {id.wood_type && (
                              <div>
                                <p className="text-xs text-stone-400 uppercase">Wood / Veneer</p>
                                <p className="text-sm font-medium text-stone-700">{id.wood_type}</p>
                              </div>
                            )}
                          </div>
                        )}
                        {id.construction_notes && (
                          <div className="mt-3 p-3 bg-amber-50 rounded-lg">
                            <p className="text-xs font-medium text-amber-700">Construction Details</p>
                            <p className="text-xs text-stone-600 mt-0.5">{id.construction_notes}</p>
                          </div>
                        )}
                        {id.classification_reasoning && (
                          <div className="mt-3 p-3 bg-stone-50 rounded-lg">
                            <p className="text-xs font-medium text-stone-500 uppercase tracking-wide">
                              Why {id.classification}?
                            </p>
                            <p className="text-xs text-stone-600 mt-0.5">{id.classification_reasoning}</p>
                          </div>
                        )}
                      </SectionCard>

                      <SectionCard title="Condition Report">
                        <p className="text-stone-700 text-sm leading-relaxed mb-3">{cond.condition_summary}</p>

                        {(cond.condition_issues || []).length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2">Issues Affecting Value</p>
                            <div className="space-y-2">
                              {cond.condition_issues.map((issue, i) => (
                                <div
                                  key={i}
                                  className={`border-l-4 rounded-r-lg p-3 ${SEVERITY_STYLES[issue.severity] || 'border-l-stone-300 bg-stone-50'}`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-medium text-stone-800">{issue.issue}</p>
                                    <span className={`text-xs px-1.5 py-0.5 rounded shrink-0 font-medium ${SEVERITY_BADGE[issue.severity] || ''}`}>
                                      {issue.severity}
                                    </span>
                                  </div>
                                  {issue.location && <p className="text-xs text-stone-500 mt-0.5">📍 {issue.location}</p>}
                                  {issue.value_impact && <p className="text-xs text-stone-600 mt-1">💰 {issue.value_impact}</p>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(cond.positive_attributes || []).length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2">Positives</p>
                            <div className="space-y-1">
                              {cond.positive_attributes.map((attr, i) => (
                                <div key={i} className="flex gap-2 items-start">
                                  <span className="text-green-500 shrink-0 mt-0.5">✓</span>
                                  <p className="text-sm text-stone-700">{attr}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(cond.what_photo_cannot_show || []).length > 0 && (
                          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl">
                            <p className="text-xs font-semibold text-blue-700 mb-1">👁 Must Verify In Person</p>
                            {cond.what_photo_cannot_show.map((item, i) => (
                              <p key={i} className="text-xs text-blue-600">• {item}</p>
                            ))}
                          </div>
                        )}
                      </SectionCard>
                    </div>
                  )}

                  {/* ── TAB: VALUES ── */}
                  {activeTab === 'values' && (
                    <div className="space-y-4">
                      {/* Verdict */}
                      {rec.verdict && (
                        <div className={`rounded-2xl p-5 text-center shadow-md ${VERDICT_STYLES[rec.verdict] || 'bg-stone-700 text-white'}`}>
                          <p className="text-sm font-medium opacity-80 uppercase tracking-wide">Appraisal Verdict</p>
                          <p className="text-4xl font-black mt-1">{rec.verdict}</p>
                          <p className="text-sm mt-2 opacity-90 leading-relaxed">{rec.summary}</p>
                        </div>
                      )}

                      {/* Values */}
                      <SectionCard title="Market Values">
                        <div className="space-y-3">
                          <ValueBlock
                            label="As-Is Value"
                            low={mkt.as_is_value?.low}
                            high={mkt.as_is_value?.high}
                            most_likely={mkt.as_is_value?.most_likely}
                            notes={mkt.as_is_value?.notes}
                            colorClass="bg-stone-50"
                          />
                          <ValueBlock
                            label="After Restoration"
                            low={mkt.restored_value?.low}
                            high={mkt.restored_value?.high}
                            most_likely={mkt.restored_value?.most_likely}
                            notes={mkt.restored_value?.notes}
                            colorClass="bg-amber-50"
                          />
                          <ValueBlock
                            label="Fully Refinished / Restored"
                            low={mkt.fully_refinished_value?.low}
                            high={mkt.fully_refinished_value?.high}
                            most_likely={mkt.fully_refinished_value?.most_likely}
                            notes={mkt.fully_refinished_value?.notes}
                            colorClass="bg-green-50"
                          />
                        </div>
                        {mkt.market_notes && (
                          <div className="mt-3 p-3 bg-amber-50 border border-amber-100 rounded-xl">
                            <p className="text-xs font-semibold text-amber-700">📍 Fort Worth / DFW Market</p>
                            <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">{mkt.market_notes}</p>
                          </div>
                        )}
                      </SectionCard>

                      {/* Comparables */}
                      {(mkt.comparable_sales || []).length > 0 && (
                        <SectionCard title="Comparable Sold Listings">
                          <div className="space-y-3">
                            {mkt.comparable_sales.map((comp, i) => (
                              <div key={i} className="border-b border-amber-50 pb-3 last:border-0 last:pb-0">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm text-stone-700 flex-1">{comp.description}</p>
                                  <p className="text-lg font-black text-amber-800 shrink-0">{fmt(comp.sale_price)}</p>
                                </div>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-xs text-stone-400">{comp.source}</span>
                                  {comp.sale_date && <span className="text-xs text-stone-300">• {comp.sale_date}</span>}
                                </div>
                                {comp.notes && <p className="text-xs text-stone-500 mt-1">{comp.notes}</p>}
                              </div>
                            ))}
                          </div>
                        </SectionCard>
                      )}

                      {/* Full reasoning */}
                      {rec.reasoning && (
                        <SectionCard title="Appraiser's Reasoning">
                          <p className="text-sm text-stone-700 leading-relaxed">{rec.reasoning}</p>
                          {(rec.key_opportunities || []).length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold text-green-600 uppercase tracking-wide mb-1">Opportunities</p>
                              {rec.key_opportunities.map((o, i) => (
                                <p key={i} className="text-sm text-stone-700 flex gap-2"><span>✓</span>{o}</p>
                              ))}
                            </div>
                          )}
                          {(rec.key_risks || []).length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold text-red-500 uppercase tracking-wide mb-1">Risks</p>
                              {rec.key_risks.map((r, i) => (
                                <p key={i} className="text-sm text-stone-700 flex gap-2"><span>⚠️</span>{r}</p>
                              ))}
                            </div>
                          )}
                        </SectionCard>
                      )}
                    </div>
                  )}

                  {/* ── TAB: CHECKLIST ── */}
                  {activeTab === 'checklist' && (
                    <div className="space-y-4">
                      <div className="bg-amber-900 text-white rounded-2xl p-4">
                        <p className="font-semibold">🔍 In-Person Inspection</p>
                        {checklist.intro && (
                          <p className="text-amber-300 text-xs mt-1 leading-relaxed">{checklist.intro}</p>
                        )}
                        <p className="text-amber-400 text-xs mt-2">Tap items to check them off as you inspect.</p>
                      </div>

                      {Object.entries(checksByCategory).map(([category, items]) => (
                        <div key={category} className="bg-white rounded-2xl shadow-sm border border-amber-100 overflow-hidden">
                          <div className="bg-amber-100 px-4 py-2">
                            <h3 className="font-bold text-amber-900 text-sm">{category}</h3>
                          </div>
                          {items.map((check) => (
                            <div
                              key={check.idx}
                              className={`p-4 border-b border-amber-50 last:border-0 cursor-pointer active:bg-amber-50 transition-colors ${
                                check.deal_breaker ? 'bg-red-50' : ''
                              }`}
                              onClick={() => toggleCheck(check.idx)}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`w-5 h-5 rounded-md border-2 shrink-0 mt-0.5 flex items-center justify-center transition-colors ${
                                  checkedItems[check.idx]
                                    ? 'bg-green-500 border-green-500'
                                    : 'border-stone-300'
                                }`}>
                                  {checkedItems[check.idx] && (
                                    <span className="text-white text-xs font-black">✓</span>
                                  )}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <p className={`text-sm font-medium ${checkedItems[check.idx] ? 'line-through text-stone-400' : 'text-stone-800'}`}>
                                      {check.item}
                                    </p>
                                    {check.deal_breaker && (
                                      <span className="text-xs bg-red-100 text-red-700 font-medium px-1.5 py-0.5 rounded shrink-0">
                                        Deal Breaker
                                      </span>
                                    )}
                                  </div>
                                  {check.how_to_check && (
                                    <p className="text-xs text-stone-500 mt-0.5">How: {check.how_to_check}</p>
                                  )}
                                  {check.good_sign && (
                                    <p className="text-xs text-green-600 mt-0.5">✓ Good: {check.good_sign}</p>
                                  )}
                                  {check.red_flag && (
                                    <p className="text-xs text-red-600 mt-0.5">⚠ Flag: {check.red_flag}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}

                      {(appraisal.additional_photos_needed || []).length > 0 && (
                        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                          <p className="text-sm font-semibold text-blue-800 mb-2">📷 Additional Photos That Would Help</p>
                          {appraisal.additional_photos_needed.map((p, i) => (
                            <p key={i} className="text-sm text-blue-700">• {p}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── TAB: NEGOTIATE ── */}
                  {activeTab === 'negotiate' && (
                    <div className="space-y-4">
                      {/* Price targets */}
                      <SectionCard title="Your Price Targets">
                        <div className="grid grid-cols-3 gap-2">
                          <div className="text-center p-3 bg-green-50 rounded-xl">
                            <p className="text-xs font-semibold text-green-600">Open With</p>
                            <p className="text-xl font-black text-green-800 mt-0.5">{fmt(neg.opening_offer)}</p>
                          </div>
                          <div className="text-center p-3 bg-amber-50 rounded-xl">
                            <p className="text-xs font-semibold text-amber-600">Target</p>
                            <p className="text-xl font-black text-amber-800 mt-0.5">{fmt(neg.target_price)}</p>
                          </div>
                          <div className="text-center p-3 bg-red-50 rounded-xl">
                            <p className="text-xs font-semibold text-red-500">Walk Away</p>
                            <p className="text-xl font-black text-red-700 mt-0.5">{fmt(neg.walk_away_price)}</p>
                          </div>
                        </div>
                        {neg.asking_price_assessment && (
                          <div className="mt-3 p-3 bg-stone-50 rounded-xl">
                            <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide">Asking Price Assessment</p>
                            <p className="text-sm text-stone-700 mt-0.5">{neg.asking_price_assessment}</p>
                          </div>
                        )}
                        {neg.opening_offer_reasoning && (
                          <div className="mt-3 p-3 bg-amber-50 rounded-xl">
                            <p className="text-xs font-semibold text-amber-700">Why Start Here</p>
                            <p className="text-xs text-stone-600 mt-0.5">{neg.opening_offer_reasoning}</p>
                          </div>
                        )}
                      </SectionCard>

                      {/* Leverage */}
                      {(neg.leverage_points || []).length > 0 && (
                        <SectionCard title="Your Leverage Points">
                          <p className="text-xs text-stone-400 mb-2">Specific issues you can diplomatically name to justify a lower offer.</p>
                          <div className="space-y-2">
                            {neg.leverage_points.map((point, i) => (
                              <div key={i} className="flex gap-2 items-start">
                                <span className="text-amber-400 shrink-0 font-bold">•</span>
                                <p className="text-sm text-stone-700">{point}</p>
                              </div>
                            ))}
                          </div>
                        </SectionCard>
                      )}

                      {/* Tactics */}
                      {(neg.negotiation_tactics || []).length > 0 && (
                        <SectionCard title="Tactics">
                          <div className="space-y-2">
                            {neg.negotiation_tactics.map((tactic, i) => (
                              <div key={i} className="flex gap-3 items-start pb-2 border-b border-amber-50 last:border-0">
                                <span className="font-bold text-amber-600 shrink-0">{i + 1}.</span>
                                <p className="text-sm text-stone-700">{tactic}</p>
                              </div>
                            ))}
                          </div>
                        </SectionCard>
                      )}

                      {/* Negotiation script */}
                      {!negScriptShown && (
                        <button
                          onClick={handleGenerateScript}
                          className="w-full py-4 bg-amber-700 hover:bg-amber-800 active:bg-amber-900 text-white font-bold rounded-2xl text-base shadow-md transition-colors"
                        >
                          ✍️ Generate Negotiation Script
                        </button>
                      )}

                      {negScriptShown && (
                        <SectionCard title="Your Negotiation Script">
                          {negScriptLoading ? (
                            <div className="text-center py-8">
                              <div className="w-8 h-8 mx-auto border-3 border-amber-200 border-t-amber-700 rounded-full animate-spin mb-3" />
                              <p className="text-amber-600 text-sm">Writing your script...</p>
                            </div>
                          ) : (
                            <div className="bg-stone-50 rounded-xl p-4 text-sm text-stone-700 leading-relaxed whitespace-pre-wrap">
                              {negScript}
                            </div>
                          )}
                        </SectionCard>
                      )}
                    </div>
                  )}

                  {/* ── TAB: RESTORE ── */}
                  {activeTab === 'restore' && (
                    <div className="space-y-4">
                      {/* Flip summary */}
                      {flip.flip_potential && (
                        <SectionCard title="Flip Analysis">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm text-stone-500">Flip Potential</p>
                            <p className={`text-xl font-black ${FLIP_STYLES[flip.flip_potential] || 'text-stone-700'}`}>
                              {flip.flip_potential}
                            </p>
                          </div>
                          {flip.flip_strategy && (
                            <p className="text-sm text-stone-700 leading-relaxed mb-3">{flip.flip_strategy}</p>
                          )}
                          <div className="grid grid-cols-2 gap-2">
                            <div className="p-3 bg-green-50 rounded-xl text-center">
                              <p className="text-xs text-green-600 font-semibold">Buy At</p>
                              <p className="text-xl font-black text-green-800">{fmt(flip.buy_at_price)}</p>
                            </div>
                            <div className="p-3 bg-amber-50 rounded-xl text-center">
                              <p className="text-xs text-amber-600 font-semibold">Sell At</p>
                              <p className="text-xl font-black text-amber-800">{fmt(flip.sell_at_price)}</p>
                            </div>
                            <div className="p-3 bg-stone-50 rounded-xl text-center">
                              <p className="text-xs text-stone-400 font-semibold">Est. Costs</p>
                              <p className="text-xl font-black text-stone-700">{fmt(flip.estimated_costs)}</p>
                            </div>
                            <div className={`p-3 rounded-xl text-center ${(flip.estimated_profit || 0) >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
                              <p className="text-xs font-semibold text-stone-400">Est. Profit</p>
                              <p className={`text-xl font-black ${(flip.estimated_profit || 0) >= 0 ? 'text-green-800' : 'text-red-700'}`}>
                                {fmt(flip.estimated_profit)}
                              </p>
                            </div>
                          </div>
                          {flip.time_to_sell && (
                            <p className="text-xs text-stone-500 mt-3">⏱ Time to sell: {flip.time_to_sell}</p>
                          )}
                          {(flip.best_selling_venues || []).length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2">Best Venues in DFW</p>
                              <div className="flex flex-wrap gap-2">
                                {flip.best_selling_venues.map((v, i) => (
                                  <span key={i} className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-medium">
                                    {v}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </SectionCard>
                      )}

                      {/* Restoration tasks */}
                      {(restoreData.restoration_tasks || []).length > 0 && (
                        <SectionCard title="Restoration Breakdown">
                          {restoreData.total_restoration_estimate && (
                            <p className="text-sm text-stone-500 mb-3">
                              Total estimate:{' '}
                              <strong className="text-stone-700">
                                {fmt(restoreData.total_restoration_estimate.low)} – {fmt(restoreData.total_restoration_estimate.high)}
                              </strong>
                              {restoreData.total_restoration_estimate.notes && (
                                <span className="text-xs text-stone-400 block mt-0.5">
                                  {restoreData.total_restoration_estimate.notes}
                                </span>
                              )}
                            </p>
                          )}
                          <div className="space-y-3">
                            {restoreData.restoration_tasks.map((task, i) => (
                              <div key={i} className="border-b border-amber-50 pb-3 last:border-0">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-medium text-stone-800">{task.task}</p>
                                  {task.diy_possible && (
                                    <span className="text-xs bg-green-100 text-green-700 font-medium px-1.5 py-0.5 rounded shrink-0">
                                      DIY OK
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-3 mt-1">
                                  {task.estimated_cost_diy && (
                                    <p className="text-xs text-stone-500">DIY: <strong>{task.estimated_cost_diy}</strong></p>
                                  )}
                                  {task.estimated_cost_professional && (
                                    <p className="text-xs text-stone-500">Pro (DFW): <strong>{task.estimated_cost_professional}</strong></p>
                                  )}
                                </div>
                                {task.notes && (
                                  <p className="text-xs text-stone-400 mt-1">{task.notes}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </SectionCard>
                      )}
                    </div>
                  )}

                  {/* Appraise another */}
                  <button
                    onClick={handleReset}
                    className="w-full mt-6 py-3.5 border-2 border-amber-800 text-amber-800 font-bold rounded-2xl hover:bg-amber-800 hover:text-white transition-colors"
                  >
                    Appraise Another Piece
                  </button>
                </>
              )}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
