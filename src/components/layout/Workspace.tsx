import { useState } from 'react';
import {
  ArrowRight, ArrowUpRight, Calculator, ChevronDown, ChevronRight, FilePenLine,
  Files, History, Landmark, Layers, MessageCircle, Scale, UserRound,
} from 'lucide-react';
import type { ActiveView } from '../../lib/appNavigation';
import type {
  BankStatementSummary, BoardResolutionDraft, ChatItem, CmaDraftRow, GenericProfile, ItrDraft,
  LedgerScrutinyJob, NoticeItem, PartnershipDeedDraft, TbBsDraftRow,
} from '../../services/api';

const groups = {
  Chat: MessageCircle, Books: Landmark, Legal: Scale, ITR: Files, Profiles: UserRound,
};

const resumeLabels = { Chat: 'Resume chat', Books: 'Open report', Legal: 'Open document', ITR: 'Resume draft', Profiles: 'Open profile' };

type Items = {
  chat: ChatItem[];
  notices: NoticeItem[];
  board_resolutions: BoardResolutionDraft[];
  partnership_deeds: PartnershipDeedDraft[];
  bank_statements: BankStatementSummary[];
  ledger_scrutiny: LedgerScrutinyJob[];
  profile: GenericProfile[];
  itr?: ItrDraft[];
  cma?: CmaDraftRow[];
  tb_bs?: TbBsDraftRow[];
};

interface Props {
  name: string;
  items: Items;
  onResume: (view: keyof Items, id: string) => void;
  onNavigate: (view: ActiveView) => void;
  onCalculate: () => void;
  onAnalyse: () => void;
}

interface WorkItem {
  id: string;
  view: keyof Items;
  group: keyof typeof groups;
  title: string;
  detail: string;
  updated: number;
}

// The API returns both zoned ISO timestamps and IST wall-clock strings.
function timestamp(value: string) {
  const date = value.replace(' ', 'T');
  return Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(date) ? date : date + '+05:30') || 0;
}

