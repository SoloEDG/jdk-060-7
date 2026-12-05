import { Boxes, PackageCheck, PackageOpen, Undo2 } from 'lucide-react';
import { candidateById, mentionedSources } from '../model/candidates';
import { canSwap, type CaseState } from '../model/session';
import type { SourceId } from '../model/rig';

export function PartsLedger({ state, onSwap, onRestore }: {
  state: CaseState;
  onSwap: (source: SourceId) => void;
  onRestore: (source: SourceId) => void;
}) {
  const diagnosedSources = state.diagnosis ? mentionedSources(state.diagnosis) : [];
  return <div className="ledger">
    <div className="ledger-head"><Boxes size={15} /> 件号账</div>
    <ul className="ledger-list">
      {state.holdings.filter(item => item.source === 'seat-1' || item.source === 'frame-left').map(item =>
        <li key={item.serial} data-state={item.state}>
          <span className="serial">{item.serial}</span>
          <span className="part-label">{candidateById(item.source)?.label ?? item.label}</span>
          <span className="part-note">{item.note}</span>
        </li>)}
    </ul>
    <div className="ledger-actions">
      {(['seat-1', 'frame-left'] as const).map(source => {
        const removed = state.holdings.find(item => item.state === 'removed' && item.source === source);
        if (removed) return <button key={source} type="button" disabled={state.closed} onClick={() => onRestore(source)}>
          <Undo2 size={15} /> 退回{source === 'seat-1' ? '甲座' : '左框'}原装件
        </button>;
        return <button key={source} type="button" disabled={!canSwap(state, source)}
          onClick={() => onSwap(source)}>
          <PackageOpen size={15} /> 换{source === 'seat-1' ? '甲座字块' : '左段锁框'}
        </button>;
      })}
    </div>
    {state.swapped.length > 0 && <p className="ledger-note">
      <PackageCheck size={13} /> 已换 {state.swapped.length} 件；全体件号已记入日志。
    </p>}
    {diagnosedSources.length > 0 && <p className="ledger-hint">
      定因只点名 {diagnosedSources.length} 处，换件也只在点名处成立。
    </p>}
  </div>;
}
