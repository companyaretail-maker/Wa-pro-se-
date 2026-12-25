import { format, addDays, subDays, differenceInCalendarDays, isPast, isToday } from 'date-fns';
import { isNonJudicialDay } from './waHolidays';

export type WaCounty =
  | 'King County'
  | 'Pierce County'
  | 'Snohomish County'
  | 'Spokane County'
  | 'Clark County'
  | 'Thurston County'
  | 'Kitsap County'
  | 'Whatcom County'
  | 'Yakima County'
  | 'Benton County'
  | 'Statewide / Other WA County';

export type MotionDocType =
  | 'cr56_summary_judgment'
  | 'civil_nondispositive'
  | 'family_law_motion'
  | 'discovery_motion'
  | 'motion_to_dismiss'
  | 'default_judgment'
  | 'show_cause_emergency'
  | 'district_court_motion';

export type ServiceMethod = 'electronic_or_hand' | 'mail';
export type LitigantRole = 'moving_party' | 'responding_party';
export type CalculationAnchor = 'hearing_date' | 'service_date';

export interface ActionableDeadlineItem {
  id: string;
  stage: 'moving' | 'response' | 'reply' | 'confirmation' | 'hearing';
  label: string;
  party: 'Moving Party' | 'Responding Party' | 'Both Parties';
  targetDate: Date;
  dateFormatted: string;
  dayOfWeek: string;
  cutoffTime: string;
  ruleCitation: string;
  daysRemaining: number;
  isPastDeadline: boolean;
  isTodayDeadline: boolean;
  rolledNotice?: string;
  actionSummary: string;
  checklist: string[];
  strictWarning?: string;
}

export interface MotionDeadlineCalculationResult {
  county: WaCounty;
  documentType: MotionDocType;
  documentTypeLabel: string;
  serviceMethod: ServiceMethod;
  role: LitigantRole;
  anchor: CalculationAnchor;
  anchorDate: Date;
  hearingDate: Date;
  serviceDate: Date;
  deadlines: ActionableDeadlineItem[];
  keyRulesSummary: string[];
  localCourtNotes: string[];
}

export const MOTION_DOC_TYPES: {
  id: MotionDocType;
  label: string;
  shortDesc: string;
  court: 'Superior Court' | 'District Court' | 'Both';
  defaultNoticeDays: number;
  crRule: string;
}[] = [
  {
    id: 'cr56_summary_judgment',
    label: 'CR 56 Summary Judgment (Dispositive)',
    shortDesc: 'Dispositive motion to dispose of claims before trial without a full evidentiary hearing.',
    court: 'Superior Court',
    defaultNoticeDays: 28,
    crRule: 'CR 56(c) & Local CR 7',
  },
  {
    id: 'civil_nondispositive',
    label: 'Standard Non-Dispositive Civil Motion',
    shortDesc: 'Interlocutory civil motions, motions to amend, change venue, or procedural relief.',
    court: 'Superior Court',
    defaultNoticeDays: 14,
    crRule: 'CR 7(b), CR 6(d) & Local CR 7',
  },
  {
    id: 'family_law_motion',
    label: 'Family Law Motion / Temporary Orders',
    shortDesc: 'Temporary parenting plans, child support modifications, maintenance, or restraining orders.',
    court: 'Superior Court',
    defaultNoticeDays: 14,
    crRule: 'Title 26 RCW, KCLFLR 6 / Local Family Rules',
  },
  {
    id: 'discovery_motion',
    label: 'Discovery Motion / Motion to Compel',
    shortDesc: 'Motions to compel answers to interrogatories, production of documents, or depositions.',
    court: 'Both',
    defaultNoticeDays: 14,
    crRule: 'CR 26(i), CR 37 & Local CR 7',
  },
  {
    id: 'motion_to_dismiss',
    label: 'CR 12 Motion to Dismiss / Failure to State Claim',
    shortDesc: 'Motion challenging jurisdiction, insufficient process, or failure to state a claim (12(b)(6)).',
    court: 'Superior Court',
    defaultNoticeDays: 28,
    crRule: 'CR 12(b) & Local Dispositive Motion Rules',
  },
  {
    id: 'default_judgment',
    label: 'CR 55 Motion for Default & Default Judgment',
    shortDesc: 'Motion against an opposing party who failed to appear or answer the 20-day summons.',
    court: 'Both',
    defaultNoticeDays: 14,
    crRule: 'CR 55, CRLJ 55 & CR 6',
  },
  {
    id: 'show_cause_emergency',
    label: 'Order to Show Cause / Emergency Hearing',
    shortDesc: 'Expedited hearing ordered by judicial officer with specific court-ordered response time.',
    court: 'Superior Court',
    defaultNoticeDays: 14,
    crRule: 'RCW 7.105, CR 6 & Local Ex Parte Orders',
  },
  {
    id: 'district_court_motion',
    label: 'District Court Civil Motion (CRLJ)',
    shortDesc: 'Civil motions in courts of limited jurisdiction for disputes under $100,000.',
    court: 'District Court',
    defaultNoticeDays: 14,
    crRule: 'CRLJ 6 & CRLJ 7',
  },
];

