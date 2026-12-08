export enum HondaBikeModelId {
  BEAT_SCOOPY_GENIO = 'BEAT_SCOOPY_GENIO',
  VARIO_125_150_160 = 'VARIO_125_150_160',
  PCX_ADV_STYLO = 'PCX_ADV_STYLO',
  CBR150R_CB150R_SONIC = 'CBR150R_CB150R_SONIC',
  CRF_150L_250L = 'CRF_150L_250L',
  CBR250RR_FORZA = 'CBR250RR_FORZA',
}

export interface HondaBikeModelInfo {
  id: HondaBikeModelId;
  displayName: string;
  subtitle: string;
  primaryTableId: number;
  defaultBaudRate: number;
}

export const HONDA_BIKE_MODELS: HondaBikeModelInfo[] = [
  {
    id: HondaBikeModelId.BEAT_SCOOPY_GENIO,
    displayName: 'BeAT / Scoopy / Genio eSP',
    subtitle: '110cc PGM-FI • K-Line 10400 bps • DLC 4-Pin',
    primaryTableId: 0x11,
    defaultBaudRate: 10400,
  },
  {
    id: HondaBikeModelId.VARIO_125_150_160,
    displayName: 'Vario 125 / 150 / 160',
    subtitle: 'eSP / eSP+ • K-Line 10400 bps • Table 0x11/0x17',
    primaryTableId: 0x17,
    defaultBaudRate: 10400,
  },
  {
    id: HondaBikeModelId.PCX_ADV_STYLO,
    displayName: 'PCX 160 / ADV 160 / Stylo',
    subtitle: 'Smart Key & ISS • K-Line 10400 bps',
    primaryTableId: 0x17,
    defaultBaudRate: 10400,
  },
  {
    id: HondaBikeModelId.CBR150R_CB150R_SONIC,
    displayName: 'CBR150R / CB150R / Sonic / GTR',
    subtitle: 'DOHC 150cc PGM-FI • K-Line 10400 bps',
    primaryTableId: 0x11,
    defaultBaudRate: 10400,
  },
  {
    id: HondaBikeModelId.CRF_150L_250L,
    displayName: 'CRF150L / CRF250 Rally',
    subtitle: 'Trail PGM-FI • K-Line 10400 bps',
    primaryTableId: 0x11,
    defaultBaudRate: 10400,
  },
  {
    id: HondaBikeModelId.CBR250RR_FORZA,
    displayName: 'CBR250RR / Forza 250',
    subtitle: 'Twin / Big Scooter • K-Line 10400 bps',
    primaryTableId: 0x17,
    defaultBaudRate: 10400,
  },
];

export enum EcuConnectionStage {
  DISCONNECTED = 0,
  USB_READY = 1,
  FTDI_OPENED = 2,
  FAST_INIT_WAKEUP = 3,
  SESSION_INIT = 4,
  CONNECTED = 5,
}

export const CONNECTION_STAGE_LABELS: Record<EcuConnectionStage, string> = {
  [EcuConnectionStage.DISCONNECTED]: 'Terputus',
  [EcuConnectionStage.USB_READY]: 'OTG / FTDI Siap',
  [EcuConnectionStage.FTDI_OPENED]: 'Port Serial Terbuka',
  [EcuConnectionStage.FAST_INIT_WAKEUP]: 'Sinyal Wakeup K-Line (70/130ms)',
  [EcuConnectionStage.SESSION_INIT]: 'Inisialisasi Sesi ECM',
  [EcuConnectionStage.CONNECTED]: 'ECU Terhubung',
};

export interface HondaLiveTelemetry {
  timestampMs: number;
  rpm: number | null;
  tpsVoltage: number | null;
  tpsPercent: number | null;
  ectCelsius: number | null;
  ectVoltage: number | null;
  iatCelsius: number | null;
  iatVoltage: number | null;
  mapKpa: number | null;
  mapVoltage: number | null;
  batteryVoltage: number | null;
  injectorMs: number | null;
  ignitionDeg: number | null;
  o2Voltage: number | null;
  iacvSteps: number | null;
  speedKmh: number | null;
  sideStandDown: boolean | null;
  bankAngleOk: boolean | null;
  rawHex: string;
}

export enum DtcSeverity {
  CRITICAL = 'CRITICAL',
  WARNING = 'WARNING',
  INFO = 'INFO',
}

export interface DtcEntry {
  code: string;
  milLong: number;
  milShort: number;
  title: string;
  component: string;
  symptoms: string;
  inspectionSteps: string;
  severity: DtcSeverity;
  isCurrent?: boolean;
  isStored?: boolean;
}

export enum HexDirection {
  TX = 'TX',
  RX = 'RX',
  SYS = 'SYS',
}

export interface HexLogEntry {
  id: number;
  timeLabel: string;
  direction: HexDirection;
  payloadHex: string;
  note: string;
}

export interface UsbDeviceSummary {
  deviceId: string;
  productName: string;
  manufacturerName: string;
  vendorIdHex: string;
  productIdHex: string;
  chipLabel: string;
  hasPermission: boolean;
  isSimulator: boolean;
}

export interface DiagnosticSnapshot {
  id: number;
  timestampMs: number;
  bikeModelName: string;
  ecuId: string;
  rpm: number | null;
  tpsPercent: number | null;
  tpsVoltage: number | null;
  ectCelsius: number | null;
  batteryVoltage: number | null;
  injectorMs: number | null;
  dtcSummary: string;
  rawHex: string;
}
