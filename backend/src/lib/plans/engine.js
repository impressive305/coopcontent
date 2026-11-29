import * as AR from './catalog.js';
import * as EN from './catalog.en.js';

// Plans are written in Arabic or English; the student picks when creating one.
export const PLAN_LANGUAGES = ['ar', 'en'];

// "A, B and C".
const andList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items.join(''));

// Everything the engine writes, per language. Catalog text comes from catalog.js
// (Arabic) and catalog.en.js (English); the rest is phrased here.
const TEXT = {
  ar: {
    phaseNames: Object.fromEntries(AR.PHASES.map((p) => [p.key, p.name])),
    themes: AR.PHASE_THEMES,
    objectives: AR.PHASE_OBJECTIVES,
    common: AR.COMMON_TASKS,
    ongoing: AR.ONGOING_TASKS,
    professional: AR.PROFESSIONAL_SKILLS,
    weeklyReport: AR.WEEKLY_REPORT_TASK,
    generic: AR.GENERIC_TASKS,
    genericTool: 'الأنظمة والأدوات المستخدمة في الجهة',
    genericProfile: (focus) => ({
      skills: [focus, 'استخدام أنظمة الجهة وأدواتها', 'التوثيق المهني', 'تحليل المشكلات'],
      project: `مشروع تحسين في ${focus}`,
    }),
    deliverables: {
      orientation: 'خطة تدريب معتمدة من المشرف الميداني',
      learning: 'ملخص ما تم تعلّمه مع تطبيق عملي موثّق',
      contribution: 'مهام منجزة ومراجعة من الفريق',
      project: 'نسخة عاملة وموثّقة من المشروع التطبيقي',
      closure: 'التقرير النهائي والعرض الختامي',
    },
    weeklyDeliverable: (n) => `التقرير الأسبوعي رقم ${n}`,
    milestones: {
      kickoff: 'اجتماع التهيئة واعتماد خطة التدريب',
      projectScope: 'اعتماد فكرة المشروع التطبيقي ونطاقه',
      midpoint: 'التقييم المرحلي في منتصف التدريب',
      projectDemo: 'عرض المشروع التطبيقي على الفريق',
      final: 'تسليم التقرير النهائي والتقييم الختامي',
    },
    goals: ({ skills, company, project, projectEnd, weeks, tools, label, place, professional }) => [
      `اكتساب مهارات ${skills.slice(0, 2).join(' و')} وتطبيقها في مهام فعلية لدى ${company || 'جهة التدريب'}`,
      `تسليم ${project} بنهاية الأسبوع ${projectEnd}، موثّقاً ومعتمداً من المشرف الميداني`,
      `رفع جميع التقارير الأسبوعية (وعددها ${weeks}) في مواعيدها`,
      tools.length
        ? `إتقان استخدام ${tools.slice(0, 3).join('، ')} في بيئة عمل حقيقية`
        : `إتقان الأنظمة والإجراءات المستخدمة في ${label}${place ? ` لدى ${place}` : ''}`,
      `تطوير المهارات المهنية: ${professional.slice(0, 3).join('، ')}`,
    ],
    personalGoal: (g) => `هدف شخصي: ${g}`,
    title: (major, label) => `خطة التدريب التعاوني — ${major} (${label})`,
    summary: ({ weeks, hours, place, label, project }) =>
      `خطة من ${weeks} أسبوعاً بمعدل ${hours} ساعة أسبوعياً${place ? ` في ${place}` : ''}، تبدأ بالتهيئة وبناء الأساس في ${label}، ثم المساهمة في مهام الفريق، وتتوّج بمشروع تطبيقي: ${project}.`,
    evaluation: [
      'جودة المهام المنجزة والالتزام بالمواعيد',
      'المشروع التطبيقي',
      'التقارير الأسبوعية والتقرير النهائي',
      'السلوك المهني والعمل ضمن فريق',
    ],
  },
  en: {
    phaseNames: EN.PHASE_NAMES,
    themes: EN.PHASE_THEMES,
    objectives: EN.PHASE_OBJECTIVES,
    common: EN.COMMON_TASKS,
    ongoing: EN.ONGOING_TASKS,
    professional: EN.PROFESSIONAL_SKILLS,
    weeklyReport: EN.WEEKLY_REPORT_TASK,
    generic: EN.GENERIC_TASKS,
    genericTool: "the organization's systems and tools",
    genericProfile: (focus) => ({
      skills: [focus, "Using the organization's systems and tools", 'Professional documentation', 'Problem analysis'],
      project: `an improvement project in ${focus}`,
    }),
    deliverables: {
      orientation: 'A training plan approved by the workplace supervisor',
      learning: 'A summary of what was learned with a documented practical application',
      contribution: 'Completed tasks reviewed by the team',
      project: 'A working, documented version of the applied project',
      closure: 'The final report and final presentation',
    },
    weeklyDeliverable: (n) => `Weekly report no. ${n}`,
    milestones: {
      kickoff: 'Kick-off meeting and training plan approval',
      projectScope: 'Approval of the applied project idea and scope',
      midpoint: 'Mid-training progress evaluation',
      projectDemo: 'Presentation of the applied project to the team',
      final: 'Final report submission and final evaluation',
    },
    goals: ({ skills, company, project, projectEnd, weeks, tools, label, place, professional }) => [
      `Gain skills in ${andList(skills.slice(0, 2))} and apply them to real tasks at ${company || 'the training organization'}`,
      `Deliver ${project} by the end of week ${projectEnd}, documented and approved by the workplace supervisor`,
      `Submit all ${weeks} weekly reports on time`,
      tools.length
        ? `Become proficient with ${andList(tools.slice(0, 3))} in a real work environment`
        : `Master the systems and procedures used in ${label}${place ? ` at ${place}` : ''}`,
      `Develop professional skills: ${andList(professional.slice(0, 3))}`,
    ],
    personalGoal: (g) => `Personal goal: ${g}`,
    title: (major, label) => `Co-op Training Plan — ${major} (${label})`,
    summary: ({ weeks, hours, place, label, project }) =>
      `A ${weeks}-week plan at ${hours} hours per week${place ? ` at ${place}` : ''}: it starts with onboarding and building foundations in ${label}, moves on to contributing to the team's work, and culminates in an applied project: ${project}.`,
    evaluation: [
      'Quality of completed tasks and meeting deadlines',
      'The applied project',
      'Weekly reports and the final report',
      'Professional conduct and teamwork',
    ],
  },
};
const textFor = (language) => TEXT[language] ?? TEXT.ar;

