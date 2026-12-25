/** Ported from TimeSpeakOut.kt and TimeSpeaker.kt using Web Speech API. */

const KEY_ENABLED = 'netra_timespeak_enabled';
const KEY_LAST_SPOKE = 'netra_timespeak_last_spoke';
const KEY_LAST_SKIP = 'netra_timespeak_last_skip';

export const SILENT_START_HOUR = 23;
export const SILENT_END_HOUR = 6;

export function isTimeSpeakEnabled(): boolean {
  try {
    const v = window.localStorage.getItem(KEY_ENABLED);
    return v === null ? true : v === 'true';
  } catch {
    return true;
  }
}

export function setTimeSpeakEnabled(on: boolean): void {
  try {
    window.localStorage.setItem(KEY_ENABLED, String(on));
  } catch {
    // ignore
  }
}

export function getLastSpokeAt(): number {
  try {
    const raw = window.localStorage.getItem(KEY_LAST_SPOKE);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function getLastSkipReason(): string | null {
  try {
    return window.localStorage.getItem(KEY_LAST_SKIP);
  } catch {
    return null;
  }
}

export function markTimeSpeakFired(spokeAt: number | null, skipReason: string | null): void {
  try {
    if (spokeAt !== null) window.localStorage.setItem(KEY_LAST_SPOKE, String(spokeAt));
    if (skipReason !== null) window.localStorage.setItem(KEY_LAST_SKIP, skipReason);
    else window.localStorage.removeItem(KEY_LAST_SKIP);
  } catch {
    // ignore
  }
}

export function isSilentAt(nowMillis: number): boolean {
  const hour = new Date(nowMillis).getHours();
  return hour >= SILENT_START_HOUR || hour < SILENT_END_HOUR;
}

export function nextSlotMillis(from: number): number {
  const d = new Date(from);
  d.setSeconds(0, 0);
  if (d.getMinutes() < 30) {
    d.setMinutes(30);
  } else {
    d.setHours(d.getHours() + 1, 0, 0, 0);
  }
  let guard = 0;
  while (isSilentAt(d.getTime()) && guard < 48) {
    d.setTime(d.getTime() + 30 * 60 * 1000);
    guard++;
  }
  return d.getTime();
}

export function englishTimeLine(nowMillis: number): string {
  const d = new Date(nowMillis);
  let hour = d.getHours();
  const minute = d.getMinutes();
  const ampm = hour < 12 ? 'AM' : 'PM';
  hour %= 12;
  if (hour === 0) hour = 12;
  return `The time is ${hour}:${String(minute).padStart(2, '0')} ${ampm}.`;
}

function hindiPartOfDay(hour: number): string {
  if (hour >= 4 && hour <= 11) return 'सुबह के';
  if (hour >= 12 && hour <= 16) return 'दोपहर के';
  if (hour >= 17 && hour <= 19) return 'शाम के';
  return 'रात के';
}

export function hindiTimeLine(nowMillis: number): string {
  const d = new Date(nowMillis);
  let hour = d.getHours();
  const minute = d.getMinutes();
  const part = hindiPartOfDay(hour);
  hour %= 12;
  if (hour === 0) hour = 12;
  const hm = minute === 0 ? `${hour} बजे` : `${hour} बजकर ${minute} मिनट`;
  return `समय है, ${part} ${hm}।`;
}

export function formatSlotTime(millis: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(millis));
}

export function speakTimeAnnouncement(
  nowMillis: number,
  isTest: boolean,
  onDone: (status: string) => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone('Speech synthesis is unavailable in this browser.');
    return;
  }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const voices = synth.getVoices();
    const hasHindi = voices.some((v) => v.lang.toLowerCase().startsWith('hi'));
    const baseLine = hasHindi ? hindiTimeLine(nowMillis) : englishTimeLine(nowMillis);
    const text = isTest
      ? hasHindi
        ? `परीक्षण घोषणा। ${baseLine}`
        : `Test announcement. ${baseLine}`
      : baseLine;
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = hasHindi ? 'hi-IN' : 'en-US';
    utt.onend = () => onDone('Test announcement finished.');
    utt.onerror = () => onDone('Could not play speech announcement in this browser.');
    synth.speak(utt);
  } catch {
    onDone('Could not play speech announcement in this browser.');
  }
}
