import { Check, ClipboardList, ScrollText, ShieldCheck } from 'lucide-react';
import { canClose, type CaseState } from '../model/session';
import { entryDetail, entryTitle } from '../model/journal';

export function Journal({ state, onClose }: { state: CaseState; onClose: () => void }) {
  return <div className="journal">
    <div className="ledger-head"><ScrollText size={15} /> 印机日志</div>
    <ol className="journal-list">
      {state.journal.length === 0 && <li className="empty">空页。第一杆之后，每次试拉、换件、复验都记在这里。</li>}
      {state.journal.map((entry, index) => <li key={index} className={entry.kind + (entry.kind === 'verify' && entry.passed ? ' passed' : '')}>
        <span className="journal-title">
          {entry.kind === 'closed' ? <Check size={14} /> : entry.kind === 'verify' && entry.passed ? <ShieldCheck size={14} /> : <ClipboardList size={13} />}
          {entryTitle(entry)}
        </span>
        <span className="journal-detail">{entryDetail(entry)}</span>
      </li>)}
    </ol>
    {state.closed
      ? <p className="journal-closed">本案已结。样张、件号与复验读数都保留在本坊记录里。</p>
      : <button type="button" className="close-case" disabled={!canClose(state)} onClick={onClose}>
        <ShieldCheck size={15} /> {canClose(state) ? '结案入账' : '复验静音后方可结案'}
      </button>}
  </div>;
}
