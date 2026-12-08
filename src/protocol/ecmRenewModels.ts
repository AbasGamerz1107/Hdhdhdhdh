import { HondaBikeModelId } from './models';

export enum HondaEcuVendor {
  AUTO_DETECT = 'AUTO_DETECT',
  KEIHIN_PGM_FI = 'KEIHIN_PGM_FI',
  SHINDENGEN_PGM_FI = 'SHINDENGEN_PGM_FI',
}

export const HONDA_ECU_VENDORS: Record<
  HondaEcuVendor,
  { displayName: string; description: string }
> = {
  [HondaEcuVendor.AUTO_DETECT]: {
    displayName: 'Deteksi Otomatis',
    description: 'Memilih protokol Keihin / Shindengen berdasarkan ID ECM & tipe motor',
  },
  [HondaEcuVendor.KEIHIN_PGM_FI]: {
    displayName: 'Keihin PGM-FI',
    description: 'BeAT FI/eSP, Scoopy, Vario 110/125/150, CBR150R, CB150R, CRF150L',
  },
  [HondaEcuVendor.SHINDENGEN_PGM_FI]: {
    displayName: 'Shindengen PGM-FI',
    description: 'Genio, BeAT Deluxe, Scoopy eSP+, Vario 160, PCX 160, ADV 160, Stylo',
  },
};

export enum EcmRenewMode {
  FULL_RENEW_VIRGIN = 'FULL_RENEW_VIRGIN',
  FACTORY_RESET_ADAPTATION = 'FACTORY_RESET_ADAPTATION',
  TPS_IDLE_CALIBRATION = 'TPS_IDLE_CALIBRATION',
}

export const ECM_RENEW_MODES: Array<{
  id: EcmRenewMode;
  shortTitle: string;
  fullTitle: string;
  badgeText: string;
  description: string;
}> = [
  {
    id: EcmRenewMode.FULL_RENEW_VIRGIN,
    shortTitle: 'Renew Virgin',
    fullTitle: 'Renew ECM (Virgin / Hapus ECMID)',
    badgeText: 'Smart Key / Swap',
    description:
      'Mengosongkan pairing ECMID Smart Key & memori adaptasi EEPROM ke kondisi baru (Virgin) agar ECM bekas dapat dipairing dengan SCU baru.',
  },
  {
    id: EcmRenewMode.FACTORY_RESET_ADAPTATION,
    shortTitle: 'Reset Pabrik',
    fullTitle: 'Reset ECM & Adaptasi Pabrik',
    badgeText: 'Semua PGM-FI',
    description:
      'Menghapus seluruh kode DTC aktif/tersimpan, fuel trim, learning IACV, dan mengembalikan parameter ECM ke setelan awal pabrik.',
  },
  {
    id: EcmRenewMode.TPS_IDLE_CALIBRATION,
    shortTitle: 'Reset TPS/Idle',
    fullTitle: 'Kalibrasi Ulang Sensor TPS & IACV',
    badgeText: 'Idle / Gas',
    description:
      'Mengatur ulang titik nol (0°) bukaan Throttle Position Sensor (TPS) serta posisi dasar katup IACV setelah servis throttle body.',
  },
];

export enum RenewStepStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  SUCCESS = 'SUCCESS',
  WARNING = 'WARNING',
  FAILED = 'FAILED',
}

export interface RenewStepItem {
  id: string;
  title: string;
  subtitle: string;
  commandHex: string;
  responseHex: string;
  status: RenewStepStatus;
}

export function defaultRenewSteps(mode: EcmRenewMode): RenewStepItem[] {
  const execSubtitle =
    mode === EcmRenewMode.FULL_RENEW_VIRGIN
      ? 'Menghapus ECMID Smart Key & mengembalikan status Virgin'
      : mode === EcmRenewMode.FACTORY_RESET_ADAPTATION
        ? 'Mereset memori adaptasi fuel trim, IACV & DTC'
        : 'Mereset kalibrasi titik 0° sensor TPS & langkah IACV';

  const shortTitle =
    ECM_RENEW_MODES.find((m) => m.id === mode)?.shortTitle ?? 'Renew';

  return [
    {
      id: 'fast_init',
      title: '1. Fast-Init K-Line & Wakeup',
      subtitle: 'Pulsa 70ms LOW / 130ms HIGH + frame FE 04 72 8C',
      commandHex: '',
      responseHex: '',
      status: RenewStepStatus.PENDING,
    },
    {
      id: 'read_identity',
      title: '2. Verifikasi ID & Keamanan ECM',
      subtitle: 'Membaca ID ROM ECM, cek RPM = 0 & tegangan aki',
      commandHex: '',
      responseHex: '',
      status: RenewStepStatus.PENDING,
    },
    {
      id: 'extended_session',
      title: '3. Masuk Mode Servis Extended',
      subtitle: 'Membuka sesi penulisan parameter diagnostik ECM',
      commandHex: '',
      responseHex: '',
      status: RenewStepStatus.PENDING,
    },
    {
      id: 'execute_renew',
      title: `4. Eksekusi ${shortTitle}`,
      subtitle: execSubtitle,
      commandHex: '',
      responseHex: '',
      status: RenewStepStatus.PENDING,
    },
    {
      id: 'verify_clean',
      title: '5. Verifikasi Memori & Finalisasi',
      subtitle: 'Konfirmasi respons ACK ECM & pastikan 0 kode DTC tersisa',
      commandHex: '',
      responseHex: '',
      status: RenewStepStatus.PENDING,
    },
  ];
}

