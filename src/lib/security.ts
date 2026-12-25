/**
 * Play-Protect-style client-side security helpers:
 * - Plain-language Android permission catalog
 * - Documented catalog permissions per Netra app
 * - Curated hacking-tool / spyware / patcher / dual-use reference signatures
 * - Fake app & impersonation detector against official Netra records
 * - Pure-browser APK (ZIP) inspector extracting manifest permissions, signing files, and SHA-256
 *
 * Honesty note: Browsers cannot scan apps installed on a user's phone automatically.
 * All checks run strictly on catalog data or user-provided names, package IDs, URLs, or APK files.
 */

import {
  GUARDIAN_PACKAGE,
  GUARDIAN_REPO,
  HumanSafetyHold,
  ORG,
  isTrustedCatalogIdentity,
  isValidSha256,
  type AppRow,
  type CatalogApp,
} from './models';

export type PermissionRisk = 'normal' | 'sensitive' | 'high';

export interface PermissionInfo {
  id: string;
  label: string;
  whatItDoes: string;
  whyNeeded?: string;
  risk: PermissionRisk;
}

export const PERMISSION_CATALOG: Record<string, PermissionInfo> = {
  INTERNET: {
    id: 'INTERNET',
    label: 'Full network access',
    whatItDoes: 'Lets the app send and receive data over Wi-Fi or mobile data.',
    risk: 'normal',
  },
  ACCESS_NETWORK_STATE: {
    id: 'ACCESS_NETWORK_STATE',
    label: 'View network connections',
    whatItDoes: 'Checks whether your phone is online or on Wi-Fi before syncing.',
    risk: 'normal',
  },
  POST_NOTIFICATIONS: {
    id: 'POST_NOTIFICATIONS',
    label: 'Notifications',
    whatItDoes: 'Allows the app to show alerts, updates, or status notices in your notification bar.',
    risk: 'normal',
  },
  FOREGROUND_SERVICE: {
    id: 'FOREGROUND_SERVICE',
    label: 'Run foreground service',
    whatItDoes: 'Lets an active feature (like playback or battery monitoring) keep running with a visible notification.',
    risk: 'normal',
  },
  FOREGROUND_SERVICE_MEDIA_PLAYBACK: {
    id: 'FOREGROUND_SERVICE_MEDIA_PLAYBACK',
    label: 'Media playback service',
    whatItDoes: 'Keeps audio or video playing smoothly when you switch apps or lock your screen.',
    risk: 'normal',
  },
  FOREGROUND_SERVICE_SPECIAL_USE: {
    id: 'FOREGROUND_SERVICE_SPECIAL_USE',
    label: 'Special background task',
    whatItDoes: 'Runs an ongoing declared task while displaying a persistent notification.',
    risk: 'sensitive',
  },
  WAKE_LOCK: {
    id: 'WAKE_LOCK',
    label: 'Prevent phone from sleeping',
    whatItDoes: 'Keeps the processor awake briefly so alarms, playback, or alerts finish properly.',
    risk: 'normal',
  },
  RECEIVE_BOOT_COMPLETED: {
    id: 'RECEIVE_BOOT_COMPLETED',
    label: 'Run at startup',
    whatItDoes: 'Restarts scheduled checks or alerts after your phone reboots.',
    risk: 'normal',
  },
  VIBRATE: {
    id: 'VIBRATE',
    label: 'Control vibration',
    whatItDoes: 'Allows gentle haptics or vibration alerts.',
    risk: 'normal',
  },
  REQUEST_INSTALL_PACKAGES: {
    id: 'REQUEST_INSTALL_PACKAGES',
    label: 'Request app installs',
    whatItDoes: 'Allows opening Android’s installer confirmation screen for a downloaded APK. You still approve every install.',
    risk: 'high',
  },
  READ_MEDIA_VIDEO: {
    id: 'READ_MEDIA_VIDEO',
    label: 'Videos on device',
    whatItDoes: 'Lets the app read video files saved on your phone to play them.',
    risk: 'sensitive',
  },
  READ_MEDIA_AUDIO: {
    id: 'READ_MEDIA_AUDIO',
    label: 'Music and audio on device',
    whatItDoes: 'Lets the app browse and play MP3 or audio files stored locally.',
    risk: 'sensitive',
  },
  READ_EXTERNAL_STORAGE: {
    id: 'READ_EXTERNAL_STORAGE',
    label: 'Read shared storage (older Android)',
    whatItDoes: 'Lets the app open local files such as media or APKs on older Android versions.',
    risk: 'sensitive',
  },
  WRITE_EXTERNAL_STORAGE: {
    id: 'WRITE_EXTERNAL_STORAGE',
    label: 'Save to shared storage',
    whatItDoes: 'Lets the app save files on older Android versions.',
    risk: 'sensitive',
  },
  MANAGE_EXTERNAL_STORAGE: {
    id: 'MANAGE_EXTERNAL_STORAGE',
    label: 'All files access',
    whatItDoes: 'Grants wide access to read and modify almost every file in phone storage. Only grant if clearly needed.',
    risk: 'high',
  },
  CAMERA: {
    id: 'CAMERA',
    label: 'Camera',
    whatItDoes: 'Lets the app take photos or record video using the camera.',
    risk: 'high',
  },
  RECORD_AUDIO: {
    id: 'RECORD_AUDIO',
    label: 'Microphone',
    whatItDoes: 'Lets the app capture audio through your microphone.',
    risk: 'high',
  },
  ACCESS_COARSE_LOCATION: {
    id: 'ACCESS_COARSE_LOCATION',
    label: 'Approximate location',
    whatItDoes: 'Shares your general area (city/region level) rather than exact GPS coordinates.',
    risk: 'sensitive',
  },
  ACCESS_FINE_LOCATION: {
    id: 'ACCESS_FINE_LOCATION',
    label: 'Precise location',
    whatItDoes: 'Gives exact GPS location. Check whether the app truly needs exact coordinates.',
    risk: 'high',
  },
  ACCESS_BACKGROUND_LOCATION: {
    id: 'ACCESS_BACKGROUND_LOCATION',
    label: 'Location in background',
    whatItDoes: 'Tracks location even when the app is closed. High privacy impact.',
    risk: 'high',
  },
  READ_CONTACTS: {
    id: 'READ_CONTACTS',
    label: 'Contacts',
    whatItDoes: 'Reads names, numbers, and emails stored in your address book.',
    risk: 'high',
  },
  READ_CALL_LOG: {
    id: 'READ_CALL_LOG',
    label: 'Call history',
    whatItDoes: 'Reads your incoming, outgoing, and missed call records.',
    risk: 'high',
  },
  READ_SMS: {
    id: 'READ_SMS',
    label: 'Read SMS messages',
    whatItDoes: 'Can read text messages including bank OTPs and login codes. Very high risk in untrusted apps.',
    risk: 'high',
  },
  RECEIVE_SMS: {
    id: 'RECEIVE_SMS',
    label: 'Receive SMS messages',
    whatItDoes: 'Can intercept incoming text messages as they arrive, including verification codes.',
    risk: 'high',
  },
  SEND_SMS: {
    id: 'SEND_SMS',
    label: 'Send SMS messages',
    whatItDoes: 'Can send text messages using your SIM, which can cost money or spread spam.',
    risk: 'high',
  },
  READ_PHONE_STATE: {
    id: 'READ_PHONE_STATE',
    label: 'Phone status and identity',
    whatItDoes: 'Can see cellular network status and whether a call is active.',
    risk: 'sensitive',
  },
  SYSTEM_ALERT_WINDOW: {
    id: 'SYSTEM_ALERT_WINDOW',
    label: 'Display over other apps',
    whatItDoes: 'Lets an app draw windows on top of other apps. Fake apps abuse this to steal passwords or tap clicks.',
    risk: 'high',
  },
  BIND_ACCESSIBILITY_SERVICE: {
    id: 'BIND_ACCESSIBILITY_SERVICE',
    label: 'Accessibility control',
    whatItDoes: 'Can read screen content and perform taps automatically. Often abused by spyware and banking Trojans.',
    risk: 'high',
  },
  BIND_DEVICE_ADMIN: {
    id: 'BIND_DEVICE_ADMIN',
    label: 'Device admin control',
    whatItDoes: 'Can enforce screen locks or block uninstallation. Never enable for unfamiliar apps.',
    risk: 'high',
  },
  BIND_NOTIFICATION_LISTENER_SERVICE: {
    id: 'BIND_NOTIFICATION_LISTENER_SERVICE',
    label: 'Read all notifications',
    whatItDoes: 'Can see every message preview, OTP, and alert from all apps on your phone.',
    risk: 'high',
  },
  QUERY_ALL_PACKAGES: {
    id: 'QUERY_ALL_PACKAGES',
    label: 'See installed apps list',
    whatItDoes: 'Allows inspecting which other apps are installed on your phone.',
    risk: 'sensitive',
  },
  PACKAGE_USAGE_STATS: {
    id: 'PACKAGE_USAGE_STATS',
    label: 'Usage access',
    whatItDoes: 'Lets the app see which apps you open and for how long.',
    risk: 'high',
  },
  REQUEST_IGNORE_BATTERY_OPTIMIZATIONS: {
    id: 'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    label: 'Ignore battery optimizations',
    whatItDoes: 'Asks Android not to pause the app in the background so timely alerts still fire.',
    risk: 'sensitive',
  },
  SCHEDULE_EXACT_ALARM: {
    id: 'SCHEDULE_EXACT_ALARM',
    label: 'Exact alarms & reminders',
    whatItDoes: 'Triggers alerts or spoken announcements at exact times.',
    risk: 'normal',
  },
  BLUETOOTH_CONNECT: {
    id: 'BLUETOOTH_CONNECT',
    label: 'Bluetooth devices',
    whatItDoes: 'Lets the app connect to paired Bluetooth audio or accessories.',
    risk: 'sensitive',
  },
  READ_CALENDAR: {
    id: 'READ_CALENDAR',
    label: 'Calendar',
    whatItDoes: 'Lets the app read events from your calendar.',
    risk: 'sensitive',
  },
  ACCESS_WIFI_STATE: {
    id: 'ACCESS_WIFI_STATE',
    label: 'View Wi-Fi state',
    whatItDoes: 'Checks Wi-Fi availability and connection state.',
    risk: 'normal',
  },
  CHANGE_WIFI_STATE: {
    id: 'CHANGE_WIFI_STATE',
    label: 'Change Wi-Fi state',
    whatItDoes: 'Can toggle or change Wi-Fi connections.',
    risk: 'sensitive',
  },
  BATTERY_STATS: {
    id: 'BATTERY_STATS',
    label: 'Battery statistics',
    whatItDoes: 'Reads battery level, charging, and health diagnostics.',
    risk: 'normal',
  },
};

