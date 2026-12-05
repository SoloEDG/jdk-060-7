import { AudioLines, FileSearch, Sparkles } from 'lucide-react';
import type { TrialConfig } from '../model/acoustics';
import { configLabel, describeComponent, markLabels } from '../model/acoustics';
import { candidateById } from '../model/candidates';
import { configKey } from '../model/inference';
import { sourceLabels } from '../model/rig';
import type { CaseState } from '../model/session';
import { survivorLabels } from './helpers';
import { RigMap } from './RigMap';

export function ReadingSheet({ state, config, plans, onUsePlan }: {
  state: CaseState; config: TrialConfig;
  plans: readonly { config: TrialConfig; groups: number; split: number; verify?: boolean }[];
  onUsePlan: (config: TrialConfig) => void;
}) {
  const latest = state.readings[state.readings.length - 1];
  const survivors = survivorLabels(state);
  return <div className="reading-sheet">
    <RigMap config={config} />
    <div className="reading-head">
      <span><FileSearch size={15} /> 试拉记录纸</span>
      <span>{state.readings.length} 拉</span>
    </div>
    <div className="reading-card" aria-label="最近一次读数">
      {latest ? <>
        <div className="reading-config">{configLabel(latest.config)}</div>
        <ul className="reading-peaks">
          {latest.components.length === 0 && <li className="empty">无响峰</li>}
          {latest.components.map((item, index) => <li key={index}>
            <AudioLines size={14} aria-hidden="true" />
            <span>{describeComponent(item)}</span>
            {item.resonance && <em>锁框共鸣</em>}
          </li>)}
        </ul>
        <div className="reading-marks">
          {latest.marks.length === 0
            ? <span className="empty">纸面无可读浅印</span>
            : latest.marks.map((mark, index) => <span key={index}>{markLabels[mark.kind]} · {sourceLabels[mark.at]}</span>)}
        </div>
      </> : <p className="reading-empty">还没有读数。选好敲点与拾振位，拉起第一杆。</p>}
    </div>
    <div className="survivor-box">
      <span className="survivor-title">{survivors.length} 条候选仍与读数相符</span>
      <ul>{survivors.slice(0, 6).map(item => <li key={item.id}>{item.label}</li>)}
        {survivors.length > 6 && <li className="more">另有 {survivors.length - 6} 条…</li>}</ul>
      {survivors.length === 1 && !state.diagnosis && <p className="survivor-note">只剩一条。若它与声振、纸面都相合，可定因。</p>}
      {survivors.length === 1 && state.diagnosis && !state.swapped.length && <p className="survivor-note">换掉点名件后，选一组没试过的试拉复验。</p>}
    </div>
    {plans.length > 0 && !state.closed && <div className="plan-box">
      <span className="survivor-title"><Sparkles size={14} /> {plans.some(plan => plan.verify) ? '换件后的复验组合' : '最能分开现存的试拉'}</span>
      <div className="plan-list">{plans.map(plan => <button key={configKey(plan.config)} type="button"
        disabled={Boolean(state.diagnosis) && !plan.verify}
        onClick={() => onUsePlan(plan.config)}>
        <strong>{configLabel(plan.config)}</strong>
        <small>{plan.verify ? '未试过的组合 · 静音才通过' : `分 ${plan.groups} 组 · 最大组 ${plan.split} 条`}</small>
      </button>)}</div>
    </div>}
    {state.diagnosis && <div className="diagnosis-box">
      <span><Sparkles size={14} /> 已定因</span>
      <p>{candidateById(state.diagnosis)?.label ?? state.diagnosis}</p>
    </div>}
  </div>;
}