/**
 * What the engine plans around. A catalog track (major + track) gives tools and
 * field-specific tasks; otherwise the student's own field drives generic tasks
 * that fit any workplace, from a hospital's IT desk to a bank's audit team.
 */
export const buildProfile = ({ major, track, focus, language = 'ar' }) => {
  const text = textFor(language);
  if (track) {
    // The English catalog is keyed like the Arabic one.
    const en = language === 'en' && EN.MAJORS[major.key];
    const t = en ? en.tracks[track.key] : track;
    return { label: t.name, tools: t.tools, skills: t.skills, project: t.project, banks: en ? en.tasks : major.tasks };
  }
  return { label: focus, tools: [], ...text.genericProfile(focus), banks: text.generic };
};

const fill = (text, ctx) =>
  text.replace(/\{(tool2|tool|track|project)\}/g, (_, k) => ctx[k]);

// Picks `count` items starting at `offset`, wrapping around the bank.
const rotate = (bank, offset, count) =>
  Array.from({ length: Math.min(count, bank.length) }, (_, i) => bank[(offset + i) % bank.length]);

// About one task per 10 hours of weekly work, from 2 to 5, besides the weekly report.
export const tasksPerWeek = (hoursPerWeek) => Math.min(5, Math.max(2, Math.round(hoursPerWeek / 10)));

// Phases whose tasks happen once, in order: each is placed in one week only, and
// a later step never lands before an earlier one (item k goes to week k·weeks/items).
const ONE_OFF_PHASES = new Set(['orientation', 'project', 'closure']);
const spread = (bank, weeks, week) => bank.filter((_, k) => Math.floor((k * weeks) / bank.length) === week);

// The week's own tasks first, then that phase's recurring work, without duplicates.
const fillWeek = (picked, ongoing, offset, count) =>
  [...picked, ...rotate(ongoing, offset, ongoing.length)].filter((t, i, all) => all.indexOf(t) === i).slice(0, count);

// Splits N weeks across the five phases. Orientation and closure get at least one
// week; short plans (< 5 weeks) skip the separate learning phase.
export const allocateWeeks = (n, language = 'ar') => {
  const names = textFor(language).phaseNames;
  const phases = (n < 5 ? AR.PHASES.filter((p) => p.key !== 'learning') : AR.PHASES).map((p) => ({ ...p, name: names[p.key] }));
  const counts = phases.map(() => 1);
  let remaining = n - phases.length;
  const totalWeight = phases.reduce((s, p) => s + p.weight, 0);
  const ideal = phases.map((p) => (p.weight / totalWeight) * n);
  while (remaining > 0) {
    // Give the next week to the phase furthest below its ideal share.
    let best = 0;
    ideal.forEach((target, i) => {
      if (target - counts[i] > ideal[best] - counts[best]) best = i;
    });
    counts[best] += 1;
    remaining -= 1;
  }
  let start = 1;
  return phases.map((p, i) => {
    const range = { key: p.key, name: p.name, startWeek: start, endWeek: start + counts[i] - 1 };
    start += counts[i];
    return range;
  });
};