export function lookupPermission(rawName: string): PermissionInfo {
  const short = rawName.trim().replace(/^android\.permission\./, '').toUpperCase();
  const known = PERMISSION_CATALOG[short];
  if (known) return known;
  const highHints = ['SMS', 'CALL', 'ADMIN', 'ACCESSIBILITY', 'INSTALL', 'OVERLAY', 'ROOT', 'SUPERUSER', 'KEYLOG', 'LOCATION'];
  const sensitiveHints = ['CAMERA', 'AUDIO', 'MIC', 'STORAGE', 'MEDIA', 'CONTACT', 'ACCOUNT', 'PHONE', 'PACKAGE', 'USAGE'];
  const risk: PermissionRisk = highHints.some((h) => short.includes(h))
    ? 'high'
    : sensitiveHints.some((h) => short.includes(h))
    ? 'sensitive'
    : 'normal';
  return {
    id: short,
    label: short
      .toLowerCase()
      .split('_')
      .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
      .join(' '),
    whatItDoes: `Android permission (${rawName}). Review carefully on the Android install prompt.`,
    risk,
  };
}

/**
 * Expected/documented permission notices for official Netra catalog apps
 * derived strictly from each app's stated purpose & Android architecture.
 */
export function getCatalogPermissionNotice(app: CatalogApp): {
  sourceLabel: string;
  permissions: PermissionInfo[];
} {
  const withReason = (id: string, whyNeeded: string): PermissionInfo => ({
    ...lookupPermission(id),
    whyNeeded,
  });

  switch (app.id) {
    case 'netra-eco':
      return {
        sourceLabel: 'Documented app permissions (verify exact manifest inside the APK verifier below)',
        permissions: [
          withReason('INTERNET', 'Loads the live app catalog, release notes, and APK downloads from GitHub.'),
          withReason('REQUEST_INSTALL_PACKAGES', 'Hands a downloaded APK to Android’s installer for your manual approval.'),
          withReason('QUERY_ALL_PACKAGES', 'Checks installed Netra apps on Android to show Update / Up to date status.'),
          withReason('POST_NOTIFICATIONS', 'Shows optional download progress and new release alerts.'),
          withReason('SCHEDULE_EXACT_ALARM', 'Supports optional Time Speak Out half-hour announcements.'),
        ],
      };
    case 'battery-sentinel':
    case 'netra-battery-guardian':
      return {
        sourceLabel: 'Expected from app purpose (Android will display exact manifest permissions before install)',
        permissions: [
          withReason('POST_NOTIFICATIONS', 'Delivers heat and charge-target battery alerts.'),
          withReason('FOREGROUND_SERVICE', 'Monitors charging and temperature readings when enabled.'),
          withReason('RECEIVE_BOOT_COMPLETED', 'Restores your configured battery alerts after reboot.'),
          withReason('WAKE_LOCK', 'Allows alert announcements to finish cleanly.'),
        ],
      };
    case 'netra-charge':
      return {
        sourceLabel: 'Expected from app purpose (Android will display exact manifest permissions before install)',
        permissions: [
          withReason('POST_NOTIFICATIONS', 'Keeps charger voice alert monitoring active.'),
          withReason('FOREGROUND_SERVICE', 'Detects charger connect/disconnect and battery percentage changes.'),
          withReason('RECEIVE_BOOT_COMPLETED', 'Resumes charger announcements after restarting your phone.'),
        ],
      };
    case 'netra-hub':
      return {
        sourceLabel: 'Expected from app purpose (Android will display exact manifest permissions before install)',
        permissions: [
          withReason('INTERNET', 'Fetches official IMD subdivision and NDMA CAP weather/disaster alerts.'),
          withReason('ACCESS_COARSE_LOCATION', 'Matches regional weather warnings near your area on device.'),
          withReason('POST_NOTIFICATIONS', 'Notifies and speaks verified Yellow, Orange, and Red warnings.'),
          withReason('FOREGROUND_SERVICE', 'Runs periodic safety warning checks (subject to Android limits).'),
          withReason('RECEIVE_BOOT_COMPLETED', 'Restores safety monitoring after reboot.'),
        ],
      };
    case 'prayagi-privacy':
      return {
        sourceLabel: 'Expected from app purpose (Android will display exact manifest permissions before install)',
        permissions: [
          withReason('POST_NOTIFICATIONS', 'Alerts you about microphone and camera activity transparency notices.'),
          withReason('QUERY_ALL_PACKAGES', 'Identifies apps requesting sensor/privacy access for transparency reports.'),
          withReason('PACKAGE_USAGE_STATS', 'Optional access if you inspect foreground app usage history.'),
        ],
      };
    case 'netra-player':
      return {
        sourceLabel: 'Expected from app purpose (Android will display exact manifest permissions before install)',
        permissions: [
          withReason('READ_MEDIA_VIDEO', 'Finds and plays video files stored on your phone.'),
          withReason('READ_MEDIA_AUDIO', 'Finds and plays MP3 and audio files stored on your phone.'),
          withReason('FOREGROUND_SERVICE_MEDIA_PLAYBACK', 'Continues playing audio when the app is minimized.'),
          withReason('POST_NOTIFICATIONS', 'Shows playback controls in your notification shade.'),
        ],
      };
    case 'netra-trikaal':
      return {
        sourceLabel: 'Expected from app purpose (Android will display exact manifest permissions before install)',
        permissions: [
          withReason('INTERNET', 'Opens update pages or optional external links when tapped.'),
          withReason('POST_NOTIFICATIONS', 'Optional daily panchang or reminder notifications if enabled.'),
        ],
      };
    case 'kbc':
      return {
        sourceLabel: 'Expected from app purpose (Android will display exact manifest permissions before install)',
        permissions: [
          withReason('INTERNET', 'Checks app updates and loads online quiz assets when needed.'),
          withReason('VIBRATE', 'Provides subtle tap feedback during quiz answers.'),
        ],
      };
    default:
      return {
        sourceLabel: 'Standard pre-install check (inspect the APK file locally to view its exact manifest permissions)',
        permissions: [
          withReason('INTERNET', 'Used if the app connects to online services or release checks.'),
        ],
      };
  }
}

