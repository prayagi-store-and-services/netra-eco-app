/** Ported from RequestApp.kt, CrashReporter.kt, and UsagePing.kt */

import { SELF_VERSION } from './models';

const FORMSUBMIT_ENDPOINT = 'https://formsubmit.co/ajax/prayagideepak@gmail.com';
const REQUEST_DAY_KEY = 'netra_app_request_last_day';
const CRASH_STORAGE_KEY = 'netra_last_crash_report';
const USAGE_ENABLED_KEY = 'netra_usage_enabled';
const USAGE_DAY_KEY = 'netra_usage_last_day';
const USAGE_MONTH_KEY = 'netra_usage_last_month';
const USAGE_COMMIT_URL =
  'https://firestore.googleapis.com/v1/projects/netra-ai-jan/databases/(default)/documents:commit';
const USAGE_DOC_ROOT =
  'projects/netra-ai-jan/databases/(default)/documents/netra_active/';

export const MAX_REQUEST = 1000;
export const MAX_CONTACT = 120;

export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canSendRequestToday(): boolean {
  try {
    return window.localStorage.getItem(REQUEST_DAY_KEY) !== todayKey();
  } catch {
    return true;
  }
}

export function buildRequestPreview(request: string, contact: string): string {
  const lines = [
    `Your request:\n${request.trim().slice(0, MAX_REQUEST)}`,
  ];
  const c = contact.trim().slice(0, MAX_CONTACT);
  if (c) lines.push(`Contact (optional):\n${c}`);
  lines.push(`App version: ${SELF_VERSION} (web)`);
  lines.push(`Browser: ${navigator.platform || 'Unknown'}`);
  return lines.join('\n\n');
}

function formSubmitAccepted(body: string): boolean {
  return /"success"\s*:\s*"?true"?/i.test(body);
}

export async function sendAppRequest(request: string, contact: string): Promise<boolean> {
  if (!canSendRequestToday()) return false;
  const payload: Record<string, string> = {
    _subject: '[Netra] New app request',
    _captcha: 'false',
    _template: 'table',
    request: request.trim().slice(0, MAX_REQUEST),
    app_version: `${SELF_VERSION} (web)`,
    device: navigator.platform || 'Web',
  };
  const c = contact.trim().slice(0, MAX_CONTACT);
  if (c) payload.contact_optional = c;
  try {
    const res = await fetch(FORMSUBMIT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return false;
    const text = await res.text();
    const ok = formSubmitAccepted(text);
    if (ok) {
      window.localStorage.setItem(REQUEST_DAY_KEY, todayKey());
    }
    return ok;
  } catch {
    return false;
  }
}

export interface SavedCrash {
  version: string;
  crashedAt: number;
  trace: string;
}

export function installWebCrashReporter(): void {
  const save = (name: string, stack?: string) => {
    try {
      const cleaned = (stack || name).slice(0, 6000);
      const entry: SavedCrash = {
        version: `${SELF_VERSION} (web)`,
        crashedAt: Date.now(),
        trace: cleaned,
      };
      window.localStorage.setItem(CRASH_STORAGE_KEY, JSON.stringify(entry));
    } catch {
      // ignore
    }
  };
  window.addEventListener('error', (event) => {
    save(event.error?.name || 'Error', event.error?.stack || `${event.filename}:${event.lineno}`);
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { name?: string; stack?: string } | undefined;
    save(reason?.name || 'UnhandledRejection', reason?.stack);
  });
}

export function getCrashPreview(): string | null {
  try {
    const raw = window.localStorage.getItem(CRASH_STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SavedCrash;
    const timeStr = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date(saved.crashedAt));
    return `App: NetraEco\nApp version: ${saved.version}\nCrash time: ${timeStr}\nPlatform: ${navigator.platform || 'Unknown'}\n\nLast crash (class names and code locations only):\n${saved.trace}`;
  } catch {
    return null;
  }
}

export async function sendManualCrashReport(): Promise<boolean> {
  try {
    const raw = window.localStorage.getItem(CRASH_STORAGE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw) as SavedCrash;
    const res = await fetch(FORMSUBMIT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: '[Netra] Manual crash report: NetraEco',
        _captcha: 'false',
        _template: 'table',
        app: 'NetraEco',
        device: navigator.platform || 'Web',
        app_version: saved.version,
        crash_time: new Date(saved.crashedAt).toISOString(),
        stack_trace: saved.trace,
      }),
    });
    if (!res.ok) return false;
    const text = await res.text();
    return formSubmitAccepted(text);
  } catch {
    return false;
  }
}

