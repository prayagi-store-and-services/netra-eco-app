/** Ported from FestivalData.kt and FestivalBanner.kt */

export interface Fest {
  ymd: number;
  name: string;
  dateMayShift: boolean;
}

export interface Indep {
  country: string;
  month: number;
  day: number;
}

export interface Condolence {
  from: number;
  to: number;
  name: string;
  country: string;
  text: string;
}

export type BannerKind = 'SORROW' | 'FEST' | 'SOON';

export interface Banner {
  kind: BannerKind;
  title: string;
  text: string;
  accent: string;
  accent2: string;
}

export const CONDOLENCES: Condolence[] = [];

export const INDEP: Indep[] = [{ country: 'India', month: 8, day: 15 }];

export const FEST: Fest[] = [
  { ymd: 20260103, name: "Hazarat Ali's Birthday", dateMayShift: false },
  { ymd: 20260113, name: 'Lohri', dateMayShift: false },
  { ymd: 20260114, name: 'Makar Sankranti', dateMayShift: false },
  { ymd: 20260114, name: 'Pongal', dateMayShift: false },
  { ymd: 20260123, name: 'Vasant Panchami', dateMayShift: false },
  { ymd: 20260126, name: 'Republic Day', dateMayShift: false },
  { ymd: 20260201, name: 'Guru Ravidas Jayanti', dateMayShift: false },
  { ymd: 20260212, name: 'Maharishi Dayanand Saraswati Jayanti', dateMayShift: false },
  { ymd: 20260215, name: 'Maha Shivaratri', dateMayShift: false },
  { ymd: 20260219, name: 'Ramadan Start', dateMayShift: false },
  { ymd: 20260219, name: 'Shivaji Jayanti', dateMayShift: false },
  { ymd: 20260303, name: 'Holika Dahana', dateMayShift: false },
  { ymd: 20260304, name: 'Holi', dateMayShift: false },
  { ymd: 20260319, name: 'Gudi Padwa', dateMayShift: false },
  { ymd: 20260319, name: 'Ugadi', dateMayShift: false },
  { ymd: 20260320, name: 'Jamat Ul-Vida', dateMayShift: false },
  { ymd: 20260321, name: 'Ramzan Id', dateMayShift: false },
  { ymd: 20260326, name: 'Rama Navami', dateMayShift: false },
  { ymd: 20260331, name: 'Mahavir Jayanti', dateMayShift: false },
  { ymd: 20260402, name: 'Maundy Thursday', dateMayShift: false },
  { ymd: 20260403, name: 'Good Friday', dateMayShift: false },
  { ymd: 20260405, name: 'Easter Day', dateMayShift: false },
  { ymd: 20260414, name: 'Ambedkar Jayanti', dateMayShift: false },
  { ymd: 20260414, name: 'Mesadi', dateMayShift: false },
  { ymd: 20260414, name: 'Vaisakhi', dateMayShift: false },
  { ymd: 20260415, name: 'Bahag Bihu', dateMayShift: false },
  { ymd: 20260501, name: 'Buddha Purnima', dateMayShift: false },
  { ymd: 20260501, name: "International Worker's Day", dateMayShift: false },
  { ymd: 20260509, name: 'Birthday of Rabindranath', dateMayShift: false },
  { ymd: 20260528, name: 'Bakrid', dateMayShift: false },
  { ymd: 20260716, name: 'Rath Yatra', dateMayShift: false },
  { ymd: 20260729, name: 'Guru Purnima', dateMayShift: false },
  { ymd: 20260826, name: 'Milad un-Nabi', dateMayShift: false },
  { ymd: 20260826, name: 'Onam', dateMayShift: false },
  { ymd: 20260828, name: 'Raksha Bandhan', dateMayShift: false },
  { ymd: 20260904, name: 'Janmashtami', dateMayShift: false },
  { ymd: 20260904, name: 'Janmashtami (Smarta)', dateMayShift: false },
  { ymd: 20260914, name: 'Ganesh Chaturthi', dateMayShift: false },
  { ymd: 20261002, name: 'Mahatma Gandhi Jayanti', dateMayShift: false },
  { ymd: 20261011, name: 'First Day of Sharad Navratri', dateMayShift: false },
  { ymd: 20261017, name: 'First Day of Durga Puja Festivities', dateMayShift: false },
  { ymd: 20261018, name: 'Maha Saptami', dateMayShift: false },
  { ymd: 20261019, name: 'Maha Ashtami', dateMayShift: false },
  { ymd: 20261020, name: 'Dussehra', dateMayShift: false },
  { ymd: 20261020, name: 'Maha Navami', dateMayShift: true },
  { ymd: 20261021, name: 'Durga Puja ends (Vijaya Dashami)', dateMayShift: true },
  { ymd: 20261026, name: 'Maharishi Valmiki Jayanti', dateMayShift: false },
  { ymd: 20261029, name: 'Karaka Chaturthi', dateMayShift: false },
  { ymd: 20261108, name: 'Diwali/Deepavali', dateMayShift: false },
  { ymd: 20261108, name: 'Naraka Chaturdasi', dateMayShift: false },
  { ymd: 20261109, name: 'Govardhan Puja', dateMayShift: false },
  { ymd: 20261111, name: 'Bhai Duj', dateMayShift: false },
  { ymd: 20261115, name: 'Chhat Puja (Pratihar Sashthi/Surya Sashthi)', dateMayShift: false },
  { ymd: 20261124, name: 'Guru Nanak Jayanti', dateMayShift: false },
  { ymd: 20261223, name: "Hazarat Ali's Birthday", dateMayShift: false },
  { ymd: 20261224, name: 'Christmas Eve', dateMayShift: false },
  { ymd: 20261225, name: 'Christmas', dateMayShift: false },
  { ymd: 20261231, name: "New Year's Eve", dateMayShift: false },
  { ymd: 20270101, name: "New Year's Day", dateMayShift: false },
  { ymd: 20270114, name: 'Makar Sankranti', dateMayShift: false },
  { ymd: 20270115, name: 'Guru Govind Singh Jayanti', dateMayShift: false },
  { ymd: 20270115, name: 'Pongal', dateMayShift: false },
  { ymd: 20270126, name: 'Republic Day', dateMayShift: false },
  { ymd: 20270209, name: 'Ramadan Start', dateMayShift: true },
  { ymd: 20270211, name: 'Vasant Panchami', dateMayShift: false },
  { ymd: 20270219, name: 'Shivaji Jayanti', dateMayShift: false },
  { ymd: 20270220, name: 'Guru Ravidas Jayanti', dateMayShift: false },
  { ymd: 20270302, name: 'Maharishi Dayanand Saraswati Jayanti', dateMayShift: false },
  { ymd: 20270305, name: 'Jamat Ul-Vida', dateMayShift: false },
  { ymd: 20270306, name: 'Maha Shivaratri', dateMayShift: false },
  { ymd: 20270310, name: 'Ramzan Id', dateMayShift: true },
  { ymd: 20270322, name: 'Dolyatra', dateMayShift: false },
  { ymd: 20270322, name: 'Holi', dateMayShift: false },
  { ymd: 20270322, name: 'Holika Dahana', dateMayShift: false },
  { ymd: 20270325, name: 'Maundy Thursday', dateMayShift: false },
  { ymd: 20270326, name: 'Good Friday', dateMayShift: false },
  { ymd: 20270328, name: 'Easter Day', dateMayShift: false },
  { ymd: 20270407, name: 'Chaitra Sukhladi', dateMayShift: false },
  { ymd: 20270407, name: 'Cheti Chand', dateMayShift: false },
  { ymd: 20270407, name: 'Gudi Padwa', dateMayShift: false },
  { ymd: 20270407, name: 'Ugadi', dateMayShift: false },
  { ymd: 20270414, name: 'Ambedkar Jayanti', dateMayShift: false },
  { ymd: 20270414, name: 'Mesadi', dateMayShift: false },
  { ymd: 20270414, name: 'Vaisakhi', dateMayShift: false },
  { ymd: 20270414, name: 'Vishu', dateMayShift: false },
  { ymd: 20270415, name: 'Bahag Bihu (Assam)', dateMayShift: false },
  { ymd: 20270415, name: 'Rama Navami', dateMayShift: false },
  { ymd: 20270415, name: 'Vaisakhadi (Bengal)', dateMayShift: false },
  { ymd: 20270419, name: 'Mahavir Jayanti', dateMayShift: false },
  { ymd: 20270501, name: "International Worker's Day", dateMayShift: false },
  { ymd: 20270509, name: 'Birthday of Rabindranath', dateMayShift: false },
  { ymd: 20270517, name: 'Bakrid', dateMayShift: true },
  { ymd: 20270520, name: 'Buddha Purnima', dateMayShift: false },
  { ymd: 20270705, name: 'Rath Yatra', dateMayShift: false },
  { ymd: 20270815, name: 'Milad un-Nabi', dateMayShift: true },
  { ymd: 20270815, name: 'Parsi New Year', dateMayShift: false },
  { ymd: 20270817, name: 'Raksha Bandhan', dateMayShift: false },
  { ymd: 20270825, name: 'Janmashtami', dateMayShift: false },
  { ymd: 20270825, name: 'Janmashtami (Smarta)', dateMayShift: false },
  { ymd: 20270904, name: 'Ganesh Chaturthi', dateMayShift: false },
  { ymd: 20270912, name: 'Onam', dateMayShift: false },
  { ymd: 20270930, name: 'First Day of Sharad Navratri', dateMayShift: false },
  { ymd: 20271002, name: 'Mahatma Gandhi Jayanti', dateMayShift: false },
  { ymd: 20271005, name: 'First Day of Durga Puja Festivities', dateMayShift: false },
  { ymd: 20271006, name: 'Maha Saptami', dateMayShift: false },
  { ymd: 20271007, name: 'Maha Ashtami', dateMayShift: false },
  { ymd: 20271008, name: 'Maha Navami', dateMayShift: false },
  { ymd: 20271009, name: 'Dussehra', dateMayShift: false },
  { ymd: 20271015, name: 'Maharishi Valmiki Jayanti', dateMayShift: false },
  { ymd: 20271018, name: 'Karaka Chaturthi', dateMayShift: false },
  { ymd: 20271028, name: 'Naraka Chaturdasi', dateMayShift: false },
  { ymd: 20271029, name: 'Diwali/Deepavali', dateMayShift: false },
  { ymd: 20271030, name: 'Govardhan Puja', dateMayShift: false },
  { ymd: 20271031, name: 'Bhai Duj', dateMayShift: false },
  { ymd: 20271104, name: 'Chhat Puja (Pratihar Sashthi/Surya Sashthi)', dateMayShift: false },
  { ymd: 20271114, name: 'Guru Nanak Jayanti', dateMayShift: false },
  { ymd: 20271212, name: "Hazarat Ali's Birthday", dateMayShift: false },
  { ymd: 20271224, name: 'Christmas Eve', dateMayShift: false },
  { ymd: 20271225, name: 'Christmas', dateMayShift: false },
  { ymd: 20271231, name: "New Year's Eve", dateMayShift: false },
];