export type RiskSeverity = 'high' | 'medium' | 'low';

export interface RiskSignature {
  id: string;
  name: string;
  category: 'Exploit & Hacking Tool' | 'Spyware / Stalkerware' | 'Patcher / Tampering Tool' | 'Dual-Use Security Tool' | 'Impersonation / Scam Pattern';
  severity: RiskSeverity;
  patterns: string[];
  problem: string;
  advice: string;
}

export const RISK_SIGNATURES: RiskSignature[] = [
  {
    id: 'luckypatcher',
    name: 'Lucky Patcher / Billing Bypass Tool',
    category: 'Patcher / Tampering Tool',
    severity: 'high',
    patterns: ['luckypatcher', 'lucky patcher', 'com.chelpus', 'com.dimonvideo.luckypatcher', 'com.forpda.lp', 'inappbilling patcher'],
    problem: 'Modifies other apps’ code, strips license checks, and disables app signatures. Fake clones frequently bundle trojans or adware.',
    advice: 'Avoid installing. Reinstall any modified app from its verified official source and run Google Play Protect on your phone.',
  },
  {
    id: 'gameguardian',
    name: 'GameGuardian / Memory Editor',
    category: 'Patcher / Tampering Tool',
    severity: 'high',
    patterns: ['gameguardian', 'com.gameguardian', 'catch_.me_.if_.you_.can', 'cheatengine', 'cheat engine', 'freedom.apk'],
    problem: 'Attaches to running app memory to alter values. Often requires root or virtual-space hacks and is widely spoofed with malware.',
    advice: 'Remove untrusted memory editors and avoid granting root or overlay access to modified APK clones.',
  },
  {
    id: 'nethunter',
    name: 'Kali NetHunter / Penetration Testing Suite',
    category: 'Exploit & Hacking Tool',
    severity: 'high',
    patterns: ['nethunter', 'com.offsec.nethunter', 'org.kali', 'kalilinux', 'metasploit', 'meterpreter', 'msfvenom', 'sqlmap', 'aircrack'],
    problem: 'Offensive penetration-testing and exploitation tools. Powerful on authorized test labs, but risky on personal phones and frequently trojanized outside official security repos.',
    advice: 'If you did not intentionally install this for authorized security work, remove it immediately and review root/shell access.',
  },
  {
    id: 'network-attack',
    name: 'Network Interception / Spoofing Tool',
    category: 'Exploit & Hacking Tool',
    severity: 'high',
    patterns: ['zanti', 'dsploit', 'csploit', 'droidsheep', 'wifikill', 'intercepter-ng', 'faceniff', 'wps wpa tester', 'wifihack', 'wifi hacker'],
    problem: 'Attempts ARP spoofing, packet sniffing, or unauthorized Wi-Fi disruption. Can expose traffic, violate local laws, or carry hidden payloads.',
    advice: 'Uninstall unknown Wi-Fi "hacking" apps immediately and run Play Protect. Change router passwords if unexpected tools were active.',
  },
  {
    id: 'frida-hooking',
    name: 'Runtime Hooking / Reverse-Engineering Tool',
    category: 'Exploit & Hacking Tool',
    severity: 'high',
    patterns: ['frida-server', 're.frida', 'xposed', 'de.robv.android.xposed', 'lsposed', 'substrate', 'com.saurik.substrate', 'httpcanary', 'packetcapture'],
    problem: 'Can intercept HTTPS traffic or alter how apps execute in memory (including banking and authentication apps).',
    advice: 'Only keep these on dedicated developer test devices. Remove them from primary phones containing banking or personal accounts.',
  },
  {
    id: 'stalkerware',
    name: 'Spyware / Stalkerware Risk Indicator',
    category: 'Spyware / Stalkerware',
    severity: 'high',
    patterns: ['flexispy', 'mspy', 'spyzie', 'cocospy', 'spyic', 'hoverwatch', 'kidsguard', 'cerberus', 'keylogger', 'sms tracker', 'call recorder hidden', 'stealth spy', 'whatsapp hack', 'insta hack'],
    problem: 'Designed to silently record calls, messages, keystrokes, GPS location, or screen activity without the phone owner’s knowledge.',
    advice: 'Disconnect from sensitive accounts, run Android Play Protect, check Settings → Accessibility & Device Admin apps, and consider a factory reset after backing up clean files.',
  },
  {
    id: 'rat-payload',
    name: 'Remote Access Trojan (RAT) / Dropper Pattern',
    category: 'Exploit & Hacking Tool',
    severity: 'high',
    patterns: ['spynote', 'spy note', 'craxsrat', 'ahmyth', 'androrat', 'droidjack', 'cobaltstrike', 'anubis', 'flubot', 'brata', 'joker malware', 'harly'],
    problem: 'Known Android remote-access malware families capable of stealing OTPs, banking credentials, contacts, and remote-controlling the device.',
    advice: 'Do NOT install. If already on a phone, turn on Airplane mode, remove Device Admin / Accessibility rights, uninstall it, and change banking/email passwords from another device.',
  },
  {
    id: 'dual-use-root',
    name: 'Root Management / Privilege Tool (Dual-Use)',
    category: 'Dual-Use Security Tool',
    severity: 'medium',
    patterns: ['magisk', 'com.topjohnwu.magisk', 'supersu', 'eu.chainfire.supersu', 'kernelsu', 'kingroot', 'kingoroot', 'shizuku', 'moe.shizuku'],
    problem: 'Grants elevated system control. Legitimate developers sometimes use Magisk/Shizuku, but one-click root tools (KingRoot/KingoRoot) carry severe malware and privacy risks.',
    advice: 'Verify why it is installed. Remove one-click rooters immediately; banking apps may also block rooted phones for your protection.',
  },
  {
    id: 'dual-use-dev',
    name: 'Terminal / Network Utility (Dual-Use)',
    category: 'Dual-Use Security Tool',
    severity: 'medium',
    patterns: ['com.termux', 'termux', 'org.nmap', 'nmap', 'wireshark', 'tpacketcapture', 'burp', 'mitmproxy', 'adb shell', 'ladb'],
    problem: 'Legitimate developer and network diagnostic tools that are not inherently malware—but attackers sometimes abuse terminals or proxies to run scripts.',
    advice: 'Safe only if you intentionally installed it from an official source (e.g. F-Droid/GitHub/Play Store) and understand what scripts you run.',
  },
  {
    id: 'fake-scam-apk',
    name: 'Fake / Modded APK & Scam Lure Pattern',
    category: 'Impersonation / Scam Pattern',
    severity: 'high',
    patterns: ['mod apk', 'modapk', 'cracked', 'premium unlocked', 'free diamonds', 'free uc', 'kyc update', 'pm kisan apk', 'challan apk', 'electricity bill apk', 'rto challan', 'aadhaar update apk', 'pan update apk', 'loan instant apk'],
    problem: 'Common phishing and malware lures distributed over WhatsApp/Telegram to steal SMS OTPs, banking details, and contacts.',
    advice: 'Never install APKs sent via unknown chats or claiming free paid features/urgent KYC updates. Report the link immediately.',
  },
];