export interface EcmFamilyInfo {
  prefix: string;
  modelHint: string;
  vendor: HondaEcuVendor;
  supportsSmartKey: boolean;
  romIdPrefixes?: string[];
}

export const HONDA_ECM_KNOWN_PREFIXES: EcmFamilyInfo[] = [
  { prefix: 'K2F', modelHint: 'Scoopy Prestige / Stylish Keyless', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K2V', modelHint: 'Vario 125 Smart Key', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K1Z', modelHint: 'PCX 160 / e:HEV Keyless', vendor: HondaEcuVendor.SHINDENGEN_PGM_FI, supportsSmartKey: true },
  {
    prefix: 'K2S',
    modelHint: 'Vario 160 ABS/CBS Keyless',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    supportsSmartKey: true,
    romIdPrefixes: ['01046B0F01', '01046B0F'],
  },
  { prefix: 'K3V', modelHint: 'Stylo 160 Keyless', vendor: HondaEcuVendor.SHINDENGEN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K0WL', modelHint: 'ADV 160 Keyless', vendor: HondaEcuVendor.SHINDENGEN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K0W', modelHint: 'ADV 150 / ADV 160 Keyless', vendor: HondaEcuVendor.SHINDENGEN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K0B', modelHint: 'Forza 250 Keyless', vendor: HondaEcuVendor.SHINDENGEN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K77', modelHint: 'SH150i Keyless', vendor: HondaEcuVendor.SHINDENGEN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K0G', modelHint: 'Super Cub C125 / Monkey Keyless', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K0J', modelHint: 'Genio / BeAT Deluxe eSP', vendor: HondaEcuVendor.SHINDENGEN_PGM_FI, supportsSmartKey: false },
  { prefix: 'K1A', modelHint: 'BeAT Deluxe Smart Key (2024+) / Street', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K59', modelHint: 'Vario 150 eSP Keyless', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K60', modelHint: 'Vario 125 eSP', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K97', modelHint: 'PCX 150 Lokal Keyless', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: true },
  { prefix: 'K81', modelHint: 'BeAT eSP / Eco', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: false },
  { prefix: 'K44', modelHint: 'BeAT FI / Scoopy FI', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: false },
  { prefix: 'K15', modelHint: 'CB150R / CBR150R', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: false },
  { prefix: 'K56', modelHint: 'Sonic 150R / Supra GTR', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: false },
  { prefix: 'K84', modelHint: 'CRF150L', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: false },
  { prefix: 'K64', modelHint: 'CBR250RR', vendor: HondaEcuVendor.KEIHIN_PGM_FI, supportsSmartKey: false },
];

export function identifyEcmFamily(
  ecuIdText: string | null | undefined,
  selectedModel: HondaBikeModelId,
): EcmFamilyInfo {
  if (ecuIdText && ecuIdText.trim().length > 0) {
    const normalized = ecuIdText.toUpperCase();
    const compactHex = normalized.replace(/[\s-]/g, '');
    const byRom = HONDA_ECM_KNOWN_PREFIXES.find((info) =>
      info.romIdPrefixes?.some((rom) => compactHex.startsWith(rom) || compactHex.includes(rom)),
    );
    if (byRom) return byRom;

    const byPrefix = HONDA_ECM_KNOWN_PREFIXES.find((info) => normalized.includes(info.prefix));
    if (byPrefix) return byPrefix;
  }

  switch (selectedModel) {
    case HondaBikeModelId.PCX_ADV_STYLO:
      return {
        prefix: 'K1Z/K0W/K3V',
        modelHint: 'PCX 160 / ADV 160 / Stylo',
        vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
        supportsSmartKey: true,
      };
    case HondaBikeModelId.VARIO_125_150_160:
      return {
        prefix: 'K59/K2V/K2S',
        modelHint: 'Vario 125 / 150 / 160',
        vendor: HondaEcuVendor.KEIHIN_PGM_FI,
        supportsSmartKey: true,
      };
    case HondaBikeModelId.BEAT_SCOOPY_GENIO:
      return {
        prefix: 'K2F/K1A/K0J',
        modelHint: 'BeAT / Scoopy / Genio eSP',
        vendor: HondaEcuVendor.KEIHIN_PGM_FI,
        supportsSmartKey: true,
      };
    case HondaBikeModelId.CBR250RR_FORZA:
      return {
        prefix: 'K0B/K64',
        modelHint: 'CBR250RR / Forza 250',
        vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
        supportsSmartKey: true,
      };
    default:
      return {
        prefix: 'PGM-FI',
        modelHint: 'Honda Sport / Trail PGM-FI',
        vendor: HondaEcuVendor.KEIHIN_PGM_FI,
        supportsSmartKey: false,
      };
  }
}
