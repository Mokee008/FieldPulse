import React, { useState } from 'react';
import {
  ShieldAlert,
  Camera,
  CheckCircle2,
  AlertOctagon,
  Clock,
  Megaphone,
  Send,
  Stethoscope,
  Leaf,
  FlaskConical,
  Sprout,
  Upload,
} from 'lucide-react';
import { DISEASE_CATALOG, getCrop, getDistrict } from '../../data/agronomyData.ts';
import { DISEASE_TA, SAMPLE_LEAF_TA } from '../../data/entityTamil.ts';
import { DEMO_LEAF_SAMPLES } from '../../data/sampleData.ts';
import { tr, pick, type TranslationKey } from '../../i18n/index.ts';
import {
  matchLeafSignature,
  runSymptomTriage,
  type DiseaseRiskForecast,
  type SprayWindowReport,
  type TriageDiagnosis,
  type TriageInput,
} from '../../engine/diseaseRisk.ts';
import type { DiseaseProfile, FarmPlot, Language, OutbreakReport } from '../../types/fieldpulse.ts';

interface DiseaseShieldViewProps {
  language: Language;
  activePlot: FarmPlot;
  risks: DiseaseRiskForecast[];
  sprayWindow: SprayWindowReport;
  outbreakReports: OutbreakReport[];
  onSubmitOutbreak: (report: Omit<OutbreakReport, 'id' | 'reportedAt' | 'status'>) => void;
}

const RISK_STYLE: Record<DiseaseRiskForecast['riskLevel'], string> = {
  Low: 'bg-leaf-100 text-leaf-800 border-leaf-300',
  Watch: 'bg-harvest-100 text-harvest-600 border-harvest-300',
  High: 'bg-terra-100 text-terra-700 border-terra-300',
  Alert: 'bg-rose-100 text-rose-900 border-rose-300',
};