/**
 * Builds a complete week-by-week co-op plan from the catalog.
 * Deterministic: the same inputs always give the same plan.
 */
export const generateEnginePlan = ({ profile, majorName, sector, durationWeeks, hoursPerWeek, company, goals, currentSkills = [], language = 'ar' }) => {
  const text = textFor(language);
  const ctx = {
    tool: profile.tools[0] ?? text.genericTool,
    tool2: profile.tools[1] ?? profile.tools[0] ?? text.genericTool,
    track: profile.label,
    project: profile.project,
  };
  const phases = allocateWeeks(durationWeeks, language);
  const count = tasksPerWeek(hoursPerWeek);
  const banks = {
    orientation: text.common.orientation,
    learning: profile.banks.learning,
    contribution: profile.banks.contribution,
    project: profile.banks.project,
    closure: text.common.closure,
  };

  const weeks = [];
  for (const phase of phases) {
    const length = phase.endWeek - phase.startWeek + 1;
    for (let i = 0; i < length; i += 1) {
      const weekNo = phase.startWeek + i;
      const themes = text.themes[phase.key];
      // Spread the phase's themes evenly over its weeks; a theme spanning several
      // weeks is numbered so consecutive weeks stay distinguishable.
      const themeIndex = (k) => Math.min(themes.length - 1, Math.floor((k * themes.length) / length));
      const span = Array.from({ length }, (_, k) => k).filter((k) => themeIndex(k) === themeIndex(i));
      const part = span.length > 1 ? ` (${span.indexOf(i) + 1}/${span.length})` : '';
      const theme = fill(themes[themeIndex(i)], ctx) + part;
      const bank = banks[phase.key];
      // One-off phases place each task once, in order. Learning and contribution
      // work recurs: each week takes about half the bank, rotating, so the same
      // task does not fill every week; recurring work completes the week.
      const take = Math.min(count, Math.ceil(bank.length / 2));
      const picks = ONE_OFF_PHASES.has(phase.key) ? spread(bank, length, i) : rotate(bank, i * take, take);
      const titles = [...fillWeek(picks, text.ongoing[phase.key], i, count).map((t) => fill(t, ctx)), text.weeklyReport];
      const isPhaseEnd = weekNo === phase.endWeek;
      weeks.push({
        weekNo,
        phase: phase.name,
        theme,
        objectives: rotate(text.objectives[phase.key], i, 2).map((o) => fill(o, ctx)),
        tasks: titles.map((title, t) => ({
          id: `w${weekNo}-t${t + 1}`,
          title,
          done: false,
          kind: phase.key === 'learning' && title !== text.weeklyReport ? 'learning' : 'field',
        })),
        deliverable: isPhaseEnd ? text.deliverables[phase.key] : text.weeklyDeliverable(weekNo),
        skills: [profile.skills[(weekNo - 1) % profile.skills.length], text.professional[(weekNo - 1) % text.professional.length]],
      });
    }
  }

  const byKey = Object.fromEntries(phases.map((p) => [p.key, p]));
  const mid = Math.ceil(durationWeeks / 2);
  const m = text.milestones;
  const milestones = [
    { weekNo: 1, title: m.kickoff },
    byKey.learning && { weekNo: byKey.learning.endWeek, title: m.projectScope },
    { weekNo: mid, title: m.midpoint },
    { weekNo: byKey.project.endWeek, title: m.projectDemo },
    { weekNo: durationWeeks, title: m.final },
  ]
    .filter(Boolean)
    // Keep one milestone per week (short plans can collide).
    .filter((m, i, all) => all.findIndex((x) => x.weekNo === m.weekNo) === i)
    .sort((a, b) => a.weekNo - b.weekNo);

  const newSkills = profile.skills.filter((s) => !currentSkills.some((c) => c.toLowerCase() === s.toLowerCase()));
  const projectEnd = byKey.project.endWeek;
  const place = company || sector;
  const planGoals = text.goals({
    skills: profile.skills, company, project: profile.project, projectEnd, weeks: durationWeeks,
    tools: profile.tools, label: profile.label, place, professional: text.professional,
  });
  if (goals?.trim()) planGoals.push(text.personalGoal(goals.trim()));

  return {
    title: text.title(majorName, profile.label),
    summary: text.summary({ weeks: durationWeeks, hours: hoursPerWeek, place, label: profile.label, project: profile.project }),
    goals: planGoals,
    skills: [
      ...(newSkills.length ? newSkills : profile.skills).map((name) => ({ name, category: 'technical' })),
      ...text.professional.slice(0, 3).map((name) => ({ name, category: 'professional' })),
    ],
    phases,
    weeks,
    milestones,
    evaluation: text.evaluation.map((criterion, i) => ({ criterion, weight: [30, 30, 20, 20][i] })),
  };
};