function themeFor(name: string): [string, string] {
  if (/Holi|Dolyatra/i.test(name)) return ['#F472B6', '#FACC15'];
  if (/Diwali|Deepavali|Govardhan|Bhai Duj|Naraka/i.test(name)) return ['#FBBF24', '#FB923C'];
  if (/Ramzan|Ramadan|Bakrid|Milad|Jamat|\bId\b/i.test(name)) return ['#34D399', '#A7F3D0'];
  if (/Christmas|Easter|Good Friday|Maundy/i.test(name)) return ['#F87171', '#4ADE80'];
  if (
    /Buddha|Mahavir|Navratri|Durga|Dussehra|Ganesh|Janmashtami|Rama|Shivaratri|Rath|Raksha|Onam|Pongal|Sankranti|Lohri|Ugadi|Gudi|Vaisakhi|Guru|Navami|Ashtami|Saptami|Chhat|Karaka/i.test(
      name
    )
  ) {
    return ['#FB923C', '#FBBF24'];
  }
  if (/Republic Day/i.test(name)) return ['#FF9933', '#22C55E'];
  return ['#A78BFA', '#F472B6'];
}

function toYmd(d: Date): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

export function isNavratriWindow(now = new Date()): boolean {
  const start = new Date(2026, 9, 11, 0, 0, 0).getTime();
  const end = new Date(2026, 9, 21, 0, 0, 0).getTime();
  const t = now.getTime();
  return t >= start && t < end;
}