export interface TargetCheckResult {
  query: string;
  verdict: 'high-risk' | 'impersonation' | 'caution' | 'verified-official' | 'unknown';
  headline: string;
  summary: string;
  matchedSignatures: RiskSignature[];
  officialMatch?: CatalogApp;
  warnings: string[];
  advice: string[];
}

const TRUSTED_DOWNLOAD_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'raw.githubusercontent.com',
  'prayagi-store-and-services.github.io',
]);

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

export function checkTargetRisk(rawInput: string, catalogRows: AppRow[]): TargetCheckResult {
  const input = rawInput.trim();
  const lower = normalizeText(input);
  const warnings: string[] = [];
  const advice: string[] = [];

  if (!input) {
    return {
      query: '',
      verdict: 'unknown',
      headline: 'Enter an app name, package ID, or link to check',
      summary: 'Nothing is checked automatically inside your phone because web browsers cannot read installed Android apps.',
      matchedSignatures: [],
      warnings: [],
      advice: [],
    };
  }

  // 1. Exact official catalog check
  const exactOfficial = catalogRows.find((r) => {
    const a = r.app;
    const latestUrl = r.latest?.apkUrl?.toLowerCase() ?? '';
    return (
      a.packageName.toLowerCase() === lower ||
      a.id.toLowerCase() === lower ||
      a.name.toLowerCase() === lower ||
      (latestUrl && latestUrl === lower) ||
      a.siteUrl.toLowerCase() === lower
    );
  });

  if (exactOfficial && isTrustedCatalogIdentity(exactOfficial.app.id, exactOfficial.app.repo, exactOfficial.app.packageName)) {
    return {
      query: input,
      verdict: 'verified-official',
      headline: `Matches official ${exactOfficial.app.name}`,
      summary: `Confirmed in the Netra Ecosystem catalog (${exactOfficial.app.packageName}) under trusted publisher ${exactOfficial.app.repo}.`,
      matchedSignatures: [],
      officialMatch: exactOfficial.app,
      warnings: HumanSafetyHold.matches(exactOfficial.app.repo, exactOfficial.app.packageName)
        ? [HumanSafetyHold.MESSAGE]
        : [],
      advice: [
        'Still verify the downloaded APK’s SHA-256 checksum before installing on Android.',
        'Install only from the official GitHub release link listed on this store.',
      ],
    };
  }

  // 2. Check hacking/spyware/patcher/scam signatures
  const matchedSignatures = RISK_SIGNATURES.filter((sig) =>
    sig.patterns.some((p) => lower.includes(p))
  );

  // 3. Check URL host trust
  let isUrl = false;
  let host = '';
  try {
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      const u = new URL(input);
      isUrl = true;
      host = u.hostname.toLowerCase();
      if (u.protocol === 'http:') {
        warnings.push('Unencrypted HTTP link — attackers on the same Wi-Fi can tamper with downloads.');
      }
      if (!TRUSTED_DOWNLOAD_HOSTS.has(host)) {
        warnings.push(`Unofficial download host: "${host}" is not an official Netra GitHub host.`);
      }
      if (host.includes('netra') || host.includes('prayagi')) {
        warnings.push(`Lookalike host "${host}" contains Netra/Prayagi branding outside the official github.io / github.com pages.`);
      }
    }
  } catch {
    // not a URL
  }

  // 4. Check Netra / Prayagi impersonation
  const mentionsBrand =
    lower.includes('netra') || lower.includes('prayagi') || lower.includes('trikaal') || lower.includes('battery sentinel');
  if (mentionsBrand && !exactOfficial) {
    warnings.push('Uses Netra or Prayagi branding, but does not match any verified official package ID, name, or release URL.');
    advice.push('Compare the package ID and SHA-256 checksum against the official Netra Ecosystem catalog.');
    advice.push('Report this app immediately so the Netra team can warn other users.');
  }

  // 5. Suspicious APK file or shortener URL hints
  if (isUrl && /\b(bit\.ly|tinyurl\.com|t\.me|mediafire\.com|mega\.nz|drive\.google\.com|apkcombo|apkpure|happymod)\b/i.test(lower)) {
    warnings.push('Shared file/shortener or third-party APK mirror link — original publisher signature cannot be guaranteed.');
  }

  const highHits = matchedSignatures.filter((s) => s.severity === 'high');
  const medHits = matchedSignatures.filter((s) => s.severity === 'medium');

  if (highHits.length > 0) {
    return {
      query: input,
      verdict: 'high-risk',
      headline: `High-risk tool detected: ${highHits[0].name}`,
      summary: highHits[0].problem,
      matchedSignatures,
      warnings,
      advice: Array.from(new Set([...highHits.map((s) => s.advice), ...advice])),
    };
  }

  if (mentionsBrand && !exactOfficial) {
    return {
      query: input,
      verdict: 'impersonation',
      headline: 'Possible fake or lookalike Netra app',
      summary: 'This name, package ID, or link resembles a Netra app but does not match any verified record in the official catalog.',
      matchedSignatures,
      warnings,
      advice: [
        'Do not install APKs that imitate Netra Ecosystem outside verified GitHub releases.',
        'Submit a fake-app report below so it can be investigated.',
      ],
    };
  }

  if (medHits.length > 0 || warnings.length > 0) {
    return {
      query: input,
      verdict: 'caution',
      headline: medHits.length > 0 ? `Dual-use / advanced tool: ${medHits[0].name}` : 'Caution: verify this source carefully',
      summary:
        medHits.length > 0
          ? medHits[0].problem
          : 'This entry shows untrusted host or distribution signals. Verify the publisher and SHA-256 checksum before installing.',
      matchedSignatures,
      warnings,
      advice: Array.from(
        new Set([
          ...medHits.map((s) => s.advice),
          'Prefer official app stores or verified developer GitHub releases.',
          ...advice,
        ])
      ),
    };
  }

  return {
    query: input,
    verdict: 'unknown',
    headline: 'No known match in local security list',
    summary:
      'This does NOT guarantee the app is safe. New malware and fake clones appear every day. Inspect the APK file locally or scan your phone with Android Google Play Protect.',
    matchedSignatures: [],
    warnings: [],
    advice: [
      'Check the app’s permissions before installing—especially SMS, Accessibility, Device Admin, and Overlay.',
      'If this came from an unknown WhatsApp/Telegram forward, do not install it.',
      'Open Google Play Store → Profile → Play Protect → Scan on your Android phone.',
    ],
  };
}