export function isUsagePingEnabled(): boolean {
  try {
    return window.localStorage.getItem(USAGE_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setUsagePingEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(USAGE_ENABLED_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export async function usagePingIfDue(): Promise<void> {
  if (!isUsagePingEnabled()) return;
  const now = new Date();
  const day = now.toISOString().slice(0, 10).replace(/-/g, '');
  const month = day.slice(0, 6);
  const send = async (docId: string) => {
    try {
      const res = await fetch(USAGE_COMMIT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          writes: [
            {
              transform: {
                document: `${USAGE_DOC_ROOT}${docId}`,
                fieldTransforms: [
                  {
                    fieldPath: 'count',
                    increment: { integerValue: '1' },
                  },
                ],
              },
            },
          ],
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  };
  try {
    if (window.localStorage.getItem(USAGE_DAY_KEY) !== day && (await send(`netra-eco_${day}`))) {
      window.localStorage.setItem(USAGE_DAY_KEY, day);
    }
    if (
      window.localStorage.getItem(USAGE_MONTH_KEY) !== month &&
      (await send(`netra-eco_${month}`))
    ) {
      window.localStorage.setItem(USAGE_MONTH_KEY, month);
    }
  } catch {
    // ignore
  }
}

const SECURITY_REPORT_DAY_KEY = 'netra_security_report_last_day';
const SECURITY_REPORT_COUNT_KEY = 'netra_security_report_today_count';
const MAX_SECURITY_REPORTS_PER_DAY = 5;

export interface SecurityReportInput {
  reportType: 'Fake or clone app' | 'Hacking tool / malware' | 'Suspicious permission / behavior' | 'Broken checksum or download';
  appName: string;
  packageOrUrl: string;
  sha256: string;
  details: string;
  contact: string;
}

export function remainingSecurityReportsToday(): number {
  try {
    const day = window.localStorage.getItem(SECURITY_REPORT_DAY_KEY);
    if (day !== todayKey()) return MAX_SECURITY_REPORTS_PER_DAY;
    const count = parseInt(window.localStorage.getItem(SECURITY_REPORT_COUNT_KEY) ?? '0', 10);
    return Math.max(0, MAX_SECURITY_REPORTS_PER_DAY - (Number.isNaN(count) ? 0 : count));
  } catch {
    return MAX_SECURITY_REPORTS_PER_DAY;
  }
}

export function buildSecurityReportPreview(input: SecurityReportInput): string {
  const lines = [
    `Report type: ${input.reportType}`,
    `App name: ${input.appName.trim().slice(0, 120)}`,
  ];
  if (input.packageOrUrl.trim()) {
    lines.push(`Package ID / URL: ${input.packageOrUrl.trim().slice(0, 260)}`);
  }
  if (input.sha256.trim()) {
    lines.push(`SHA-256: ${input.sha256.trim().slice(0, 64)}`);
  }
  lines.push(`Details:\n${input.details.trim().slice(0, MAX_REQUEST)}`);
  if (input.contact.trim()) {
    lines.push(`Contact (optional): ${input.contact.trim().slice(0, MAX_CONTACT)}`);
  }
  lines.push(`Submitted from: Netra Ecosystem ${SELF_VERSION} (web)`);
  return lines.join('\n\n');
}

export async function sendSecurityReport(input: SecurityReportInput): Promise<boolean> {
  if (remainingSecurityReportsToday() <= 0) return false;
  const payload: Record<string, string> = {
    _subject: `[Netra Security] ${input.reportType}: ${input.appName.trim().slice(0, 80)}`,
    _captcha: 'false',
    _template: 'table',
    report_type: input.reportType,
    app_name: input.appName.trim().slice(0, 120),
    package_or_url: input.packageOrUrl.trim().slice(0, 260) || 'Not provided',
    sha256: input.sha256.trim().slice(0, 64) || 'Not provided',
    details: input.details.trim().slice(0, MAX_REQUEST),
    app_version: `${SELF_VERSION} (web)`,
  };
  if (input.contact.trim()) payload.contact_optional = input.contact.trim().slice(0, MAX_CONTACT);

  try {
    const res = await fetch(FORMSUBMIT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return false;
    const text = await res.text();
    const ok = formSubmitAccepted(text);
    if (ok) {
      const today = todayKey();
      const prevDay = window.localStorage.getItem(SECURITY_REPORT_DAY_KEY);
      const prevCount =
        prevDay === today
          ? parseInt(window.localStorage.getItem(SECURITY_REPORT_COUNT_KEY) ?? '0', 10) || 0
          : 0;
      window.localStorage.setItem(SECURITY_REPORT_DAY_KEY, today);
      window.localStorage.setItem(SECURITY_REPORT_COUNT_KEY, String(prevCount + 1));
    }
    return ok;
  } catch {
    return false;
  }
}