export const DiseaseShieldView: React.FC<DiseaseShieldViewProps> = ({
  language,
  activePlot,
  risks,
  sprayWindow,
  outbreakReports,
  onSubmitOutbreak,
}) => {
  const isTa = language === 'ta';
  const crop = getCrop(activePlot.cropId);
  const district = getDistrict(activePlot.districtId);

  const [selectedRiskId, setSelectedRiskId] = useState<string>(risks[0]?.disease.id ?? '');
  const [triage, setTriage] = useState<TriageInput>({
    cropId: activePlot.cropId,
    part: 'leaf',
    pattern: 'spots',
    spread: 'patch',
    recentWaterEvent: 'heavy-rain',
  });
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoDiagnoses, setPhotoDiagnoses] = useState<TriageDiagnosis[] | null>(null);
  const [photoNote, setPhotoNote] = useState<string>('');

  const [repThreat, setRepThreat] = useState<string>(risks[0]?.disease.name ?? '');
  const [repLocation, setRepLocation] = useState<string>('');
  const [repSeverity, setRepSeverity] = useState<OutbreakReport['severity']>('Watch');
  const [repSent, setRepSent] = useState(false);

  const activeRisk = risks.find(r => r.disease.id === selectedRiskId) ?? risks[0];
  const symptomResults = runSymptomTriage(DISEASE_CATALOG, { ...triage, cropId: activePlot.cropId });

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreviewUrl(url);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 64, 64);
      const data = ctx.getImageData(0, 0, 64, 64).data;
      let yellow = 0;
      let brown = 0;
      let brightPale = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (r > 180 && g > 180 && b > 165) brightPale++;
        else if (r > 130 && g > 110 && b < 90) yellow++;
        else if (r > 80 && r < 165 && g < 110 && b < 80) brown++;
      }
      let sig: DiseaseProfile['imageSignature']['dominantIssue'] = 'brown-spots';
      if (brightPale > yellow && brightPale > brown && brightPale > 500) sig = 'white-powdery';
      else if (yellow > brown * 1.15) sig = 'yellow-chlorosis';
      setPhotoDiagnoses(matchLeafSignature(DISEASE_CATALOG, activePlot.cropId, sig));
      setPhotoNote(tr(language, 'disease.photoHeuristicNote', { sig }));
    };
    img.src = url;
  };

  const handleSelectSample = (sampleId: string) => {
    const sample = DEMO_LEAF_SAMPLES.find(s => s.id === sampleId);
    if (!sample) return;
    setPhotoPreviewUrl(null);
    setPhotoDiagnoses(matchLeafSignature(DISEASE_CATALOG, activePlot.cropId, sample.simulatedSignature));
    const taSample = SAMPLE_LEAF_TA[sample.id];
    setPhotoNote(
      tr(language, 'disease.sampleTestedNote', {
        label: isTa && taSample ? taSample.label : sample.label,
        cue: isTa && taSample ? taSample.cue : sample.visualCue,
      })
    );
  };

  const handleOutbreakSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitOutbreak({
      districtId: activePlot.districtId,
      cropId: activePlot.cropId,
      threatName: repThreat.trim() || (risks[0]?.disease.name ?? 'Leaf Spots'),
      locationNote: repLocation.trim() || pick(language, `${district.name} farm belt`, `${district.tamilName} வயல் பகுதி`),
      distanceKm: Math.round((1.5 + Math.random() * 5) * 10) / 10,
      severity: repSeverity,
    });
    setRepLocation('');
    setRepSent(true);
    setTimeout(() => setRepSent(false), 2600);
  };

  const levelIcon = (lvl: string) => {
    if (lvl.includes('Cultural')) return <Sprout className="w-4 h-4 text-leaf-700" />;
    if (lvl.includes('Biological')) return <Leaf className="w-4 h-4 text-water-700" />;
    return <FlaskConical className="w-4 h-4 text-terra-600" />;
  };

  const levelLabel = (lvl: string) => {
    if (lvl.includes('Cultural')) return tr(language, 'disease.levelCultural');
    if (lvl.includes('Biological')) return tr(language, 'disease.levelBio');
    return tr(language, 'disease.levelChem');
  };

  const activeTa = activeRisk ? DISEASE_TA[activeRisk.disease.id] : undefined;
  const nextSafeLocalized = `${tr(language, `day.${sprayWindow.nextSafeDayName}` as TranslationKey)} (${sprayWindow.nextSafeDateLabel})`;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 almanac-card rounded-3xl p-5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-terra-600 font-semibold">
            <ShieldAlert className="w-4 h-4" />
            {tr(language, 'disease.badge')}
          </div>
          <h1 className="text-2xl font-serif font-bold text-loam-900 mt-1">
            {tr(language, 'disease.title', { crop: pick(language, crop.name, crop.tamilName) })}
          </h1>
          <p className="text-xs sm:text-sm text-loam-600 mt-1">{tr(language, 'disease.subtitle')}</p>
        </div>

        <div className={`lg:col-span-5 rounded-3xl p-5 border flex flex-col justify-between ${
          sprayWindow.canSprayToday
            ? 'bg-leaf-50 border-leaf-300 text-leaf-900'
            : 'bg-terra-50 border-terra-300 text-terra-700'
        }`}>
          <div className="flex items-start gap-2.5">
            {sprayWindow.canSprayToday ? (
              <CheckCircle2 className="w-6 h-6 text-leaf-600 shrink-0" />
            ) : (
              <AlertOctagon className="w-6 h-6 text-terra-600 shrink-0" />
            )}
            <div>
              <h2 className="font-serif font-bold text-lg leading-tight">
                {sprayWindow.canSprayToday ? tr(language, 'disease.safeToSpray') : tr(language, 'disease.doNotSpray')}
              </h2>
              <ul className="mt-1.5 space-y-1 text-xs text-loam-800">
                {(isTa ? sprayWindow.tamilReasons : sprayWindow.reasons).map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-black/10 flex items-center gap-2 text-xs font-semibold text-loam-800">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              {tr(language, 'disease.nextSafeWindow')}: <strong>{nextSafeLocalized}</strong> ({isTa ? sprayWindow.tamilNextSafeTimeSlot : sprayWindow.nextSafeTimeSlot})
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-lg font-serif font-bold text-loam-900 px-1">{tr(language, 'disease.forecastTitle')}</h2>
          {risks.map(risk => {
            const active = activeRisk?.disease.id === risk.disease.id;
            return (
              <button
                key={risk.disease.id}
                onClick={() => setSelectedRiskId(risk.disease.id)}
                className={`tap-spring w-full text-left rounded-2xl p-4 border transition ${
                  active ? 'bg-white border-loam-700 shadow-md' : 'almanac-card hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-loam-900">
                      {pick(language, risk.disease.name, risk.disease.tamilName)}
                    </div>
                    <div className="text-[11px] text-loam-500">
                      {tr(language, `disease.kind.${risk.disease.kind}` as TranslationKey)} • {tr(language, 'disease.peakDay')} <strong>{tr(language, `day.${risk.peakDayLabel}` as TranslationKey)}</strong>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold font-mono ${RISK_STYLE[risk.riskLevel]}`}>
                    {tr(language, `risk.${risk.riskLevel}` as TranslationKey)} {risk.riskScore}%
                  </span>
                </div>

                <p className="text-xs text-loam-700 mt-2 leading-relaxed">
                  {isTa ? risk.whyTamil : risk.whyPlainLanguage}
                </p>

                <div className="grid grid-cols-7 gap-1 mt-3 items-end h-9">
                  {risk.dailyScores.map((d, i) => (
                    <div key={i} className="flex flex-col items-center gap-0.5 h-full justify-end">
                      <div
                        className={`w-full rounded-t-sm ${
                          d.score >= 76 ? 'bg-rose-500' : d.score >= 56 ? 'bg-terra-500' : d.score >= 34 ? 'bg-harvest-400' : 'bg-leaf-400'
                        }`}
                        style={{ height: `${Math.max(16, d.score)}%` }}
                        title={`${tr(language, `day.${d.dayLabel}` as TranslationKey)}: ${d.score}%`}
                      />
                      <span className="text-[9px] text-loam-400">
                        {tr(language, `day.${d.dayLabel}` as TranslationKey).slice(0, 2)}
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Treatment Ladder */}
        <div className="lg:col-span-7 almanac-card rounded-3xl p-5 space-y-4">
          {activeRisk && (
            <>
              <div className="border-b border-parchment-300 pb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider text-loam-500">
                    {tr(language, 'disease.ladderTitle')}
                  </span>
                  <h3 className="text-xl font-serif font-bold text-loam-900">
                    {pick(language, activeRisk.disease.name, activeRisk.disease.tamilName)}
                  </h3>
                  <p className="text-xs text-loam-600 mt-1">
                    {isTa && activeTa ? activeTa.shortDesc : activeRisk.disease.shortDescription}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <div className="text-loam-500">{tr(language, 'disease.maxLoss')}</div>
                  <div className="font-mono font-bold text-terra-600">
                    {tr(language, 'disease.upToPct', { pct: activeRisk.disease.maxPotentialYieldLossPct })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(isTa && activeTa ? activeTa.symptoms : activeRisk.disease.symptomsChecklist).map((s, i) => (
                  <span key={i} className="text-xs bg-parchment-100 border border-parchment-300 px-3 py-1 rounded-full text-loam-700">
                    • {s}
                  </span>
                ))}
              </div>

              <div className="space-y-3">
                {activeRisk.disease.treatments.map((step, idx) => (
                  <div
                    key={step.level}
                    className={`rounded-2xl p-4 border ${
                      idx === 0
                        ? 'bg-leaf-50/70 border-leaf-200'
                        : idx === 1
                        ? 'bg-water-50/70 border-water-200'
                        : 'bg-terra-50/70 border-terra-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-loam-900">
                        {levelIcon(step.level)}
                        {tr(language, 'disease.stepLabel', { num: idx + 1, level: levelLabel(step.level) })}
                      </span>
                      <span className="text-xs font-mono font-semibold text-loam-700">
                        {step.costPerAcreInr === 0 ? tr(language, 'common.free') : `~₹${step.costPerAcreInr}${tr(language, 'common.perAcre')}`}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-loam-900">
                      {pick(language, step.action, step.tamilAction)}
                    </div>
                    <p className="text-xs text-loam-700 mt-1">
                      {isTa && activeTa?.details[idx] ? activeTa.details[idx] : step.detail}
                    </p>
                    {step.activeIngredient && (
                      <div className="mt-2 pt-2 border-t border-terra-200/70 text-[11px] text-loam-800 space-y-0.5">
                        <div><strong>{tr(language, 'disease.activeClass')}</strong> {isTa && activeTa?.ingredients ? activeTa.ingredients : step.activeIngredient}</div>
                        <div><strong>{tr(language, 'disease.dilution')}</strong> {isTa && activeTa?.dilution ? activeTa.dilution : step.dilutionGuide}</div>
                        <div><strong>{tr(language, 'disease.safetyPpe')}</strong> {isTa && activeTa?.ppe ? activeTa.ppe : step.ppeReminder}</div>
                        {step.phiDays && <div className="text-terra-700 font-semibold">{tr(language, 'disease.phiWait', { days: step.phiDays })}</div>}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-loam-500 italic">{tr(language, 'common.confirmOfficer')}</p>
            </>
          )}
        </div>
      </div>

      {/* Symptom Checker + Leaf Photo Check */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="almanac-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-leaf-700" />
            <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'disease.symptomTitle')}</h2>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="font-bold text-loam-700 mb-1.5">{tr(language, 'disease.q1')}</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['leaf', 'stem', 'root', 'fruit'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => setTriage({ ...triage, part: p })}
                    className={`tap-spring py-2 rounded-xl border font-semibold ${
                      triage.part === p ? 'bg-loam-800 text-white border-loam-900' : 'bg-white border-parchment-300 text-loam-700'
                    }`}
                  >
                    {tr(language, `disease.part.${p}` as TranslationKey)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-bold text-loam-700 mb-1.5">{tr(language, 'disease.q2')}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['spots', 'yellowing', 'holes', 'wilting', 'powdery', 'webbing'] as const).map(pat => (
                  <button
                    key={pat}
                    onClick={() => setTriage({ ...triage, pattern: pat })}
                    className={`tap-spring py-2 rounded-xl border font-semibold ${
                      triage.pattern === pat ? 'bg-loam-800 text-white border-loam-900' : 'bg-white border-parchment-300 text-loam-700'
                    }`}
                  >
                    {tr(language, `disease.pattern.${pat}` as TranslationKey)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="font-bold text-loam-700 mb-1.5">{tr(language, 'disease.q3')}</div>
                <select
                  value={triage.spread}
                  onChange={e => setTriage({ ...triage, spread: e.target.value as TriageInput['spread'] })}
                  className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 font-medium"
                >
                  <option value="single">{tr(language, 'disease.spread.single')}</option>
                  <option value="patch">{tr(language, 'disease.spread.patch')}</option>
                  <option value="field">{tr(language, 'disease.spread.field')}</option>
                </select>
              </div>
              <div>
                <div className="font-bold text-loam-700 mb-1.5">{tr(language, 'disease.q4')}</div>
                <select
                  value={triage.recentWaterEvent}
                  onChange={e => setTriage({ ...triage, recentWaterEvent: e.target.value as TriageInput['recentWaterEvent'] })}
                  className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 font-medium"
                >
                  <option value="heavy-rain">{tr(language, 'disease.weather.heavy-rain')}</option>
                  <option value="normal">{tr(language, 'disease.weather.normal')}</option>
                  <option value="dry">{tr(language, 'disease.weather.dry')}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-parchment-300 space-y-2">
            <div className="text-[11px] font-mono uppercase text-loam-500">{tr(language, 'disease.topMatches')}</div>
            {symptomResults.map(res => (
              <div key={res.disease.id} className="rounded-xl p-3 bg-white border border-parchment-300 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-loam-900">{pick(language, res.disease.name, res.disease.tamilName)}</div>
                  <div className="text-[11px] text-loam-500">
                    {(isTa ? res.tamilMatchReasons : res.matchReasons).join(' • ')}
                  </div>
                </div>
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-parchment-200 text-loam-800 shrink-0">
                  {res.confidencePct}% ({tr(language, `confidenceBand.${res.confidenceBand}` as TranslationKey)})
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="almanac-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-terra-600" />
            <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'disease.photoTitle')}</h2>
          </div>

          <label className="tap-spring cursor-pointer rounded-2xl border-2 border-dashed border-parchment-400 bg-parchment-100/70 hover:bg-parchment-200/60 p-5 flex flex-col items-center justify-center text-center gap-2">
            <Upload className="w-6 h-6 text-loam-600" />
            <span className="text-sm font-semibold text-loam-800">{tr(language, 'disease.photoUpload')}</span>
            <span className="text-[11px] text-loam-500">{tr(language, 'disease.photoSub')}</span>
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>

          {photoPreviewUrl && (
            <img src={photoPreviewUrl} alt={tr(language, 'disease.photoTitle')} className="w-full h-36 object-cover rounded-2xl border border-parchment-300" />
          )}

          <div>
            <div className="text-[11px] font-bold uppercase text-loam-500 mb-2">{tr(language, 'disease.sampleTitle')}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DEMO_LEAF_SAMPLES.map(s => {
                const taS = SAMPLE_LEAF_TA[s.id];
                return (
                  <button
                    key={s.id}
                    onClick={() => handleSelectSample(s.id)}
                    className="tap-spring text-left rounded-xl p-2.5 bg-white border border-parchment-300 hover:border-loam-500 flex items-center gap-2.5"
                  >
                    <div className="flex shrink-0">
                      {s.swatchColors.map((hex, i) => (
                        <span key={i} className="w-3.5 h-7 first:rounded-l-md last:rounded-r-md" style={{ backgroundColor: hex }} />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-loam-800 leading-tight">
                      {isTa && taS ? taS.label : s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {photoDiagnoses && (
            <div className="pt-2 border-t border-parchment-300 space-y-2">
              <p className="text-[11px] text-terra-700 font-medium">{photoNote}</p>
              {photoDiagnoses.map(res => (
                <div key={res.disease.id} className="rounded-xl p-3 bg-white border border-parchment-300 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs text-loam-900">{pick(language, res.disease.name, res.disease.tamilName)}</div>
                    <div className="text-[10px] text-loam-500">
                      {isTa ? res.tamilMatchReasons[0] : res.matchReasons[0]}
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-harvest-100 text-harvest-600 shrink-0">
                    {res.confidencePct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Community Outbreak Radar */}
      <section className="almanac-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-terra-600" />
          <h2 className="text-lg font-serif font-bold text-loam-900">{tr(language, 'disease.radarTitle')}</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {outbreakReports.map(rep => {
              const rCrop = getCrop(rep.cropId);
              const rDist = getDistrict(rep.districtId);
              return (
                <div key={rep.id} className="rounded-2xl p-3 bg-white border border-parchment-300 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-loam-900">
                      {rep.threatName} <span className="font-normal text-loam-500">({pick(language, rCrop.name, rCrop.tamilName)})</span>
                    </div>
                    <div className="text-[11px] text-loam-600">
                      {pick(language, rDist.name, rDist.tamilName)} • {rep.locationNote} • {tr(language, 'disease.kmAway', { km: rep.distanceKm })}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      rep.severity === 'Severe'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : rep.severity === 'High'
                        ? 'bg-terra-100 text-terra-700 border-terra-300'
                        : 'bg-harvest-100 text-harvest-600 border-harvest-300'
                    }`}>
                      {tr(language, `severity.${rep.severity}` as TranslationKey)}
                    </div>
                    <div className="text-[10px] font-mono text-loam-500">
                      {tr(language, `reportStatus.${rep.status}` as TranslationKey)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleOutbreakSubmit} className="lg:col-span-5 almanac-inset rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-loam-800 uppercase tracking-wider">{tr(language, 'disease.formTitle')}</div>
            <input
              type="text"
              value={repThreat}
              onChange={e => setRepThreat(e.target.value)}
              placeholder={tr(language, 'disease.formThreatPlaceholder')}
              required
              className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-xs"
            />
            <input
              type="text"
              value={repLocation}
              onChange={e => setRepLocation(e.target.value)}
              placeholder={tr(language, 'disease.formLocationPlaceholder')}
              className="w-full touch-target px-3 rounded-xl bg-white border border-parchment-300 text-xs"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {(['Watch', 'High', 'Severe'] as const).map(s => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setRepSeverity(s)}
                  className={`py-2 rounded-xl border text-xs font-semibold ${
                    repSeverity === s ? 'bg-terra-500 text-white border-terra-600' : 'bg-white border-parchment-300 text-loam-700'
                  }`}
                >
                  {tr(language, `severity.${s}` as TranslationKey)}
                </button>
              ))}
            </div>
            <button
              type="submit"
              className="tap-spring touch-target w-full rounded-xl bg-loam-800 hover:bg-loam-900 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              {repSent ? tr(language, 'disease.formSent') : tr(language, 'disease.formSubmit')}
            </button>
            <p className="text-[10px] text-loam-500">
              {tr(language, 'disease.formNote', { district: pick(language, district.name, district.tamilName) })}
            </p>
          </form>
        </div>
      </section>
    </div>
  );
};