/**
 * Step backward or forward skipping non-judicial days (weekends & RCW 1.16.050 holidays)
 */
export function stepCourtDays(start: Date, count: number, direction: 'forward' | 'backward'): { date: Date; rolled: boolean } {
  let current = new Date(start);
  let counted = 0;
  const step = direction === 'forward' ? 1 : -1;

  while (counted < count) {
    current = addDays(current, step);
    if (!isNonJudicialDay(current)) {
      counted++;
    }
  }

  // If ending on a non-judicial day, roll to next (forward) or previous (backward) judicial day
  let rolled = false;
  while (isNonJudicialDay(current)) {
    current = addDays(current, step);
    rolled = true;
  }

  return { date: current, rolled };
}

/**
 * Step calendar days with CR 6(a) roll-over if the cutoff falls on a weekend or legal holiday
 */
export function stepCalendarDaysCR6(start: Date, days: number, direction: 'forward' | 'backward'): { date: Date; rolled: boolean } {
  const step = direction === 'forward' ? 1 : -1;
  let target = addDays(start, step * days);
  let rolled = false;

  while (isNonJudicialDay(target)) {
    // Under CR 6(a), if a filing deadline ends on a Saturday, Sunday, or legal holiday:
    // When counting forward, it extends to the next judicial day.
    // When counting backward from a hearing date, to ensure the full statutory notice interval is preserved,
    // filing must occur on or before the preceding judicial day.
    target = addDays(target, step);
    rolled = true;
  }

  return { date: target, rolled };
}

