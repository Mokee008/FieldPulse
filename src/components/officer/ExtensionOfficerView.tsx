import React, { useState } from 'react';
import { MapPin, CheckCircle2, AlertTriangle, ShieldAlert, ClipboardList, Upload } from 'lucide-react';
import { DISTRICT_PROFILES, getCrop, getDistrict } from '../../data/agronomyData.ts';
import { ZONE_TA } from '../../data/entityTamil.ts';
import { tr, pick, type TranslationKey } from '../../i18n/index.ts';
import { uploadCsvToServer, type LiveGroundwaterRow } from '../../services/liveDataClient.ts';
import type { DistrictProfile, Language, OutbreakReport } from '../../types/fieldpulse.ts';

interface ExtensionOfficerViewProps {
  language: Language;
  outbreakReports: OutbreakReport[];
  groundwaterByDistrict: Record<string, LiveGroundwaterRow>;
  onUpdateReportStatus: (id: string, status: OutbreakReport['status']) => void;
  onCsvUploaded: () => void;
}

const CSV_TEMPLATES: Record<'mandi' | 'groundwater' | 'fertilizers', string> = {
  mandi: 'district_id,crop_id,market_name,modal_price_qtl,arrivals_tonnes\nthanjavur,paddy,Thanjavur APMC,2480,120\ncoimbatore,cotton,Pollachi Market,7450,35',
  groundwater: 'district_id,station_id,depth_mbgl,extraction_stage_pct\nsalem,TN-WRD-SAL-01,23.4,141\nthanjavur,TN-WRD-THA-01,8.1,79',
  fertilizers: 'code,bag_weight_kg,subsidized_price_inr,effective_from\nUREA,45,266.5,2026-04-01\nDAP,50,1350,2026-04-01',
};