function age(updated: number) {
  if (!updated) return '';
  const mins = Math.floor((Date.now() - updated) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return new Date(updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function recentWork(items: Items) {
  const work: WorkItem[] = [];
  function add(view: keyof Items, group: WorkItem['group'], row: { id: string; updated_at?: string; updatedAt?: string }, title: string | null, detail: string) {
    work.push({ view, group, id: row.id, title: title || detail, detail, updated: timestamp(row.updated_at || row.updatedAt || '') });
  }
  items.chat.forEach(c => add('chat', 'Chat', c, c.title, 'Conversation'));
  items.notices.forEach(n => add('notices', 'Legal', n, n.title, 'Notice reply'));
  items.board_resolutions.forEach(d => add('board_resolutions', 'Legal', d, d.name, 'Board resolution'));
  items.partnership_deeds.forEach(d => add('partnership_deeds', 'Legal', d, d.name, 'Deed or agreement'));
  items.bank_statements.forEach(s => add('bank_statements', 'Books', s, s.name || s.sourceFilename, s.bankName || 'Bank statement'));
  items.ledger_scrutiny.forEach(j => add('ledger_scrutiny', 'Books', j, j.name || j.sourceFilename, 'Ledger scrutiny'));
  items.cma?.forEach(d => add('cma', 'Books', d, d.name, 'CMA report'));
  items.tb_bs?.forEach(d => add('tb_bs', 'Books', d, d.name, 'Financial statements'));
  items.itr?.forEach(d => add('itr', 'ITR', d, d.name, `${d.form_type} · AY ${d.assessment_year}`));
  items.profile.forEach(p => add('profile', 'Profiles', p, p.name, 'Taxpayer profile'));
  return work.sort((a, b) => b.updated - a.updated);
}

function PaperIllustration() {
  return (
    <svg className="pointer-events-none absolute bottom-0 right-0 w-[30%] max-w-[310px] sm:bottom-auto sm:top-1/2 sm:w-[39%] sm:-translate-y-1/2" aria-hidden="true" viewBox="0 0 260 176" fill="none">
      <g stroke="currentColor" strokeWidth=".65" opacity=".34">
        {Array.from({ length: 34 }, (_, i) => (
          <path key={i} d={`M${i*4-12} 207 C${36+i*1.8} ${22+i*4} ${211-i*1.2} ${185-i*5} 282 ${i*4-43}`} />
        ))}
      </g>
      <g stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
        <g transform="rotate(-13 140 93)"><rect x="89" y="39" width="88" height="118" rx="5" fill="var(--banner)"/><path d="M99 51h32m-32 7h48m-48 19h56m-56 6h56m-56 6h56" opacity=".7"/></g>
        <g transform="rotate(9 152 84)">
          <path fill="var(--canvas)" d="M114 21h62l24 24v93q0 5-5 5h-81q-5 0-5-5V26q0-5 5-5Z"/>
          <path d="M176 21v20q0 4 4 4h20" fill="var(--banner)"/>
          <path d="M122 41h22m-22 6h13" strokeWidth="3"/>
          <path d="M122 64h63m-63 7h63m-63 7h49m-49 14h63m-63 7h41m-41 7h56" opacity=".65"/>
          <path d="M122 129c8-5 19-27 14-14s-7 18 0 9 2 7 9 0 3 4 9 0l10-1" strokeLinecap="round"/>
        </g>
        <g transform="translate(194 124)"><circle r="24" fill="var(--action)"/><circle r="19" stroke="var(--on-action)" strokeDasharray="1 2.3"/><path d="m-9 0 6 6L10-7" stroke="var(--on-action)" strokeLinecap="round" strokeWidth="3"/></g>
      </g>
    </svg>
  );
}

export function Workspace({ name, items, onResume, onNavigate, onCalculate, onAnalyse }: Props) {
  const [filter, setFilter] = useState('All work');
  const [showAll, setShowAll] = useState(false);
  const work = recentWork(items);
  const [latest, ...previous] = work.filter(item => filter === 'All work' || item.group === filter);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = name.trim().split(/\s+/)[0];
  const shortcuts = [
    { label: 'Calculate tax', icon: Calculator, action: onCalculate },
    { label: 'Analyse statement', icon: Landmark, action: onAnalyse },
    { label: 'Draft a reply', icon: FilePenLine, action: () => onNavigate('notices') },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-canvas text-ink">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10 xl:px-12 xl:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight sm:text-[32px]">
            {greeting}{firstName && `, ${firstName}`}
          </h1>
          {!!work.length && (
            <label className="relative flex items-center text-sm">
              <Layers className="pointer-events-none absolute left-3 size-4 text-muted" />
              <select aria-label="Filter recent work by type" value={filter}
                onChange={e => { setFilter(e.target.value); setShowAll(false); }}
                className="appearance-none rounded-lg border border-rule bg-canvas px-10 py-2.5 font-medium">
                <option>All work</option>
                {Object.keys(groups).filter(group => work.some(item => item.group === group)).map(group => <option key={group}>{group}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted" />
            </label>
          )}
        </div>
        <section className="relative overflow-hidden rounded-2xl bg-banner px-5 py-6 text-banner-ink sm:p-8" aria-live="polite">
          <PaperIllustration />
          <div className="relative w-[75%] sm:w-[64%]">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.13em]">
              {latest ? <History className="size-4" /> : <MessageCircle className="size-4" />}
              {latest ? 'Continue working' : 'Smartbiz AI'}
            </p>
            <h2 className="mt-2 line-clamp-2 wrap-anywhere text-xl font-semibold tracking-tight text-ink sm:text-2xl">
              {latest ? latest.title : 'What are you working on?'}
            </h2>
            <p className="mt-1 text-sm">
              {latest ? `${latest.group} · ${latest.detail}` : 'Ask a tax question or attach a document to get started.'}
            </p>
            <button onClick={() => latest ? onResume(latest.view, latest.id) : onNavigate('chat')}
              className="mt-5 flex items-center gap-4 rounded-lg bg-action px-4 py-3 text-sm font-semibold text-on-action hover:opacity-90">
              {latest ? resumeLabels[latest.group] : 'Ask Smartbiz'}
              <ArrowRight className="size-4 shrink-0" />
            </button>
          </div>
        </section>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {shortcuts.map(({ label, action, icon: Icon }) => (
            <button key={label} onClick={action}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-rule p-2.5 text-xs font-medium hover:border-link/50 hover:bg-link/5 sm:flex-row sm:py-3.5 sm:text-sm">
              <Icon className="size-[18px] shrink-0 text-link" />{label}
            </button>
          ))}
        </div>
        {previous.length > 0 && (
          <section className="mt-8">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight">Recent work</h2>
              {previous.length > 3 && (
                <button onClick={() => setShowAll(!showAll)} aria-expanded={showAll}
                  className="inline-flex items-center gap-1 py-2 text-sm font-medium text-link hover:underline">
                  {showAll ? 'Show less' : 'View all'} <ArrowUpRight className="size-4" />
                </button>
              )}
            </div>
            <div className="divide-y divide-rule">
              {(showAll ? previous : previous.slice(0, 3)).map(item => {
                const Icon = groups[item.group];
                return (
                  <button key={item.view + item.id} onClick={() => onResume(item.view, item.id)}
                    className="flex w-full items-center gap-3 py-3.5 text-left hover:bg-link/5">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${item.group === 'Legal' ? 'bg-banner text-banner-ink' : 'bg-link/10 text-link'}`}>
                      <Icon className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{item.title}</span>
                      <span className="block truncate text-xs text-muted">{item.group} · {item.detail}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted">{age(item.updated)}</span>
                    <ChevronRight className="hidden size-4 text-muted sm:block" />
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