export function calculateMotionDeadlines(options: {
  county: WaCounty;
  documentType: MotionDocType;
  anchor: CalculationAnchor;
  anchorDate: Date;
  serviceMethod: ServiceMethod;
  role: LitigantRole;
}): MotionDeadlineCalculationResult {
  const { county, documentType, anchor, anchorDate, serviceMethod, role } = options;

  const mailExtraDays = serviceMethod === 'mail' ? 3 : 0;
  const isDispositive = documentType === 'cr56_summary_judgment' || documentType === 'motion_to_dismiss';
  const isFamilyLaw = documentType === 'family_law_motion';
  const isDistrictCourt = documentType === 'district_court_motion';

  // Determine standard motion notice days based on county and document type
  let motionNoticeCalendarDays = 14;
  let responseCourtDays = 5;
  let responseCalendarDays: number | null = null;
  let replyCourtDays = 2;
  let replyCalendarDays: number | null = null;
  let confirmationCourtDays: number | null = 3;
  let movingCutoffTime = '4:30 PM';
  let responseCutoffTime = '12:00 PM (Noon)';
  let replyCutoffTime = '12:00 PM (Noon)';
  let confirmCutoffTime = '12:00 PM (Noon)';
  let localRulesCitation = 'CR 6(d) & CR 7(b)';
  const localNotes: string[] = [];

  if (isDispositive) {
    // Summary Judgment Statewide Rule CR 56(c)
    motionNoticeCalendarDays = 28 + mailExtraDays;
    responseCalendarDays = 11;
    replyCalendarDays = 5;
    movingCutoffTime = '4:30 PM';
    responseCutoffTime = '4:30 PM';
    replyCutoffTime = '4:30 PM';
    confirmationCourtDays = null; // usually set by case schedule or automatic hearing note
    localRulesCitation = 'CR 56(c) (28/11/5 calendar day rule)';
    localNotes.push('Summary Judgment under CR 56(c) requires moving papers to be filed and served at least 28 calendar days before the hearing.');
    localNotes.push('Opposing response must be filed not later than 11 calendar days prior; rebuttal reply not later than 5 calendar days prior.');
  } else if (county === 'King County') {
    if (isFamilyLaw) {
      motionNoticeCalendarDays = 14 + mailExtraDays;
      responseCourtDays = 5;
      replyCourtDays = 3;
      confirmationCourtDays = 3;
      movingCutoffTime = '12:00 PM (Noon)';
      responseCutoffTime = '12:00 PM (Noon)';
      replyCutoffTime = '12:00 PM (Noon)';
      confirmCutoffTime = '12:00 PM (Noon)';
      localRulesCitation = 'KCLFLR 6 (King County Local Family Law Rule 6)';
      localNotes.push('King County Family Law Motions: Moving papers due 14 calendar days prior by 12:00 PM Noon.');
      localNotes.push('Response due 5 court days prior by 12:00 PM Noon; Reply due 3 court days prior by 12:00 PM Noon.');
      localNotes.push('CRITICAL: Hearing must be confirmed online via King County Family Law Confirmation portal by 12:00 PM 3 court days prior or it is automatically cancelled.');
    } else {
      motionNoticeCalendarDays = 14 + mailExtraDays;
      responseCourtDays = 6; // Wednesday before Friday hearing
      replyCourtDays = 2; // Monday before Friday hearing
      confirmationCourtDays = 3;
      movingCutoffTime = '4:30 PM';
      responseCutoffTime = '12:00 PM (Noon)';
      replyCutoffTime = '12:00 PM (Noon)';
      confirmCutoffTime = '12:00 PM (Noon)';
      localRulesCitation = 'KCLCR 7(b) (King County Local Civil Rule 7)';
      localNotes.push('King County Non-Dispositive Civil Motions: Moving papers must be filed 14 calendar days prior by 4:30 PM.');
      localNotes.push('Response due 6 court days before hearing by 12:00 PM Noon (the Wednesday before a Friday motion hearing).');
      localNotes.push('Reply due 2 court days before hearing by 12:00 PM Noon (the Monday before a Friday motion hearing).');
      localNotes.push('CRITICAL: Moving party must confirm hearing via King County online confirmation system by 12:00 PM 3 court days before hearing.');
    }
  } else if (county === 'Pierce County') {
    motionNoticeCalendarDays = 14 + mailExtraDays;
    responseCourtDays = 4; // Monday before Friday hearing
    replyCourtDays = 2; // Wednesday before Friday hearing
    confirmationCourtDays = 2;
    movingCutoffTime = '4:30 PM';
    responseCutoffTime = '12:00 PM (Noon)';
    replyCutoffTime = '12:00 PM (Noon)';
    confirmCutoffTime = '12:00 PM (Noon)';
    localRulesCitation = 'PCLR 7 (Pierce County Local Rule 7)';
    localNotes.push('Pierce County Civil Motions: Response due 4 court days before hearing by 12:00 PM Noon.');
    localNotes.push('Reply due 2 court days before hearing by 12:00 PM Noon.');
    localNotes.push('Confirmation required: Must confirm hearing with court coordinator by 12:00 PM on the Wednesday preceding the Friday calendar.');
  } else if (county === 'Snohomish County') {
    motionNoticeCalendarDays = 14 + mailExtraDays;
    responseCourtDays = 4;
    replyCourtDays = 2;
    confirmationCourtDays = 2;
    movingCutoffTime = '4:30 PM';
    responseCutoffTime = '12:00 PM (Noon)';
    replyCutoffTime = '12:00 PM (Noon)';
    confirmCutoffTime = '12:00 PM (Noon)';
    localRulesCitation = 'SCLCR 7 (Snohomish County Local Civil Rule 7)';
    localNotes.push('Snohomish County: Response due 4 court days prior by 12:00 PM; Reply due 2 court days prior by 12:00 PM.');
    localNotes.push('Hearing confirmation required by 12:00 PM 2 court days prior to the scheduled hearing.');
  } else if (county === 'Spokane County') {
    motionNoticeCalendarDays = 14 + mailExtraDays;
    responseCourtDays = 4;
    replyCourtDays = 2;
    confirmationCourtDays = 2;
    localRulesCitation = 'Spokane LAR 0.4 & LCR 7';
    localNotes.push('Spokane County: Response due 4 court days before hearing; Reply due 2 court days before hearing.');
  } else if (county === 'Thurston County') {
    motionNoticeCalendarDays = 14 + mailExtraDays;
    responseCourtDays = 5;
    replyCourtDays = 2;
    confirmationCourtDays = 1;
    confirmCutoffTime = '10:00 AM';
    localRulesCitation = 'Thurston County Local Rule TCR 7';
    localNotes.push('Thurston County: Response due 5 court days prior by 12:00 PM; Reply due 2 court days prior by 12:00 PM.');
    localNotes.push('Confirmation required by 10:00 AM on the court day immediately prior to the hearing.');
  } else {
    // Default Statewide
    motionNoticeCalendarDays = (isDistrictCourt ? 14 : 14) + mailExtraDays;
    responseCourtDays = 5;
    replyCourtDays = 2;
    confirmationCourtDays = 2;
    localRulesCitation = isDistrictCourt ? 'CRLJ 6 & 7' : 'CR 6 & CR 7 Baseline';
    localNotes.push('Statewide default rule: Motions filed at least 14 calendar days prior to hearing.');
    localNotes.push('Responses typically due 5 court days before hearing; replies 2 court days before hearing.');
  }

  if (serviceMethod === 'mail') {
    localNotes.push('U.S. Mail Service: Under CR 6(e), +3 calendar days were added to the moving notice requirement to ensure the opposing party receives full statutory notice.');
  }

  // Derive Hearing Date and Motion Service Date based on Anchor
  let computedHearingDate: Date;
  let computedServiceDate: Date;

  if (anchor === 'hearing_date') {
    computedHearingDate = new Date(anchorDate);
    // Step backward for moving papers service
    const movingStep = stepCalendarDaysCR6(computedHearingDate, motionNoticeCalendarDays, 'backward');
    computedServiceDate = movingStep.date;
  } else {
    computedServiceDate = new Date(anchorDate);
    // Step forward for hearing date
    const hearingStep = stepCalendarDaysCR6(computedServiceDate, motionNoticeCalendarDays, 'forward');
    computedHearingDate = hearingStep.date;
  }

  // Calculate Response Date
  let responseDate: Date;
  let responseRolledNotice: string | undefined;
  if (responseCalendarDays !== null) {
    const res = stepCalendarDaysCR6(computedHearingDate, responseCalendarDays, 'backward');
    responseDate = res.date;
    if (res.rolled) {
      responseRolledNotice = 'Adjusted to preceding judicial business day under CR 6(a) so response does not fall on a weekend/legal holiday.';
    }
  } else {
    const res = stepCourtDays(computedHearingDate, responseCourtDays, 'backward');
    responseDate = res.date;
    if (res.rolled) {
      responseRolledNotice = 'Skipped intervening weekends & RCW 1.16.050 legal holidays under CR 6 court-day counting.';
    }
  }

  // Calculate Reply Date
  let replyDate: Date;
  let replyRolledNotice: string | undefined;
  if (replyCalendarDays !== null) {
    const rep = stepCalendarDaysCR6(computedHearingDate, replyCalendarDays, 'backward');
    replyDate = rep.date;
    if (rep.rolled) {
      replyRolledNotice = 'Adjusted to preceding judicial business day under CR 6(a).';
    }
  } else {
    const rep = stepCourtDays(computedHearingDate, replyCourtDays, 'backward');
    replyDate = rep.date;
    if (rep.rolled) {
      replyRolledNotice = 'Skipped intervening weekends & RCW 1.16.050 legal holidays under CR 6 court-day counting.';
    }
  }

  // Calculate Confirmation Date (if applicable)
  let confirmDate: Date | null = null;
  if (confirmationCourtDays !== null) {
    const conf = stepCourtDays(computedHearingDate, confirmationCourtDays, 'backward');
    confirmDate = conf.date;
  }

  const today = new Date();
  const createItem = (
    id: string,
    stage: ActionableDeadlineItem['stage'],
    label: string,
    party: ActionableDeadlineItem['party'],
    targetDate: Date,
    cutoffTime: string,
    ruleCitation: string,
    actionSummary: string,
    checklist: string[],
    rolledNotice?: string,
    strictWarning?: string,
  ): ActionableDeadlineItem => {
    const diff = differenceInCalendarDays(targetDate, today);
    return {
      id,
      stage,
      label,
      party,
      targetDate,
      dateFormatted: format(targetDate, 'EEEE, MMMM d, yyyy'),
      dayOfWeek: format(targetDate, 'EEEE'),
      cutoffTime,
      ruleCitation,
      daysRemaining: diff,
      isPastDeadline: isPast(targetDate) && !isToday(targetDate),
      isTodayDeadline: isToday(targetDate),
      rolledNotice,
      actionSummary,
      checklist,
      strictWarning,
    };
  };

  const deadlines: ActionableDeadlineItem[] = [];

  // 1. Moving Papers
  deadlines.push(
    createItem(
      'moving_papers',
      'moving',
      'Motion & Supporting Affidavits Served & Filed',
      'Moving Party',
      computedServiceDate,
      movingCutoffTime,
      isDispositive ? 'CR 56(c) (28 Days Notice)' : `${localRulesCitation} (${motionNoticeCalendarDays} Days Notice)`,
      `Moving party must file the Motion, Declaration/Affidavit (GR 14), Proposed Order, and Notice of Hearing with the Clerk and serve all opposing counsel.`,
      [
        'Format in standard Washington court pleading format (GR 14)',
        'Redact personal identifiers under GR 22 / CR 6',
        `Serve opposing party before ${movingCutoffTime} via Odyssey / KCEF or email`,
        'File Certificate of Service with Clerk under CR 5(b)',
      ],
      undefined,
      isDispositive ? 'CR 56 is strictly enforced. Late-served summary judgment motions are routinely stricken.' : undefined,
    ),
  );

  // 2. Response
  deadlines.push(
    createItem(
      'response_due',
      'response',
      'Opposition & Response Brief Due',
      'Responding Party',
      responseDate,
      responseCutoffTime,
      isDispositive
        ? 'CR 56(c) (11 Calendar Days Prior)'
        : `${localRulesCitation} (${responseCalendarDays ? responseCalendarDays + ' Calendar Days' : responseCourtDays + ' Court Days Prior'})`,
      `Opposing party must file Response Brief, Counter-Declarations, and Proposed Counter-Order, and serve moving counsel before ${responseCutoffTime}.`,
      [
        'Draft Responsive Declaration addressing each numbered factual allegation',
        'Cite statutory authorities or court rules (e.g. Title 26 RCW / CR 56(e))',
        `Serve moving party and file with Clerk before ${responseCutoffTime}`,
        'Provide Bench / Working Copies to assigned Judge / Department if required by local rule',
      ],
      responseRolledNotice,
      'If you do not file a timely response, the court may deem the motion conceded and grant the requested relief.',
    ),
  );

  // 3. Reply
  deadlines.push(
    createItem(
      'reply_due',
      'reply',
      'Rebuttal / Reply Brief Due',
      'Moving Party',
      replyDate,
      replyCutoffTime,
      isDispositive
        ? 'CR 56(c) (5 Calendar Days Prior)'
        : `${localRulesCitation} (${replyCalendarDays ? replyCalendarDays + ' Calendar Days' : replyCourtDays + ' Court Days Prior'})`,
      `Moving party may file a strict rebuttal reply answering new matters raised in the response before ${replyCutoffTime}.`,
      [
        'Limit reply strictly to rebutting arguments in the response (no new claims)',
        `Serve opposing counsel and file with Clerk before ${replyCutoffTime}`,
        'Deliver working copy to judicial department',
      ],
      replyRolledNotice,
      'New factual claims or relief requested for the first time on reply will not be considered by the court.',
    ),
  );

  // 4. Hearing Confirmation (if applicable)
  if (confirmDate) {
    deadlines.push(
      createItem(
        'hearing_confirmation',
        'confirmation',
        'Hearing Confirmation Due',
        'Moving Party',
        confirmDate,
        confirmCutoffTime,
        `${county} Local Hearing Rules`,
        `Moving party must officially confirm the motion hearing with the court coordinator or online portal before ${confirmCutoffTime}.`,
        [
          `Confirm hearing online or phone the court coordinator before ${confirmCutoffTime}`,
          'Verify that both parties have submitted working copies',
          'Notify court if the matter has been settled or will be stricken',
        ],
        undefined,
        'CRITICAL: In many Washington courts (e.g., King, Pierce, Snohomish), UNCONFIRMED MOTIONS ARE AUTOMATICALLY STRICKEN FROM THE CALENDAR.',
      ),
    );
  }

  // 5. Hearing Date
  deadlines.push(
    createItem(
      'motion_hearing',
      'hearing',
      'Motion Hearing / Oral Argument',
      'Both Parties',
      computedHearingDate,
      'Check Court Calendar / Notice of Hearing',
      'Court Calendar / Case Schedule',
      `Hearing takes place before the Judge or Court Commissioner (via Zoom / in-person as scheduled). Be prepared to present argument.`,
      [
        'Review the file, motion, response, and proposed orders 24 hours prior',
        'Log into court Zoom link 15 minutes early or arrive at courtroom early',
        'Have clean printed copies of your declarations (GR 14) and proposed order ready',
      ],
    ),
  );

  // Sort deadlines chronologically
  deadlines.sort((a, b) => a.targetDate.getTime() - b.targetDate.getTime());

  const docTypeObj = MOTION_DOC_TYPES.find((d) => d.id === documentType);

  return {
    county,
    documentType,
    documentTypeLabel: docTypeObj?.label || 'Civil Motion',
    serviceMethod,
    role,
    anchor,
    anchorDate,
    hearingDate: computedHearingDate,
    serviceDate: computedServiceDate,
    deadlines,
    keyRulesSummary: [
      `Governed by Washington Civil Rule CR 6 (Time Computation) and ${localRulesCitation}.`,
      `CR 6(a): The day of the triggering act is excluded; if cutoff ends on Saturday, Sunday or holiday, rolls to next court day.`,
      `Less than 7 days rule: When computation period is less than 7 days, intermediate weekends and legal holidays are excluded.`,
      ...(serviceMethod === 'mail'
        ? ['CR 6(e) Mail Rule: 3 additional calendar days were factored into moving notice requirements.']
        : []),
    ],
    localCourtNotes: localNotes,
  };
}

