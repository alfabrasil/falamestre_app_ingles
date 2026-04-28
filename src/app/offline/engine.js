import {
  OFFLINE_LEVELS,
  OFFLINE_REQUIRED_UNIQUE_ANSWERS,
  OFFLINE_REVIEW_INTERVAL_TURNS,
  OFFLINE_FOCUS_DUPLICATE_THRESHOLD,
  OFFLINE_FOCUS_REJECT_THRESHOLD,
  OFFLINE_FOCUS_PTBR_THRESHOLD
} from './bank';

function clampString(value, maxLen) {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function normalizeText(value) {
  return clampString(value, 600);
}

function normalizeForUniqueness(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isProbablyPortuguese(text) {
  const t = String(text || '').toLowerCase();
  if (!t) return false;
  const hits = [' eu ', ' voce ', ' você ', ' nao ', 'não ', ' obrigado', ' obrigada', ' moro ', ' trabalho ', ' estudo '];
  return hits.some((h) => t.includes(h));
}

function getLevel(levelId) {
  return OFFLINE_LEVELS.find((l) => l.id === levelId) || OFFLINE_LEVELS[0];
}

function getStep(levelId, stepIndex) {
  const level = getLevel(levelId);
  const idx = Math.max(0, Math.min(stepIndex, level.steps.length - 1));
  return level.steps[idx];
}

function ensureSessionShape(session, userName) {
  if (!session || typeof session !== 'object') {
    return {
      mode: 'offline',
      levelId: OFFLINE_LEVELS[0].id,
      stepIndex: 0,
      successByStepId: {},
      uniqueAnswersByStepId: {},
      metricsByStepId: {},
      recentRejectedByStepId: {},
      recentDuplicateByStepId: {},
      lastFailureByStepId: {},
      failureCountsByStepId: {},
      reviewQueue: [],
      activeReviewStepIndex: null,
      turn: 0,
      lastTutorStepId: '',
      userName: clampString(userName, 40),
      lastUserText: '',
      awaitingLevelChoice: false
    };
  }

  return {
    mode: 'offline',
    levelId: session.levelId || OFFLINE_LEVELS[0].id,
    stepIndex: Number.isFinite(session.stepIndex) ? session.stepIndex : 0,
    successByStepId: session.successByStepId && typeof session.successByStepId === 'object' ? session.successByStepId : {},
    uniqueAnswersByStepId:
      session.uniqueAnswersByStepId && typeof session.uniqueAnswersByStepId === 'object' ? session.uniqueAnswersByStepId : {},
    metricsByStepId: session.metricsByStepId && typeof session.metricsByStepId === 'object' ? session.metricsByStepId : {},
    recentRejectedByStepId:
      session.recentRejectedByStepId && typeof session.recentRejectedByStepId === 'object' ? session.recentRejectedByStepId : {},
    recentDuplicateByStepId:
      session.recentDuplicateByStepId && typeof session.recentDuplicateByStepId === 'object' ? session.recentDuplicateByStepId : {},
    lastFailureByStepId:
      session.lastFailureByStepId && typeof session.lastFailureByStepId === 'object' ? session.lastFailureByStepId : {},
    failureCountsByStepId:
      session.failureCountsByStepId && typeof session.failureCountsByStepId === 'object' ? session.failureCountsByStepId : {},
    reviewQueue: Array.isArray(session.reviewQueue) ? session.reviewQueue : [],
    activeReviewStepIndex: Number.isFinite(session.activeReviewStepIndex) ? session.activeReviewStepIndex : null,
    turn: Number.isFinite(session.turn) ? session.turn : 0,
    lastTutorStepId: session.lastTutorStepId || '',
    userName: clampString(session.userName || userName, 40),
    lastUserText: clampString(session.lastUserText || '', 600),
    awaitingLevelChoice: Boolean(session.awaitingLevelChoice)
  };
}

function pushExample(map, stepId, value) {
  const text = clampString(String(value || ''), 200);
  if (!text) return map;
  const existing = Array.isArray(map?.[stepId]) ? map[stepId] : [];
  const next = [text, ...existing.filter((x) => x !== text)].slice(0, 3);
  return { ...map, [stepId]: next };
}

function recordFailure(session, stepId, code) {
  const c = clampString(String(code || ''), 40) || 'NO_MATCH';
  session.lastFailureByStepId = { ...session.lastFailureByStepId, [stepId]: c };
  const stepCounts = session.failureCountsByStepId?.[stepId] && typeof session.failureCountsByStepId[stepId] === 'object'
    ? session.failureCountsByStepId[stepId]
    : {};
  const nextCounts = { ...stepCounts, [c]: Number(stepCounts?.[c] || 0) + 1 };
  session.failureCountsByStepId = { ...session.failureCountsByStepId, [stepId]: nextCounts };
}

function getStepIndexById(levelId, stepId) {
  const level = getLevel(levelId);
  const idx = level.steps.findIndex((s) => s.id === stepId);
  return idx >= 0 ? idx : 0;
}

function ensureMetrics(metricsByStepId, stepId) {
  const current = metricsByStepId?.[stepId];
  if (current && typeof current === 'object') return current;
  return { attempts: 0, accepted: 0, rejected: 0, duplicate: 0, ptbr: 0, fixApplied: 0 };
}

function scheduleReview(session, stepIndex) {
  const stepId = getStep(session.levelId, stepIndex)?.id || '';
  const metrics = stepId ? session.metricsByStepId?.[stepId] : null;
  const rejected = Number(metrics?.rejected || 0);
  const duplicate = Number(metrics?.duplicate || 0);
  const ptbr = Number(metrics?.ptbr || 0);
  const attempts = Number(metrics?.attempts || 0);
  const accepted = Number(metrics?.accepted || 0);
  const errorPressure = rejected * 2 + duplicate + ptbr + Math.max(0, attempts - accepted);

  const base = OFFLINE_REVIEW_INTERVAL_TURNS;
  const bonus = Math.min(3, Math.floor(errorPressure / 3));
  const dueAtTurn = session.turn + Math.max(1, base - bonus);
  const exists = session.reviewQueue.some((q) => q && q.stepIndex === stepIndex && q.dueAtTurn >= session.turn);
  if (exists) return;
  session.reviewQueue.push({ stepIndex, dueAtTurn });
}

function maybeActivateReview(session) {
  if (Number.isFinite(session.activeReviewStepIndex) && session.activeReviewStepIndex !== null) return;
  if (!Array.isArray(session.reviewQueue) || !session.reviewQueue.length) return;
  const due = session.reviewQueue
    .filter((q) => q && Number.isFinite(q.dueAtTurn) && q.dueAtTurn <= session.turn && Number.isFinite(q.stepIndex))
    .sort((a, b) => a.dueAtTurn - b.dueAtTurn)[0];
  if (!due) return;
  session.activeReviewStepIndex = due.stepIndex;
}

function scoreStepForReview(session, stepIndex) {
  const step = getStep(session.levelId, stepIndex);
  const stepId = step?.id || '';
  if (!stepId) return 0;
  const m = session.metricsByStepId?.[stepId] || {};
  const attempts = Number(m.attempts || 0);
  const accepted = Number(m.accepted || 0);
  const rejected = Number(m.rejected || 0);
  const duplicate = Number(m.duplicate || 0);
  const ptbr = Number(m.ptbr || 0);

  const baseErrors = rejected * 2 + duplicate + ptbr;
  const lowAccuracy = attempts > 0 ? Math.max(0, 1 - accepted / attempts) * 3 : 0;
  const notMastered = (Number(session.successByStepId?.[stepId] || 0) < OFFLINE_REQUIRED_UNIQUE_ANSWERS) ? 2 : 0;
  return baseErrors + lowAccuracy + notMastered;
}

function pickBestReviewIndex(session) {
  const current = Number.isFinite(session.stepIndex) ? session.stepIndex : 0;
  const maxCandidate = Math.max(0, current - 1);
  let bestIdx = null;
  let bestScore = 0;
  for (let i = 0; i <= maxCandidate; i += 1) {
    const score = scoreStepForReview(session, i);
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function maybeScheduleAdaptiveReview(session) {
  if (session.awaitingLevelChoice) return;
  if (Number.isFinite(session.activeReviewStepIndex) && session.activeReviewStepIndex !== null) return;
  if (Array.isArray(session.reviewQueue) && session.reviewQueue.length > 0) return;
  if (session.turn % OFFLINE_REVIEW_INTERVAL_TURNS !== 0) return;

  const bestIdx = pickBestReviewIndex(session);
  if (bestIdx === null) return;
  const bestScore = scoreStepForReview(session, bestIdx);
  if (bestScore < 2) return;
  scheduleReview(session, bestIdx);
}

function applyCommonFixes(step, userText) {
  if (!step?.commonFixes?.length) return null;
  for (const fix of step.commonFixes) {
    try {
      const re = new RegExp(fix.pattern, 'i');
      if (re.test(userText)) {
        const correction = userText.replace(re, fix.correction);
        return { correction: clampString(correction, 800), explanationPt: clampString(fix.explanationPt || '', 1000) };
      }
    } catch {
      continue;
    }
  }
  return null;
}

function matchesAccept(step, userText) {
  const text = String(userText || '').trim();
  if (!text) return false;
  const rules = Array.isArray(step?.accept) ? step.accept : [];
  for (const rule of rules) {
    if (!rule || typeof rule !== 'object') continue;
    if (rule.type === 'regex' && rule.pattern) {
      try {
        const re = new RegExp(rule.pattern, 'i');
        if (re.test(text)) return true;
      } catch {
        continue;
      }
    }
    if (rule.type === 'choices' && Array.isArray(rule.choices)) {
      const normalized = text.toLowerCase().replace(/[.!?]/g, '').trim();
      if (rule.choices.includes(normalized)) return true;
    }
  }
  return false;
}

function interpolateQuickReplies(quickReplies, userName) {
  if (!Array.isArray(quickReplies)) return [];
  return quickReplies
    .map((s) => String(s || ''))
    .map((s) => s.replace('{name}', userName || ''))
    .slice(0, 3);
}

function getFocusGuidance(step, session, metrics) {
  const rejected = Number(metrics?.rejected || 0);
  const duplicate = Number(metrics?.duplicate || 0);
  const ptbr = Number(metrics?.ptbr || 0);

  const shouldFocus =
    rejected >= OFFLINE_FOCUS_REJECT_THRESHOLD ||
    duplicate >= OFFLINE_FOCUS_DUPLICATE_THRESHOLD ||
    ptbr >= OFFLINE_FOCUS_PTBR_THRESHOLD;

  if (!shouldFocus) return null;

  const focus = step?.focus && typeof step.focus === 'object' ? step.focus : null;
  const quickReplies = interpolateQuickReplies(focus?.quickReplies || step?.quickReplies, session.userName);
  const hintEn = clampString(focus?.hintEn || 'Try these patterns:', 200);
  const hintPt = clampString(focus?.hintPt || 'Tente estes modelos:', 300);

  return { hintEn, hintPt, quickReplies };
}

function getDiagnostic(step, session, userText) {
  const diags = Array.isArray(step?.diagnostics) ? step.diagnostics : [];
  for (const d of diags) {
    if (!d || typeof d !== 'object') continue;
    if (!d.when) continue;
    try {
      const re = new RegExp(String(d.when), 'i');
      if (!re.test(userText)) continue;
      return {
        code: clampString(d.code || 'DIAGNOSTIC', 40),
        hintPt: clampString(d.hintPt || '', 300),
        hintEn: clampString(d.hintEn || '', 200),
        quickReplies: interpolateQuickReplies(d.quickReplies, session.userName)
      };
    } catch {
      continue;
    }
  }
  return null;
}

function getExpectedHint(step) {
  const expectedPt = Array.isArray(step?.expectedPt) ? step.expectedPt : [];
  if (!expectedPt.length) return null;
  const text = expectedPt.slice(0, 3).join(' · ');
  return clampString(`Modelos: ${text}`, 400);
}

function buildTutorMessage({ step, session, correction, explanationPt, accepted }) {
  if (!step) return null;

  const quickReplies = interpolateQuickReplies(step.quickReplies, session.userName);

  if (!accepted) {
    if (isProbablyPortuguese(session.lastUserText)) {
      return {
        text: "Try in English, please. You can copy one of these:",
        translation: 'Tente em inglês, por favor. Você pode copiar uma das opções:',
        correction: '',
        explanation: 'Você respondeu em português. Aqui vai um modelo simples para você repetir.',
        quickReplies
      };
    }

    const fix = correction ? `Correction: "${correction}"` : '';
    const explain = explanationPt || 'Quase lá. Tente novamente com uma frase curta e simples.';
    return {
      text: fix ? `Almost! ${fix} Now answer again.` : 'Almost! Please answer with a short simple sentence.',
      translation: fix
        ? 'Quase! Veja a correção e responda novamente.'
        : 'Quase! Responda com uma frase curta e simples.',
      correction: correction || '',
      explanation: explain,
      quickReplies
    };
  }

  return {
    text: step.tutorEn,
    translation: step.translationPt,
    correction: correction || '',
    explanation: explanationPt || '',
    quickReplies
  };
}

function tutorPromptForStep(step) {
  if (!step) return null;
  const text = step.tutorPt ? `${step.tutorPt}\n\n${step.tutorEn}` : step.tutorEn;
  return {
    text,
    translation: step.translationPt,
    correction: '',
    explanation: '',
    quickReplies: Array.isArray(step.quickReplies) ? step.quickReplies.slice(0, 3) : []
  };
}

export function getInitialOfflineSession(userName) {
  return ensureSessionShape(null, userName);
}

export function getOfflineGreeting(session, userName) {
  const s = ensureSessionShape(session, userName);
  const step = getStep(s.levelId, s.stepIndex);
  s.lastTutorStepId = step?.id || '';
  return { session: s, message: tutorPromptForStep(step) };
}

export function startOfflineReviewNow({ session, userName }) {
  const s = ensureSessionShape(session, userName);
  if (s.awaitingLevelChoice) return { session: s, message: null };
  if (Number.isFinite(s.activeReviewStepIndex) && s.activeReviewStepIndex !== null) return { session: s, message: null };

  const bestIdx = pickBestReviewIndex(s);
  const idx = bestIdx === null ? Math.max(0, (Number.isFinite(s.stepIndex) ? s.stepIndex : 0) - 1) : bestIdx;
  if (idx < 0) return { session: s, message: null };

  s.reviewQueue = Array.isArray(s.reviewQueue) ? s.reviewQueue.filter((q) => !(q && q.stepIndex === idx)) : [];
  s.activeReviewStepIndex = idx;

  const step = getStep(s.levelId, idx);
  const msg = tutorPromptForStep(step);
  if (msg) msg.explanation = 'Revisão manual iniciada.';
  s.lastTutorStepId = step?.id || '';
  return { session: s, message: msg };
}

export function handleOfflineTurn({ session, userName, userText }) {
  const s = ensureSessionShape(session, userName);
  const text = normalizeText(userText);
  s.lastUserText = text;
  s.turn = (Number.isFinite(s.turn) ? s.turn : 0) + 1;

  const level = getLevel(s.levelId);
  if (s.awaitingLevelChoice) {
    const normalized = String(text || '').toLowerCase().trim();
    if (normalized.includes('repeat') || normalized.includes('repet')) {
      s.stepIndex = 1;
      s.successByStepId = {};
      s.uniqueAnswersByStepId = {};
      s.metricsByStepId = {};
      s.recentRejectedByStepId = {};
      s.recentDuplicateByStepId = {};
      s.reviewQueue = [];
      s.activeReviewStepIndex = null;
      s.awaitingLevelChoice = false;
      const step = getStep(s.levelId, s.stepIndex);
      s.lastTutorStepId = step?.id || '';
      return { session: s, message: tutorPromptForStep(step) };
    }

    if (normalized.includes('next') || normalized.includes('proxim') || normalized.includes('próxim')) {
      const idx = OFFLINE_LEVELS.findIndex((l) => l.id === s.levelId);
      const next = idx >= 0 ? OFFLINE_LEVELS[idx + 1] : null;
      s.levelId = next ? next.id : s.levelId;
      s.stepIndex = 0;
      s.successByStepId = {};
      s.uniqueAnswersByStepId = {};
      s.metricsByStepId = {};
      s.recentRejectedByStepId = {};
      s.recentDuplicateByStepId = {};
      s.reviewQueue = [];
      s.activeReviewStepIndex = null;
      s.awaitingLevelChoice = false;
      const step = getStep(s.levelId, s.stepIndex);
      s.lastTutorStepId = step?.id || '';
      return { session: s, message: tutorPromptForStep(step) };
    }

    return {
      session: s,
      message: {
        text: "Please reply with: repeat or next.",
        translation: 'Responda com: repeat ou next.',
        correction: '',
        explanation: 'Escolha uma opção para continuar.',
        quickReplies: ['Repeat, please.', 'Next, please.']
      }
    };
  }

  maybeScheduleAdaptiveReview(s);
  maybeActivateReview(s);
  const isReview = Number.isFinite(s.activeReviewStepIndex) && s.activeReviewStepIndex !== null;
  const step = getStep(s.levelId, isReview ? s.activeReviewStepIndex : s.stepIndex);

  const accepted = matchesAccept(step, text);
  const fix = applyCommonFixes(step, text);

  const stepId = step?.id || '';
  const currentUniqueAnswers = Array.isArray(s.uniqueAnswersByStepId?.[stepId]) ? s.uniqueAnswersByStepId[stepId] : [];
  const metrics = ensureMetrics(s.metricsByStepId, stepId);
  metrics.attempts += 1;
  if (isProbablyPortuguese(text)) metrics.ptbr += 1;
  if (fix?.correction) metrics.fixApplied += 1;
  s.metricsByStepId = { ...s.metricsByStepId, [stepId]: metrics };

  if (!accepted) {
    metrics.rejected += 1;
    s.metricsByStepId = { ...s.metricsByStepId, [stepId]: metrics };
    s.recentRejectedByStepId = pushExample(s.recentRejectedByStepId, stepId, text);

    const diag = getDiagnostic(step, s, text);
    if (diag?.code) recordFailure(s, stepId, diag.code);
    else if (isProbablyPortuguese(text)) recordFailure(s, stepId, 'PTBR');
    else recordFailure(s, stepId, 'NO_MATCH');

    const msg = buildTutorMessage({
      step,
      session: s,
      correction: fix?.correction || '',
      explanationPt: fix?.explanationPt || '',
      accepted: false
    });
    const focus = getFocusGuidance(step, s, metrics);
    if (focus && msg) {
      msg.explanation = `${msg.explanation}\n\n${focus.hintPt}`;
      msg.quickReplies = focus.quickReplies;
    }

    if (msg) {
      const expectedHint = getExpectedHint(step);
      if (diag?.hintPt) {
        msg.explanation = `${msg.explanation}\n\nMicro-dica: ${diag.hintPt}`;
        if (diag.quickReplies.length) msg.quickReplies = diag.quickReplies;
      } else if (expectedHint) {
        msg.explanation = `${msg.explanation}\n\n${expectedHint}`;
      }
    }

    s.lastTutorStepId = stepId;
    return { session: s, message: msg };
  }

  const normalizedAnswer = normalizeForUniqueness(text);
  const alreadySeen = normalizedAnswer && currentUniqueAnswers.includes(normalizedAnswer);
  if (alreadySeen && !isReview) {
    metrics.duplicate += 1;
    s.metricsByStepId = { ...s.metricsByStepId, [stepId]: metrics };
    s.recentDuplicateByStepId = pushExample(s.recentDuplicateByStepId, stepId, text);
    recordFailure(s, stepId, 'DUPLICATE');
    const focus = getFocusGuidance(step, s, metrics);
    const msg = {
      text: 'Good! Now say it in a different way.',
      translation: 'Boa! Agora diga a mesma ideia de um jeito diferente.',
      correction: fix?.correction || '',
      explanation: `Para avançar, preciso de ${OFFLINE_REQUIRED_UNIQUE_ANSWERS} respostas diferentes nesta etapa.${focus ? `\n\n${focus.hintPt}` : ''}`,
      quickReplies: focus ? focus.quickReplies : interpolateQuickReplies(step.quickReplies, s.userName)
    };
    s.lastTutorStepId = stepId;
    return { session: s, message: msg };
  }

  const updatedUnique = isReview ? currentUniqueAnswers : [...currentUniqueAnswers, normalizedAnswer].filter(Boolean).slice(-10);
  s.uniqueAnswersByStepId = { ...s.uniqueAnswersByStepId, [stepId]: updatedUnique };
  const uniqueCount = updatedUnique.length;
  s.successByStepId = { ...s.successByStepId, [stepId]: uniqueCount };
  metrics.accepted += 1;
  s.metricsByStepId = { ...s.metricsByStepId, [stepId]: metrics };

  if (isReview) {
    s.reviewQueue = s.reviewQueue.filter((q) => !(q && q.stepIndex === s.activeReviewStepIndex));
    s.activeReviewStepIndex = null;
    const baseStep = getStep(s.levelId, s.stepIndex);
    const msg = tutorPromptForStep(baseStep);
    if (msg) msg.explanation = 'Revisão concluída. Vamos continuar.';
    s.lastTutorStepId = baseStep?.id || '';
    return { session: s, message: msg };
  }

  const mastered = uniqueCount >= OFFLINE_REQUIRED_UNIQUE_ANSWERS;

  if (mastered) {
    scheduleReview(s, getStepIndexById(s.levelId, stepId));
    const nextIndex = s.stepIndex + 1;
    if (nextIndex >= level.steps.length) {
      const doneMsg = {
        text: "Great job! You finished this level. Do you want to repeat or go to the next level? (repeat / next)",
        translation: 'Ótimo! Você concluiu este nível. Quer repetir ou ir para o próximo nível? (repeat / next)',
        correction: '',
        explanation: `Você completou ${level.title}. A repetição ajuda a fixar.`,
        quickReplies: ['Repeat, please.', 'Next, please.']
      };
      s.lastTutorStepId = stepId;
      s.awaitingLevelChoice = true;
      return { session: s, message: doneMsg };
    }

    s.stepIndex = nextIndex;
  }

  const nextStep = getStep(s.levelId, s.stepIndex);
  s.lastTutorStepId = nextStep?.id || '';

  const msg = tutorPromptForStep(nextStep);
  if (!msg) return { session: s, message: null };

  if (!mastered) {
    msg.explanation = `Boa! Variações: ${uniqueCount}/${OFFLINE_REQUIRED_UNIQUE_ANSWERS}.`;
  }

  return { session: s, message: msg };
}