export function pickFestivalBanner(today: Date, condolences: Condolence[] = CONDOLENCES): Banner | null {
  const t = toYmd(today);
  const sorrow = condolences.find((c) => t >= c.from && t <= c.to);
  if (sorrow) {
    const who = sorrow.name
      ? `${sorrow.name}${sorrow.country ? ` (${sorrow.country})` : ''} ke nidhan par shok. `
      : '';
    return {
      kind: 'SORROW',
      title: 'Shok sandesh',
      text: `${who}${sorrow.text}`,
      accent: '#CBD5E1',
      accent2: '#94A3B8',
    };
  }
  const m = today.getMonth() + 1;
  const d = today.getDate();
  const fests = FEST.filter((f) => f.ymd === t);
  const indep = INDEP.filter((i) => i.month === m && i.day === d).map((i) => i.country);
  if (fests.length > 0 || indep.length > 0) {
    const parts: string[] = [];
    if (fests.length > 0) {
      parts.push(
        `Aaj: ${fests
          .map((f) => `${f.name}${f.dateMayShift ? ' (date may differ by a day)' : ''}`)
          .join(', ')}`
      );
    }
    if (indep.length > 0) {
      parts.push(`Independence Day: ${indep.join(', ')}`);
    }
    const [a, b] = indep.includes('India') ? ['#FF9933', '#22C55E'] : themeFor(fests[0].name);
    return {
      kind: 'FEST',
      title: 'Shubhkamnayein',
      text: parts.join(' - '),
      accent: a,
      accent2: b,
    };
  }
  for (let k = 1; k <= 3; k++) {
    const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + k);
    const y = toYmd(next);
    const names = FEST.filter((f) => f.ymd === y).map((f) => f.name);
    if (names.length > 0) {
      const [a, b] = themeFor(names[0]);
      return {
        kind: 'SOON',
        title: 'Aane wala',
        text: `${names.join(', ')}${k === 1 ? ' - kal' : ` - ${k} din baad`}`,
        accent: a,
        accent2: b,
      };
    }
  }
  return null;
}
