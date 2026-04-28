import React, { useMemo, useState } from 'react';
import { OFFLINE_LEVELS, OFFLINE_REQUIRED_UNIQUE_ANSWERS, OFFLINE_REVIEW_INTERVAL_TURNS } from '../../offline/bank';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';

function stepLabel(step) {
  const raw = step?.translationPt || step?.tutorEn || step?.id || '';
  return String(raw).split('\n')[0].trim();
}

function formatPct(n) {
  if (!Number.isFinite(n)) return '0%';
  return `${Math.round(n * 100)}%`;
}

function metricRow(title, value) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-gray-500 dark:text-gray-400">{title}</span>
      <span className="font-semibold text-gray-200 dark:text-gray-200">{value}</span>
    </div>
  );
}

export default function OfflineProgressPanel({ isDarkMode, session, onReviewNow }) {
  const [open, setOpen] = useState(false);

  const model = useMemo(() => {
    if (!session) return null;
    const level = OFFLINE_LEVELS.find((l) => l.id === session.levelId) || OFFLINE_LEVELS[0];
    const steps = Array.isArray(level.steps) ? level.steps : [];
    const success = session.successByStepId || {};
    const metrics = session.metricsByStepId || {};
    const unique = session.uniqueAnswersByStepId || {};
    const recentRejected = session.recentRejectedByStepId || {};
    const recentDuplicate = session.recentDuplicateByStepId || {};
    const failureCounts = session.failureCountsByStepId || {};
    const reviewQueue = Array.isArray(session.reviewQueue) ? session.reviewQueue : [];
    const activeReview = Number.isFinite(session.activeReviewStepIndex) ? session.activeReviewStepIndex : null;

    const items = steps.map((s, idx) => {
      const id = s.id;
      const uniqueAnswers = Array.isArray(unique[id]) ? unique[id].length : 0;
      const variations = Math.max(uniqueAnswers, Number(success[id] || 0));
      const m = metrics[id] || {};
      const attempts = Number(m.attempts || 0);
      const accepted = Number(m.accepted || 0);
      const rejected = Number(m.rejected || 0);
      const duplicate = Number(m.duplicate || 0);
      const ptbr = Number(m.ptbr || 0);
      const fixApplied = Number(m.fixApplied || 0);
      const accuracy = attempts > 0 ? accepted / attempts : 0;

      const due = reviewQueue.find((q) => q && q.stepIndex === idx);
      const dueAtTurn = due?.dueAtTurn;
      const fc = failureCounts[id] && typeof failureCounts[id] === 'object' ? failureCounts[id] : {};
      const topFailureCodes = Object.entries(fc)
        .map(([code, count]) => ({ code, count: Number(count || 0) }))
        .filter((x) => x.code && Number.isFinite(x.count) && x.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);

      return {
        idx,
        id,
        label: stepLabel(s),
        variations,
        attempts,
        accepted,
        rejected,
        duplicate,
        ptbr,
        fixApplied,
        accuracy,
        dueAtTurn,
        recentRejected: Array.isArray(recentRejected[id]) ? recentRejected[id] : [],
        recentDuplicate: Array.isArray(recentDuplicate[id]) ? recentDuplicate[id] : [],
        topFailureCodes
      };
    });

    const currentIdx = Number.isFinite(session.stepIndex) ? session.stepIndex : 0;
    const topMistakes = items
      .map((it) => ({
        ...it,
        mistakeScore: it.rejected * 2 + it.duplicate + it.ptbr
      }))
      .filter((it) => it.mistakeScore > 0)
      .sort((a, b) => b.mistakeScore - a.mistakeScore)
      .slice(0, 3);

    return {
      levelTitle: level.title,
      items,
      topMistakes,
      currentIdx,
      turn: Number.isFinite(session.turn) ? session.turn : 0,
      reviewQueueCount: reviewQueue.length,
      activeReview,
      requiredVariations: OFFLINE_REQUIRED_UNIQUE_ANSWERS,
      reviewInterval: OFFLINE_REVIEW_INTERVAL_TURNS
    };
  }, [session]);

  if (!model) return null;

  const container = isDarkMode
    ? 'bg-gray-900 border-gray-800 text-gray-200'
    : 'bg-white border-gray-200 text-gray-800';

  return (
    <div className={`border rounded-2xl p-3 ${container}`}>
      <div className="w-full flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex-1 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className={isDarkMode ? 'text-blue-400' : 'text-blue-600'} />
            <div className="text-left">
              <div className="text-sm font-bold">Progresso (Offline)</div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400">
                {model.levelTitle} · Variações: {model.requiredVariations} · Turno: {model.turn}
              </div>
            </div>
          </div>
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        <button
          type="button"
          onClick={() => (typeof onReviewNow === 'function' ? onReviewNow() : null)}
          className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
            isDarkMode ? 'bg-blue-500/10 text-blue-300 hover:bg-blue-500/15 ring-1 ring-blue-500/20' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 ring-1 ring-blue-200'
          }`}
        >
          Revisar agora
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className={`rounded-xl p-3 ${isDarkMode ? 'bg-gray-950/60' : 'bg-gray-50'}`}>
              {metricRow('Etapa atual', `${Math.min(model.currentIdx + 1, model.items.length)}/${model.items.length}`)}
              {metricRow('Fila de revisões', String(model.reviewQueueCount))}
              {metricRow(
                'Revisão ativa',
                model.activeReview === null ? '—' : `Etapa ${model.activeReview + 1}`
              )}
            </div>
            <div className={`rounded-xl p-3 ${isDarkMode ? 'bg-gray-950/60' : 'bg-gray-50'}`}>
              {metricRow('Regra de avanço', `${model.requiredVariations} variações`)}
              {metricRow('Intervalo base', `${model.reviewInterval} turnos`)}
              {metricRow('Priorização', 'automática')}
            </div>
          </div>

          <div className={`rounded-xl p-3 ${isDarkMode ? 'bg-gray-950/60' : 'bg-gray-50'}`}>
            <div className="text-sm font-bold">Resumo do que mais errei</div>
            {model.topMistakes.length === 0 ? (
              <div className="text-[12px] text-gray-500 dark:text-gray-400 mt-1">Sem dados suficientes ainda.</div>
            ) : (
              <div className="mt-2 space-y-2">
                {model.topMistakes.map((it) => (
                  <div key={`sum-${it.id}`} className="text-[12px]">
                    <div className="font-semibold">
                      Etapa {it.idx + 1}: rejeições {it.rejected}, duplicadas {it.duplicate}, PT-BR {it.ptbr}
                    </div>
                    {it.topFailureCodes.length > 0 && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        Códigos: {it.topFailureCodes.map((x) => `${x.code}: ${x.count}`).join(' · ')}
                      </div>
                    )}
                    {it.recentRejected.length > 0 && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        Últimas rejeitadas: {it.recentRejected.slice(0, 2).map((s) => `"${s}"`).join(' · ')}
                      </div>
                    )}
                    {it.recentDuplicate.length > 0 && (
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        Últimas duplicadas: {it.recentDuplicate.slice(0, 2).map((s) => `"${s}"`).join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            {model.items.map((it) => {
              const isCurrent = it.idx === model.currentIdx;
              const done = it.variations >= model.requiredVariations;
              const badge = done ? 'OK' : `${it.variations}/${model.requiredVariations}`;
              const badgeStyle = done
                ? isDarkMode
                  ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
                  : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : isDarkMode
                  ? 'bg-blue-500/10 text-blue-300 ring-1 ring-blue-500/20'
                  : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200';

              const rowStyle = isCurrent
                ? isDarkMode
                  ? 'bg-gray-950/70 ring-1 ring-blue-500/20'
                  : 'bg-gray-50 ring-1 ring-blue-200'
                : isDarkMode
                  ? 'bg-gray-950/40'
                  : 'bg-gray-50';

              return (
                <div key={it.id} className={`rounded-xl p-3 ${rowStyle}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold">
                        Etapa {it.idx + 1}{isCurrent ? ' · Atual' : ''}{it.dueAtTurn ? ' · Revisão agendada' : ''}
                      </div>
                      <div className="text-[12px] text-gray-500 dark:text-gray-400 truncate">{it.label}</div>
                    </div>
                    <div className={`px-2 py-1 rounded-lg text-[11px] font-bold ${badgeStyle}`}>{badge}</div>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
                    <div className="text-gray-500 dark:text-gray-400">
                      Tentativas: <span className="text-gray-200 dark:text-gray-200 font-semibold">{it.attempts}</span>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">
                      Acerto: <span className="text-gray-200 dark:text-gray-200 font-semibold">{formatPct(it.accuracy)}</span>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">
                      Duplicadas:{' '}
                      <span className="text-gray-200 dark:text-gray-200 font-semibold">{it.duplicate}</span>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">
                      Rejeições:{' '}
                      <span className="text-gray-200 dark:text-gray-200 font-semibold">{it.rejected}</span>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">
                      PT-BR:{' '}
                      <span className="text-gray-200 dark:text-gray-200 font-semibold">{it.ptbr}</span>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400">
                      Correções:{' '}
                      <span className="text-gray-200 dark:text-gray-200 font-semibold">{it.fixApplied}</span>
                    </div>
                  </div>

                  {it.topFailureCodes.length > 0 && (
                    <div className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">
                      Códigos: {it.topFailureCodes.map((x) => `${x.code}: ${x.count}`).join(' · ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