export interface CatalogSecurityRow {
  app: CatalogApp;
  trustedIdentity: boolean;
  validSha: boolean;
  httpsGitHubHost: boolean;
  humanSafetyOk: boolean;
  status: 'verified' | 'warning' | 'hold';
  issues: string[];
}

export function analyzeCatalogSecurity(rows: AppRow[]): CatalogSecurityRow[] {
  return rows.map((row) => {
    const trustedIdentity = isTrustedCatalogIdentity(row.app.id, row.app.repo, row.app.packageName);
    const validSha = row.latest ? isValidSha256(row.latest.sha256) : false;
    let httpsGitHubHost = false;
    if (row.latest?.apkUrl) {
      try {
        const u = new URL(row.latest.apkUrl);
        httpsGitHubHost = u.protocol === 'https:' && TRUSTED_DOWNLOAD_HOSTS.has(u.hostname.toLowerCase());
      } catch {
        httpsGitHubHost = false;
      }
    }
    const isHub = HumanSafetyHold.matches(row.app.repo, row.app.packageName);
    const humanSafetyOk = !isHub || HumanSafetyHold.allowed(row.latest);
    const issues: string[] = [];
    if (!trustedIdentity) {
      issues.push(`Repository "${row.app.repo || 'missing'}" or package ID failed official Netra verification (${ORG} / ${GUARDIAN_REPO}).`);
    }
    if (row.latest && !validSha) {
      issues.push('Published release is missing a valid 64-character SHA-256 checksum.');
    }
    if (row.latest && !httpsGitHubHost) {
      issues.push('APK download URL does not point to a trusted HTTPS GitHub host.');
    }
    if (!humanSafetyOk) {
      issues.push(HumanSafetyHold.MESSAGE);
    }

    const status: CatalogSecurityRow['status'] = !humanSafetyOk
      ? 'hold'
      : !trustedIdentity || (row.latest !== null && (!validSha || !httpsGitHubHost))
      ? 'warning'
      : 'verified';

    return {
      app: row.app,
      trustedIdentity,
      validSha,
      httpsGitHubHost,
      humanSafetyOk,
      status,
      issues,
    };
  });
}