/**
 * Formats full schedule as copyable plain text for legal files or emails
 */
export function formatMotionScheduleText(result: MotionDeadlineCalculationResult): string {
  const lines: string[] = [];
  lines.push('===============================================================');
  lines.push(`WASHINGTON STATE COURT MOTION DEADLINE SCHEDULE`);
  lines.push(`County: ${result.county}`);
  lines.push(`Document Type: ${result.documentTypeLabel}`);
  lines.push(`Service Method: ${result.serviceMethod === 'mail' ? 'U.S. First Class Mail (+3 Days CR 6(e))' : 'Electronic / Personal Hand Delivery'}`);
  lines.push(`Litigant Role: ${result.role === 'moving_party' ? 'Moving Party' : 'Responding Party'}`);
  lines.push('===============================================================');
  lines.push('');

  result.deadlines.forEach((item, index) => {
    lines.push(`[${index + 1}] ${item.label.toUpperCase()}`);
    lines.push(`    Party Responsible: ${item.party}`);
    lines.push(`    Date & Cutoff:     ${item.dateFormatted} by ${item.cutoffTime}`);
    lines.push(`    Rule Citation:     ${item.ruleCitation}`);
    lines.push(`    Action Required:   ${item.actionSummary}`);
    if (item.strictWarning) {
      lines.push(`    ⚠️ WARNING:         ${item.strictWarning}`);
    }
    if (item.checklist.length > 0) {
      lines.push(`    Checklist:`);
      item.checklist.forEach((c) => lines.push(`      - [ ] ${c}`));
    }
    lines.push('');
  });

  lines.push('--- Washington Legal Rules Summary ---');
  result.keyRulesSummary.forEach((r) => lines.push(`• ${r}`));
  if (result.localCourtNotes.length > 0) {
    lines.push('');
    lines.push('--- Local County Rules Notes ---');
    result.localCourtNotes.forEach((n) => lines.push(`• ${n}`));
  }
  lines.push('');
  lines.push('Generated by Washington State Pro Se Legal Suite (CR 6 & Local Court Rules Compliant)');

  return lines.join('\n');
}

