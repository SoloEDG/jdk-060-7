import {
  AudioLines, ChevronDown, ChevronUp, ClipboardList, Gauge, Hammer, Hand, ListChecks, ShieldCheck, Stethoscope, Wrench,
} from 'lucide-react';
import type { TrialConfig } from '../model/acoustics';
import { profileLabels, profileNotes, neighborLabels, neighborNotes } from '../model/acoustics';
import { sampleIds, sampleLabels, strikeIds, strikeLabels, strikeNote, type SourceId } from '../model/rig';
import { canVerify, pullsLeft, type CaseState, type Verdict } from '../model/session';
import { Journal } from './Journal';
import { ReadingSheet } from './ReadingSheet';
import { PartsLedger } from './PartsLedger';

export function DiagnosticPanel({ state, config, setConfig, onPull, onDiagnose, onSwap, onRestore, onVerify, onClose, onReset, plans, verdict, onUsePlan, open, toggle }: {
  state: CaseState; config: TrialConfig; setConfig: (config: TrialConfig) => void;
  onPull: () => void; onDiagnose: () => void; onSwap: (source: SourceId) => void;
  onRestore: (source: SourceId) => void; onVerify: () => void; onClose: () => void; onReset: () => void;
  plans: readonly { config: TrialConfig; groups: number; split: number; verify?: boolean }[];
  verdict: Verdict; onUsePlan: (config: TrialConfig) => void;
  open: boolean; toggle: () => void;
}) {
  const locked = state.closed || pullsLeft(state) === 0;
  return <section className="panel diagnostic">
    <div className="panel-head">
      <h2><Stethoscope size={18} /> 听诊测试台</h2>
      <span>余 {pullsLeft(state)} / 6 杆 · 敲点 · 拾振位 · 推杆 · 邻块</span>
      <button type="button" className="diag-toggle" aria-expanded={open} onClick={toggle}>
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}{open ? '收起' : '展开'}
      </button>
    </div>
    {open && <div className="diag-steps" aria-label="处置次序">
      <span className={state.readings.length ? 'done' : 'active'}>① 读数</span>
      <span className={state.diagnosis ? 'done' : state.survivors.length === 1 ? 'active' : ''}>② 定因</span>
      <span className={state.swapped.length ? 'done' : state.diagnosis ? 'active' : ''}>③ 换件</span>
      <span className={state.verified ? 'done' : state.swapped.length ? 'active' : ''}>④ 复验</span>
      <span className={state.closed ? 'done' : state.verified ? 'active' : ''}>⑤ 结案</span>
    </div>}
    {open && <div className="diag-body">
      <div className="diag-controls">
        <fieldset className="diag-field">
          <legend><Hammer size={14} /> 敲击点</legend>
          <div className="diag-grid two">
            {strikeIds.map(strike => <button key={strike} type="button" className="diag-choice"
              aria-pressed={config.strike === strike} disabled={locked}
              onClick={() => setConfig({ ...config, strike })}>
              <strong>{strikeLabels[strike]}</strong><small>{strikeNote[strike]}</small>
            </button>)}
          </div>
        </fieldset>
        <fieldset className="diag-field">
          <legend><Gauge size={14} /> 拾振位</legend>
          <div className="diag-grid four">
            {sampleIds.map(sample => <button key={sample} type="button" className="diag-choice compact"
              aria-pressed={config.sample === sample} disabled={locked}
              onClick={() => setConfig({ ...config, sample })}>
              <strong>{sampleLabels[sample]}</strong>
            </button>)}
          </div>
        </fieldset>
        <fieldset className="diag-field">
          <legend><Hand size={14} /> 压力轨迹</legend>
          <div className="diag-grid three">
            {(['slow', 'fast', 'two'] as const).map(profile => <button key={profile} type="button" className="diag-choice"
              aria-pressed={config.profile === profile} disabled={locked}
              onClick={() => setConfig({ ...config, profile })}>
              <strong>{profileLabels[profile]}</strong><small>{profileNotes[profile]}</small>
            </button>)}
          </div>
        </fieldset>
        <fieldset className="diag-field">
          <legend><ListChecks size={14} /> 邻块组合</legend>
          <div className="diag-grid three">
            {(['empty', 'packed', 'wrong'] as const).map(neighbor => <button key={neighbor} type="button" className="diag-choice"
              aria-pressed={config.neighbor === neighbor} disabled={locked}
              onClick={() => setConfig({ ...config, neighbor })}>
              <strong>{neighborLabels[neighbor]}</strong><small>{neighborNotes[neighbor]}</small>
            </button>)}
          </div>
        </fieldset>
        <div className="diag-actions">
          <button type="button" className="primary" disabled={locked || Boolean(state.diagnosis)} onClick={onPull}>
            <AudioLines size={16} /> 试拉一杆
          </button>
          <button type="button" disabled={state.survivors.length !== 1 || Boolean(state.diagnosis) || state.closed} onClick={onDiagnose}>
            <ShieldCheck size={16} /> 定因
          </button>
          <button type="button" disabled={state.closed || !canVerify(state, config)} onClick={onVerify}>
            <Wrench size={16} /> 复验此配置
          </button>
          <button type="button" disabled={locked} onClick={onReset}>
            <ClipboardList size={16} /> 另立新案
          </button>
        </div>
        <p className="diag-note">锁框共鸣会把不同来源的同一声响抹平，两处叠响还可能听成更远的一处。声振不足时，靠纸面浅印的位置分开解释。</p>
        <p className={`diag-verdict ${verdict.tone}`} role="status">{verdict.message}</p>
      </div>
      <ReadingSheet state={state} config={config} plans={plans} onUsePlan={onUsePlan} />
      <div className="diag-side">
        <PartsLedger state={state} onSwap={onSwap} onRestore={onRestore} />
        <Journal state={state} onClose={onClose} />
      </div>
    </div>}
  </section>;
}