export interface ApkInspectionResult {
  fileName: string;
  fileSize: number;
  sha256: string;
  isValidZip: boolean;
  hasManifest: boolean;
  hasDex: boolean;
  hasNativeLibs: boolean;
  signingFiles: string[];
  permissions: PermissionInfo[];
  dangerousCombos: string[];
  signatureHits: RiskSignature[];
  matchedRelease?: { appName: string; versionName: string; shaMatch: boolean; sizeMatch: boolean };
  parseNote?: string;
}

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  uncompressedSize: number;
  localHeaderOffset: number;
}

function readUint16LE(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function readUint32LE(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

function extractPermissionStrings(bytes: Uint8Array): string[] {
  const found = new Set<string>();
  const addMatch = (raw: string) => {
    const cleaned = raw.trim();
    if (/^android\.permission\.[A-Z0-9_]{3,64}$/.test(cleaned)) {
      found.add(cleaned);
    }
  };

  // Scan ASCII bytes
  let ascii = '';
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    if (c >= 32 && c <= 126) {
      ascii += String.fromCharCode(c);
    } else if (ascii.length > 0) {
      if (ascii.includes('android.permission.')) {
        const matches = ascii.match(/android\.permission\.[A-Z0-9_]{3,64}/g);
        if (matches) matches.forEach(addMatch);
      }
      ascii = '';
    }
  }
  if (ascii.includes('android.permission.')) {
    const matches = ascii.match(/android\.permission\.[A-Z0-9_]{3,64}/g);
    if (matches) matches.forEach(addMatch);
  }

  // Scan UTF-16LE bytes (Android binary XML stores string pools in UTF-16LE or UTF-8)
  let u16 = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const lo = bytes[i];
    const hi = bytes[i + 1];
    if (hi === 0 && lo >= 32 && lo <= 126) {
      u16 += String.fromCharCode(lo);
    } else if (u16.length > 0) {
      if (u16.includes('android.permission.')) {
        const matches = u16.match(/android\.permission\.[A-Z0-9_]{3,64}/g);
        if (matches) matches.forEach(addMatch);
      }
      u16 = '';
    }
  }
  if (u16.includes('android.permission.')) {
    const matches = u16.match(/android\.permission\.[A-Z0-9_]{3,64}/g);
    if (matches) matches.forEach(addMatch);
  }

  return Array.from(found).sort();
}