/**
 * Creates an iCalendar (.ics) string for direct import into Google Calendar, Outlook, or Apple Calendar
 */
export function generateIcsCalendar(result: MotionDeadlineCalculationResult): string {
  const formatIcsDate = (d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  };

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Washington Pro Se Court Builder//Motion Deadline Calculator//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:Court Deadlines - ${result.documentTypeLabel} (${result.county})`,
  ];

  result.deadlines.forEach((d) => {
    const dtStamp = formatIcsDate(new Date()) + 'T000000Z';
    const dtStart = formatIcsDate(d.targetDate);
    const summary = `[WA Court] ${d.label} (${d.cutoffTime})`;
    const description = `${d.actionSummary}\\n\\nRule: ${d.ruleCitation}\\nResponsible: ${d.party}${d.strictWarning ? '\\n\\nWARNING: ' + d.strictWarning : ''}`;

    icsLines.push('BEGIN:VEVENT');
    icsLines.push(`UID:wa-court-deadline-${d.id}-${dtStart}@wacourtbuilder.com`);
    icsLines.push(`DTSTAMP:${dtStamp}`);
    icsLines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    icsLines.push(`SUMMARY:${summary}`);
    icsLines.push(`DESCRIPTION:${description}`);
    icsLines.push('STATUS:CONFIRMED');
    icsLines.push('BEGIN:VALARM');
    icsLines.push('TRIGGER:-P1D');
    icsLines.push('ACTION:DISPLAY');
    icsLines.push(`DESCRIPTION:Reminder: ${d.label} is due tomorrow by ${d.cutoffTime}`);
    icsLines.push('END:VALARM');
    icsLines.push('END:VEVENT');
  });

  icsLines.push('END:VCALENDAR');
  return icsLines.join('\r\n');
}