export const ExtensionOfficerView: React.FC<ExtensionOfficerViewProps> = ({
  language,
  outbreakReports,
  groundwaterByDistrict,
  onUpdateReportStatus,
  onCsvUploaded,
}) => {
  const isTa = language === 'ta';
  const [selectedId, setSelectedId] = useState<string>(DISTRICT_PROFILES[2].id);
  const [dataset, setDataset] = useState<'mandi' | 'groundwater' | 'fertilizers'>('mandi');
  const [csvText, setCsvText] = useState('');
  const [uploadMsg, setUploadMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const getDistrictRiskCount = (distId: string) =>
    outbreakReports.filter(r => r.districtId === distId).length;

  const liveStage = (d: DistrictProfile) =>
    groundwaterByDistrict[d.id]?.extraction_stage_pct ?? d.extractionStagePercent;
  const liveDepth = (d: DistrictProfile) =>
    groundwaterByDistrict[d.id]?.depth_mbgl ?? d.waterTableMbgl;
  const liveCat = (d: DistrictProfile) =>
    groundwaterByDistrict[d.id]?.cgwb_category ?? d.cgwbCategory;

  const getPriorityScore = (d: DistrictProfile) =>
    Math.round(liveStage(d) * 0.55 + getDistrictRiskCount(d.id) * 18 + (d.sensorConfidence.includes('Low') ? 10 : 0));

  const ranked = [...DISTRICT_PROFILES].sort((a, b) => getPriorityScore(b) - getPriorityScore(a));
  const selected = getDistrict(selectedId);
  const selectedReports = outbreakReports.filter(r => r.districtId === selected.id);

  const markerColor = (d: DistrictProfile) => {
    const hasSevere = outbreakReports.some(r => r.districtId === d.id && r.severity === 'Severe');
    if (hasSevere || liveCat(d) === 'Over-Exploited') return '#b5542c';
    if (liveCat(d) === 'Critical') return '#d89b21';
    if (liveCat(d) === 'Semi-Critical') return '#5e9654';
    return '#2e6b25';
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;
    try {
      const out = await uploadCsvToServer(dataset, csvText);
      setUploadMsg({ ok: true, text: tr(language, 'officer.uploadSuccess', { rows: out.rowsUpserted }) });
      onCsvUploaded();
    } catch (err: any) {
      setUploadMsg({ ok: false, text: tr(language, 'officer.uploadError', { msg: err?.message ?? String(err) }) });
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="almanac-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-terra-600 font-semibold">
            {tr(language, 'officer.badge')}
          </span>
          <h1 className="text-2xl font-serif font-bold text-loam-900 mt-0.5">{tr(language, 'officer.title')}</h1>
          <p className="text-xs text-loam-600 mt-1">{tr(language, 'officer.subtitle')}</p>
        </div>
        <div className="flex gap-2 text-xs">
          <div className="px-3 py-2 rounded-2xl bg-terra-50 border border-terra-200 text-terra-700 font-bold">
            {tr(language, 'officer.overExploitedCount', {
              count: DISTRICT_PROFILES.filter(d => liveCat(d) === 'Over-Exploited').length,
            })}
          </div>
          <div className="px-3 py-2 rounded-2xl bg-harvest-50 border border-harvest-200 text-harvest-600 font-bold">
            {tr(language, 'officer.pendingReviews', {
              count: outbreakReports.filter(r => r.status !== 'Verified').length,
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 almanac-card rounded-3xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-terra-600" /> {tr(language, 'officer.mapTitle')}
            </h2>
            <div className="flex items-center gap-2.5 text-[10px] font-semibold text-loam-600">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-leaf-600" />{tr(language, 'officer.legendSafe')}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-harvest-400" />{tr(language, 'officer.legendCritical')}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-terra-500" />{tr(language, 'officer.legendAlert')}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#eef4ed] via-[#f4efe2] to-[#e9dec7] border border-parchment-300 h-[360px] p-2">
            <svg viewBox="76.4 7.7 4.1 5.8" className="w-full h-full select-none">
              <defs>
                <pattern id="fp-sparse" width="0.12" height="0.12" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="0" x2="0" y2="0.12" stroke="#664f38" strokeWidth="0.02" opacity="0.5" />
                </pattern>
              </defs>

              {DISTRICT_PROFILES.map(d => {
                const isSel = d.id === selected.id;
                const col = markerColor(d);
                const reps = getDistrictRiskCount(d.id);
                const x = d.lng;
                const y = 13.7 - (d.lat - 7.8);

                return (
                  <g key={d.id} onClick={() => setSelectedId(d.id)} className="cursor-pointer">
                    <circle
                      cx={x}
                      cy={y}
                      r={isSel ? 0.40 : 0.25 + reps * 0.05}
                      fill={col}
                      fillOpacity={isSel ? 0.42 : 0.22}
                      stroke={col}
                      strokeWidth={isSel ? 0.032 : 0.015}
                    />
                    {d.sensorConfidence.includes('Low') && (
                      <circle cx={x} cy={y} r={0.25} fill="url(#fp-sparse)" />
                    )}
                    <circle cx={x} cy={y} r={isSel ? 0.095 : 0.068} fill={col} stroke="#fff" strokeWidth="0.02" />
                    <text x={x} y={y - 0.13} textAnchor="middle" fontSize="0.115" fontWeight={isSel ? '700' : '500'} fill="#2a1f15">
                      {pick(language, d.name, d.tamilName)}
                    </text>
                    {reps > 0 && (
                      <text x={x} y={y + 0.19} textAnchor="middle" fontSize="0.075" fontWeight="700" fill="#944020">
                        {tr(language, 'officer.alertsBadge', { count: reps })}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="rounded-2xl bg-white border border-parchment-300 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-serif text-lg font-bold text-loam-900">
                {pick(language, selected.name, selected.tamilName)} ({isTa ? (ZONE_TA[selected.zone] ?? selected.zone) : selected.zone})
              </div>
              <div className="text-loam-600">
                {tr(language, 'officer.districtMeta', {
                  category: tr(language, `cgwb.${liveCat(selected)}` as TranslationKey),
                  pct: liveStage(selected),
                  depth: liveDepth(selected),
                  conf: tr(language, `confidence.${selected.sensorConfidence}` as TranslationKey),
                })}
              </div>
            </div>
            <div className="text-right">
              <div className="text-loam-500">{tr(language, 'officer.activeReports')}</div>
              <div className="font-mono font-bold text-terra-600 text-base">{selectedReports.length}</div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 almanac-card rounded-3xl p-5 space-y-3">
          <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-leaf-700" /> {tr(language, 'officer.priorityTitle')}
          </h2>
          <div className="divide-y divide-parchment-200 max-h-[410px] overflow-y-auto pr-1">
            {ranked.map((d, idx) => {
              const score = getPriorityScore(d);
              const alerts = getDistrictRiskCount(d.id);
              return (
                <button
                  key={d.id}
                  onClick={() => setSelectedId(d.id)}
                  className={`w-full text-left py-3 px-2.5 rounded-xl flex items-center justify-between gap-2 transition ${
                    d.id === selected.id ? 'bg-parchment-200/80' : 'hover:bg-parchment-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold flex items-center justify-center ${
                      idx < 3 ? 'bg-terra-500 text-white' : 'bg-parchment-300 text-loam-700'
                    }`}>
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-loam-900">{pick(language, d.name, d.tamilName)}</div>
                      <div className="text-[11px] text-loam-500">
                        {tr(language, `cgwb.${liveCat(d)}` as TranslationKey)} • {tr(language, 'officer.reportCount', { count: alerts })}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-loam-800">{score}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Outbreak Review Queue */}
      <section className="almanac-card rounded-3xl p-5 space-y-3">
        <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-terra-600" /> {tr(language, 'officer.queueTitle')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {outbreakReports.map(rep => (
            <div key={rep.id} className="rounded-2xl bg-white border border-parchment-300 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-loam-900">{rep.threatName}</span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-parchment-200 text-loam-800">
                    {tr(language, `reportStatus.${rep.status}` as TranslationKey)}
                  </span>
                </div>
                <div className="text-xs text-loam-600 mt-1">
                  {pick(language, getDistrict(rep.districtId).name, getDistrict(rep.districtId).tamilName)} • {pick(language, getCrop(rep.cropId).name, getCrop(rep.cropId).tamilName)} • {rep.locationNote}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {rep.status !== 'Verified' && (
                  <button
                    onClick={() => onUpdateReportStatus(rep.id, 'Verified')}
                    className="tap-spring px-3 py-1.5 rounded-xl bg-leaf-600 hover:bg-leaf-700 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> {tr(language, 'officer.verifyBtn')}
                  </button>
                )}
                {rep.status === 'New' && (
                  <button
                    onClick={() => onUpdateReportStatus(rep.id, 'Under Review')}
                    className="tap-spring px-3 py-1.5 rounded-xl bg-harvest-100 hover:bg-harvest-200 text-harvest-600 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> {tr(language, 'officer.flagBtn')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official TN Bulletin CSV Upload Panel */}
      <section className="almanac-card rounded-3xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-serif font-bold text-loam-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-water-700" /> {tr(language, 'officer.uploadTitle')}
            </h2>
            <p className="text-xs text-loam-600">{tr(language, 'officer.uploadSub')}</p>
          </div>
          <button
            type="button"
            onClick={() => setCsvText(CSV_TEMPLATES[dataset])}
            className="text-xs font-semibold text-water-700 hover:underline"
          >
            {tr(language, 'officer.uploadSampleHint')}
          </button>
        </div>

        <form onSubmit={handleUpload} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(['mandi', 'groundwater', 'fertilizers'] as const).map(ds => (
              <button
                key={ds}
                type="button"
                onClick={() => setDataset(ds)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
                  dataset === ds ? 'bg-loam-800 text-white border-loam-900' : 'bg-white border-parchment-300 text-loam-700'
                }`}
              >
                {tr(language, `officer.ds.${ds}` as TranslationKey)}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={e => setCsvText(e.target.value)}
            placeholder={tr(language, 'officer.uploadCsvPlaceholder')}
            className="w-full p-3 rounded-2xl bg-white border border-parchment-300 text-xs font-mono"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="tap-spring touch-target px-5 rounded-xl bg-water-600 hover:bg-water-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> {tr(language, 'officer.uploadBtn')}
            </button>
            {uploadMsg && (
              <span className={`text-xs font-semibold ${uploadMsg.ok ? 'text-leaf-700' : 'text-rose-700'}`}>
                {uploadMsg.text}
              </span>
            )}
          </div>
        </form>
      </section>
    </div>
  );
};