function detectRawStringSignatures(text: string): RiskSignature[] {
  const lower = text.toLowerCase();
  return RISK_SIGNATURES.filter((sig) => sig.patterns.some((p) => lower.includes(p)));
}

async function inflateRawBytes(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser does not support DecompressionStream.');
  }
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  await writer.write(copy);
  await writer.close();
  const response = new Response(stream.readable);
  const buf = await response.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Parses a ZIP/APK central directory strictly in-browser to verify structure,
 * signing entries, and extract real `android.permission.*` strings from `AndroidManifest.xml`.
 */
export async function inspectApkFile(
  file: File,
  catalogRows: AppRow[],
  expectedSha?: string,
  expectedSize?: number
): Promise<ApkInspectionResult> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Compute SHA-256
  if (!window.crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context.');
  }
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const hashBytes = new Uint8Array(digest);
  let sha256 = '';
  for (let i = 0; i < hashBytes.length; i++) {
    sha256 += hashBytes[i].toString(16).padStart(2, '0');
  }

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  const searchStart = Math.max(0, bytes.length - 65558);
  for (let i = bytes.length - 22; i >= searchStart; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }

  const fileNameHits = detectRawStringSignatures(file.name);

  if (eocdOffset === -1) {
    return {
      fileName: file.name,
      fileSize: file.size,
      sha256,
      isValidZip: false,
      hasManifest: false,
      hasDex: false,
      hasNativeLibs: false,
      signingFiles: [],
      permissions: [],
      dangerousCombos: [],
      signatureHits: fileNameHits,
      parseNote: 'This file is not a valid ZIP/APK archive.',
    };
  }

  const totalEntries = readUint16LE(view, eocdOffset + 10);
  const cdOffset = readUint32LE(view, eocdOffset + 16);
  const decoder = new TextDecoder('utf-8', { fatal: false });

  const entries: ZipEntry[] = [];
  let cursor = cdOffset;
  for (let i = 0; i < totalEntries && cursor + 46 <= bytes.length; i++) {
    if (readUint32LE(view, cursor) !== 0x02014b50) break;
    const method = readUint16LE(view, cursor + 10);
    const compressedSize = readUint32LE(view, cursor + 20);
    const uncompressedSize = readUint32LE(view, cursor + 24);
    const nameLen = readUint16LE(view, cursor + 28);
    const extraLen = readUint16LE(view, cursor + 30);
    const commentLen = readUint16LE(view, cursor + 32);
    const localHeaderOffset = readUint32LE(view, cursor + 42);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    entries.push({ name, method, compressedSize, uncompressedSize, localHeaderOffset });
    cursor += 46 + nameLen + extraLen + commentLen;
  }

  const hasManifest = entries.some((e) => e.name === 'AndroidManifest.xml');
  const hasDex = entries.some((e) => /^classes\d*\.dex$/.test(e.name));
  const hasNativeLibs = entries.some((e) => e.name.startsWith('lib/'));
  const signingFiles = entries
    .map((e) => e.name)
    .filter((n) => /^META-INF\/.+\.(RSA|DSA|EC|SF)$/i.test(n));

  let permissions: PermissionInfo[] = [];
  let parseNote: string | undefined;
  const manifestEntry = entries.find((e) => e.name === 'AndroidManifest.xml');
  if (manifestEntry && manifestEntry.localHeaderOffset + 30 <= bytes.length) {
    try {
      const lh = manifestEntry.localHeaderOffset;
      if (readUint32LE(view, lh) === 0x04034b50) {
        const lhNameLen = readUint16LE(view, lh + 26);
        const lhExtraLen = readUint16LE(view, lh + 28);
        const dataStart = lh + 30 + lhNameLen + lhExtraLen;
        const compressed = bytes.subarray(dataStart, dataStart + manifestEntry.compressedSize);
        const manifestBytes =
          manifestEntry.method === 0
            ? compressed
            : manifestEntry.method === 8
            ? await inflateRawBytes(compressed)
            : null;
        if (manifestBytes) {
          const permStrings = extractPermissionStrings(manifestBytes);
          const order: Record<PermissionRisk, number> = { high: 0, sensitive: 1, normal: 2 };
          permissions = permStrings
            .map(lookupPermission)
            .sort((a, b) => order[a.risk] - order[b.risk] || a.label.localeCompare(b.label));
          if (permissions.length === 0) {
            parseNote = 'Manifest parsed, but no android.permission.* strings were found.';
          }
        } else {
          parseNote = `AndroidManifest.xml uses unsupported compression method (${manifestEntry.method}).`;
        }
      }
    } catch {
      parseNote = 'Could not decompress AndroidManifest.xml in this browser; SHA-256 and archive checks still completed.';
    }
  } else if (!hasManifest) {
    parseNote = 'Archive does not contain AndroidManifest.xml (not a standard Android APK).';
  }

  // Detect dangerous permission combinations commonly seen in spyware / banking Trojans
  const permIds = new Set(permissions.map((p) => p.id));
  const dangerousCombos: string[] = [];
  if (permIds.has('BIND_ACCESSIBILITY_SERVICE') && (permIds.has('SYSTEM_ALERT_WINDOW') || permIds.has('READ_SMS') || permIds.has('RECEIVE_SMS'))) {
    dangerousCombos.push('Accessibility + Overlay/SMS: classic pattern used by banking Trojans to read screens and steal OTPs.');
  }
  if ((permIds.has('READ_SMS') || permIds.has('RECEIVE_SMS')) && permIds.has('READ_CONTACTS') && permIds.has('INTERNET')) {
    dangerousCombos.push('SMS + Contacts + Internet: can intercept verification codes and spread spam links.');
  }
  if (permIds.has('BIND_DEVICE_ADMIN') && permIds.has('BIND_ACCESSIBILITY_SERVICE')) {
    dangerousCombos.push('Device Admin + Accessibility: very hard to uninstall if malicious.');
  }
  if (permIds.has('RECORD_AUDIO') && permIds.has('CAMERA') && permIds.has('ACCESS_BACKGROUND_LOCATION')) {
    dangerousCombos.push('Microphone + Camera + Background Location: high surveillance / stalkerware risk unless clearly expected.');
  }
  if (permIds.has('REQUEST_INSTALL_PACKAGES') && permIds.has('QUERY_ALL_PACKAGES') && permIds.has('SYSTEM_ALERT_WINDOW')) {
    dangerousCombos.push('Install APKs + See All Apps + Overlay: common dropper pattern used to push fake updates.');
  }

  // Check file name + ZIP entry names against risk signatures
  const entryText = [file.name, ...entries.slice(0, 400).map((e) => e.name)].join(' ');
  const signatureHits = detectRawStringSignatures(entryText);

  // Match against expected hash or official catalog
  let matchedRelease: ApkInspectionResult['matchedRelease'];
  const cleanExp = expectedSha?.trim().toLowerCase() ?? '';
  if (isValidSha256(cleanExp)) {
    matchedRelease = {
      appName: 'Expected release',
      versionName: '',
      shaMatch: sha256 === cleanExp,
      sizeMatch: expectedSize && expectedSize > 0 ? file.size === expectedSize : true,
    };
  } else {
    const official = catalogRows.find((r) => r.latest?.sha256?.toLowerCase() === sha256);
    if (official?.latest) {
      matchedRelease = {
        appName: official.app.name,
        versionName: official.latest.versionName,
        shaMatch: true,
        sizeMatch: file.size === official.latest.size,
      };
    }
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    sha256,
    isValidZip: true,
    hasManifest,
    hasDex,
    hasNativeLibs,
    signingFiles,
    permissions,
    dangerousCombos,
    signatureHits,
    matchedRelease,
    parseNote,
  };
}

export function trustedPackageIdSet(): Set<string> {
  return new Set([GUARDIAN_PACKAGE, 'com.prayagi.netraeco']);
}
