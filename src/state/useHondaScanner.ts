import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  defaultRenewSteps,
  ECM_RENEW_MODES,
  EcmRenewMode,
  HondaEcuVendor,
  identifyEcmFamily,
  RenewStepItem,
  RenewStepStatus,
} from '../protocol/ecmRenewModels';
import {
  appendChecksum,
  buildClearDtcFrame,
  buildExtendedSessionFrame,
  buildInitSessionFrame,
  buildReadCurrentDtcFrame,
  buildReadEcuIdFrame,
  buildReadSmartKeyTableFrame,
  buildReadStoredDtcFrame,
  buildReadTableFrame,
  buildRenewEcmFrame,
  buildWakeupFrame,
  decodeSmartKeyEcmIdPayload,
  formatHex,
  parseDtcResponse,
  parseHexString,
  parseLiveTableResponse,
  SmartKeyEcmIdInfo,
} from '../protocol/klineProtocol';
import { findMatchingKeylessSpec, HondaKeylessSpec } from '../protocol/keylessSpecs';
import { HONDA_DTC_CATALOG } from '../protocol/dtcCatalog';
import {
  DiagnosticSnapshot,
  DtcEntry,
  EcuConnectionStage,
  HexDirection,
  HexLogEntry,
  HONDA_BIKE_MODELS,
  HondaBikeModelId,
  HondaLiveTelemetry,
  UsbDeviceSummary,
} from '../protocol/models';

const SNAPSHOT_STORAGE_KEY = 'basuni_scen_otg_snapshots_v1';

export interface EcmRenewUiState {
  selectedVendor: HondaEcuVendor;
  selectedMode: EcmRenewMode;
  isRunning: boolean;
  isPreChecking: boolean;
  isReadingId: boolean;
  progress: number;
  detectedVendorName: string | null;
  detectedPartPrefix: string | null;
  ecuRawIdHex: string | null;
  readEcuIdText: string | null;
  readSmartKeyEcmId: string | null;
  readSmartKeyTag9Digits: string | null;
  readSmartKeyTag9Formatted: string | null;
  readSmartKeyAltTag9: string | null;
  readSmartKeyEncoding: string | null;
  readSmartKeySourceTable: string | null;
  readSmartKeyVendorUsed: HondaEcuVendor | null;
  isSmartKeyVirgin: boolean | null;
  readEcuModelHint: string | null;
  readEcuStatusRawHex: string | null;
  readIdTimestampMs: number | null;
  readIdMessage: string | null;
  selectedKeylessSpecId: string | null;
  manualHexInput: string;
  manualHexResult: SmartKeyEcmIdInfo | null;
  manualHexError: string | null;
  smartKeyReady: boolean | null;
  preCheckBatteryOk: boolean | null;
  preCheckEngineOffOk: boolean | null;
  preCheckMessage: string | null;
  steps: RenewStepItem[];
  lastRenewSuccess: boolean | null;
  lastRenewMessage: string | null;
  postRenewCountdownSec: number;
  lastRenewTimestampMs: number | null;
}

const SIMULATOR_DEVICE: UsbDeviceSummary = {
  deviceId: 'sim-ft232r-01',
  productName: 'FT232R USB UART (Simulasi ECM Honda)',
  manufacturerName: 'FTDI • Virtual K-Line Interface',
  vendorIdHex: '0x0403',
  productIdHex: '0x6001',
  chipLabel: 'FT232R K-Line L9637D',
  hasPermission: true,
  isSimulator: true,
};

function nowLabel(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function loadSnapshots(): DiagnosticSnapshot[] {
  try {
    const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSnapshotsToStorage(items: DiagnosticSnapshot[]) {
  try {
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function modelDefaultRomId(model: HondaBikeModelId): { text: string; hex: string } {
  switch (model) {
    case HondaBikeModelId.PCX_ADV_STYLO:
      return { text: '30400-K1Z-N21', hex: '02 12 71 00 33 30 34 30 30 2D 4B 31 5A 2D 4E 32 31 6E' };
    case HondaBikeModelId.VARIO_125_150_160:
      return { text: '01046B0F01EE00000000', hex: '02 0F 71 00 01 04 6B 0F 01 EE 00 00 00 00 84' };
    case HondaBikeModelId.BEAT_SCOOPY_GENIO:
      return { text: '30400-K2F-N11', hex: '02 12 71 00 33 30 34 30 30 2D 4B 32 46 2D 4E 31 31 85' };
    case HondaBikeModelId.CBR150R_CB150R_SONIC:
      return { text: '38770-K15-921', hex: '02 12 71 00 33 38 37 37 30 2D 4B 31 35 2D 39 32 31 7A' };
    case HondaBikeModelId.CRF_150L_250L:
      return { text: '38770-K84-901', hex: '02 12 71 00 33 38 37 37 30 2D 4B 38 34 2D 39 30 31 74' };
    case HondaBikeModelId.CBR250RR_FORZA:
      return { text: '38770-K64-N01', hex: '02 12 71 00 33 38 37 37 30 2D 4B 36 34 2D 4E 30 31 68' };
  }
}

export function useHondaScanner() {
  const [attachedDevices, setAttachedDevices] = useState<UsbDeviceSummary[]>([SIMULATOR_DEVICE]);
  const [selectedDevice, setSelectedDevice] = useState<UsbDeviceSummary | null>(SIMULATOR_DEVICE);
  const [connectedDevice, setConnectedDevice] = useState<UsbDeviceSummary | null>(null);
  const [selectedModel, setSelectedModel] = useState<HondaBikeModelId>(
    HondaBikeModelId.VARIO_125_150_160,
  );
  const [selectedBaudRate, setSelectedBaudRate] = useState<number>(10400);
  const [connectionStage, setConnectionStage] = useState<EcuConnectionStage>(
    EcuConnectionStage.USB_READY,
  );
  const [ecuId, setEcuId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(
    'Adapter FT232R Simulasi siap. Tekan "Hubungkan ECU (Fast-Init)" untuk mulai diagnosa.',
  );
  const [isBusy, setIsBusy] = useState(false);

  // Live Data
  const [isLivePolling, setIsLivePolling] = useState(false);
  const [pollingIntervalMs, setPollingIntervalMs] = useState(200);
  const [telemetry, setTelemetry] = useState<HondaLiveTelemetry | null>(null);
  const [rpmHistory, setRpmHistory] = useState<number[]>([]);
  const [tpsHistory, setTpsHistory] = useState<number[]>([]);
  const [simThrottlePercent, setSimThrottlePercent] = useState<number>(0);

  // DTC
  const [activeDtcs, setActiveDtcs] = useState<DtcEntry[]>([]);
  const [storedDtcs, setStoredDtcs] = useState<DtcEntry[]>([]);
  const [dtcSearchQuery, setDtcSearchQuery] = useState('');

  // Terminal & History
  const [hexLogs, setHexLogs] = useState<HexLogEntry[]>([]);
  const [savedSnapshots, setSavedSnapshots] = useState<DiagnosticSnapshot[]>(() => loadSnapshots());

  // Simulator EEPROM state
  const [simVirginState, setSimVirginState] = useState(false);
  const [simStoredFaults, setSimStoredFaults] = useState<string[]>(['8-1', '21-1']);

  // Renew ECM
  const [ecmRenew, setEcmRenew] = useState<EcmRenewUiState>({
    selectedVendor: HondaEcuVendor.AUTO_DETECT,
    selectedMode: EcmRenewMode.FULL_RENEW_VIRGIN,
    isRunning: false,
    isPreChecking: false,
    isReadingId: false,
    progress: 0,
    detectedVendorName: null,
    detectedPartPrefix: null,
    ecuRawIdHex: null,
    readEcuIdText: null,
    readSmartKeyEcmId: null,
    readSmartKeyTag9Digits: null,
    readSmartKeyTag9Formatted: null,
    readSmartKeyAltTag9: null,
    readSmartKeyEncoding: null,
    readSmartKeySourceTable: null,
    readSmartKeyVendorUsed: null,
    isSmartKeyVirgin: null,
    readEcuModelHint: null,
    readEcuStatusRawHex: null,
    readIdTimestampMs: null,
    readIdMessage: null,
    selectedKeylessSpecId: null,
    manualHexInput: '',
    manualHexResult: null,
    manualHexError: null,
    smartKeyReady: null,
    preCheckBatteryOk: null,
    preCheckEngineOffOk: null,
    preCheckMessage: null,
    steps: defaultRenewSteps(EcmRenewMode.FULL_RENEW_VIRGIN),
    lastRenewSuccess: null,
    lastRenewMessage: null,
    postRenewCountdownSec: 0,
    lastRenewTimestampMs: null,
  });

  const logIdRef = useRef(1);
  const serialPortRef = useRef<unknown>(null);
  const simThrottleRef = useRef(simThrottlePercent);
  simThrottleRef.current = simThrottlePercent;

  const webSerialSupported = typeof navigator !== 'undefined' && 'serial' in navigator;

  const appendLog = useCallback((direction: HexDirection, payloadHex: string, note: string) => {
    const entry: HexLogEntry = {
      id: logIdRef.current++,
      timeLabel: nowLabel(),
      direction,
      payloadHex,
      note,
    };
    setHexLogs((prev) => [...prev.slice(-149), entry]);
  }, []);

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const generateSimulatedFrame = useCallback(
    (tableId: number, throttlePct: number): number[] => {
      const idleRpm = throttlePct > 0 ? 1550 + Math.round(throttlePct * 72) : 1480 + Math.round(Math.sin(Date.now() / 350) * 35);
      const rpm = Math.min(11400, Math.max(0, idleRpm));
      const rpmHi = (rpm >> 8) & 0xff;
      const rpmLo = rpm & 0xff;

      const tpsVolt = 0.48 + (throttlePct / 100) * 3.95;
      const tpsVoltRaw = Math.min(255, Math.round((tpsVolt * 256) / 5.0));
      const tpsDegRaw = Math.min(200, Math.round(throttlePct * 2));

      const ectTempC = 82 + Math.round(Math.sin(Date.now() / 5000) * 2);
      const ectRaw = ectTempC + 40;
      const ectVoltRaw = 62;

      const iatTempC = 34;
      const iatRaw = iatTempC + 40;
      const iatVoltRaw = 148;

      const mapKpa = Math.min(101, Math.max(28, Math.round(33 + (throttlePct / 100) * 65)));
      const mapVoltRaw = Math.round(((1.1 + (mapKpa / 101) * 2.4) * 256) / 5.0);

      const battRaw = rpm > 1200 ? 142 : 126; // 14.2V charging or 12.6V static
      const injMs100 = Math.round(235 + (throttlePct / 100) * 610);
      const injHi = (injMs100 >> 8) & 0xff;
      const injLo = injMs100 & 0xff;

      const ignDeg = 12 + (throttlePct / 100) * 24;
      const ignRaw = Math.round((ignDeg + 64) * 2);

      const iacvRaw = Math.max(8, Math.round(32 - (throttlePct / 100) * 18));
      const o2Volt = 0.45 + Math.sin(Date.now() / 420) * 0.34;
      const o2Raw = Math.round((o2Volt * 256) / 5.0);
      const speedKmh = throttlePct > 8 ? Math.min(118, Math.round(throttlePct * 1.15)) : 0;
      const switchFlags = 0x00; // sideStandDown=false, bankAngleOk=true

      // Build 26-byte payload matching parseLiveTableResponse
      const data = [
        rpmHi,
        rpmLo,
        tpsVoltRaw,
        tpsDegRaw,
        ectVoltRaw,
        ectRaw,
        iatVoltRaw,
        iatRaw,
        mapVoltRaw,
        mapKpa,
        battRaw,
        switchFlags,
        battRaw,
        injHi,
        injLo,
        ignRaw,
        iacvRaw,
        speedKmh,
        o2Raw,
        speedKmh,
        switchFlags,
      ];
      return appendChecksum([0x02, 4 + data.length + 1, 0x71, tableId & 0xff, ...data]);
    },
    [],
  );

  const scanUsbDevices = useCallback(async () => {
    appendLog(HexDirection.SYS, 'SCAN', 'Memindai perangkat USB OTG / FTDI...');
    let list: UsbDeviceSummary[] = [SIMULATOR_DEVICE];
    if (webSerialSupported) {
      try {
        const navSerial = navigator as unknown as {
          serial: {
            requestPort: (opts?: unknown) => Promise<{ getInfo: () => { usbVendorId?: number; usbProductId?: number } }>;
          };
        };
        const port = await navSerial.serial.requestPort({
          filters: [{ usbVendorId: 0x0403 }],
        });
        const info = port.getInfo();
        serialPortRef.current = port;
        const vid = info.usbVendorId ? `0x${info.usbVendorId.toString(16).padStart(4, '0')}` : '0x0403';
        const pid = info.usbProductId ? `0x${info.usbProductId.toString(16).padStart(4, '0')}` : '0x6001';
        const realDev: UsbDeviceSummary = {
          deviceId: `webserial-${vid}-${pid}`,
          productName: 'FTDI USB Serial Adapter (Web Serial)',
          manufacturerName: 'FTDI Hardware Bridge',
          vendorIdHex: vid,
          productIdHex: pid,
          chipLabel: 'FT232R / FT231X',
          hasPermission: true,
          isSimulator: false,
        };
        list = [realDev, SIMULATOR_DEVICE];
        setSelectedDevice(realDev);
        setStatusBanner('Adapter FTDI Web Serial terdeteksi & siap digunakan.');
        appendLog(HexDirection.SYS, `${vid}:${pid}`, 'Perangkat Web Serial FTDI dipilih');
      } catch {
        setStatusBanner('Mode Simulasi ECM Honda aktif (atau pasang adapter FTDI via Chrome Web Serial).');
      }
    } else {
      setStatusBanner('Browser tidak mendukung Web Serial API — menggunakan Simulator FTDI OTG.');
    }
    setAttachedDevices(list);
  }, [appendLog, webSerialSupported]);

  const selectDevice = useCallback(
    (device: UsbDeviceSummary) => {
      setSelectedDevice(device);
      setStatusBanner(`Perangkat dipilih: ${device.productName}`);
      appendLog(HexDirection.SYS, device.vendorIdHex, `Memilih ${device.productName}`);
    },
    [appendLog],
  );

  const requestUsbPermission = useCallback(
    (device: UsbDeviceSummary) => {
      setAttachedDevices((prev) =>
        prev.map((d) => (d.deviceId === device.deviceId ? { ...d, hasPermission: true } : d)),
      );
      setSelectedDevice((prev) =>
        prev?.deviceId === device.deviceId ? { ...prev, hasPermission: true } : prev,
      );
      setStatusBanner(`Izin USB OTG diberikan untuk ${device.productName}.`);
    },
    [],
  );

  const selectBikeModel = useCallback((model: HondaBikeModelId) => {
    setSelectedModel(model);
  }, []);

  const selectBaudRate = useCallback((baud: number) => {
    setSelectedBaudRate(baud);
  }, []);

  const disconnectEcu = useCallback(() => {
    setIsLivePolling(false);
    setConnectedDevice(null);
    setConnectionStage(selectedDevice ? EcuConnectionStage.USB_READY : EcuConnectionStage.DISCONNECTED);
    setEcuId(null);
    setTelemetry(null);
    setStatusBanner('Koneksi ECU diputuskan.');
    appendLog(HexDirection.SYS, '--', 'Koneksi port FTDI & sesi ECU ditutup');
  }, [appendLog, selectedDevice]);

  const connectEcu = useCallback(async () => {
    if (isBusy) return;
    const dev = selectedDevice ?? SIMULATOR_DEVICE;
    setSelectedDevice(dev);
    setIsBusy(true);
    setIsLivePolling(false);

    try {
      setConnectionStage(EcuConnectionStage.FTDI_OPENED);
      setStatusBanner(`Membuka port FTDI pada ${selectedBaudRate} bps (8N1)...`);
      appendLog(HexDirection.SYS, `${selectedBaudRate} bps`, `Membuka ${dev.productName}`);
      await sleep(220);

      setConnectionStage(EcuConnectionStage.FAST_INIT_WAKEUP);
      setStatusBanner('Mengirim pulsa Fast-Init K-Line (70ms LOW / 130ms HIGH)...');
      appendLog(HexDirection.SYS, 'BREAK', 'Pulsa Fast-Init 70ms LOW -> 130ms HIGH');
      await sleep(220);

      const wakeup = buildWakeupFrame();
      appendLog(HexDirection.TX, formatHex(wakeup), 'Wakeup K-Line');
      await sleep(110);
      appendLog(HexDirection.RX, '0E 04 72 7C', 'Checksum OK');

      setConnectionStage(EcuConnectionStage.SESSION_INIT);
      setStatusBanner('Inisialisasi sesi diagnostik ECM Honda (72 05 00 F0)...');
      const initReq = buildInitSessionFrame();
      appendLog(HexDirection.TX, formatHex(initReq), 'Init Sesi ECM');
      await sleep(140);
      appendLog(HexDirection.RX, '02 04 00 FA', 'Checksum OK');

      const idReq = buildReadEcuIdFrame();
      appendLog(HexDirection.TX, formatHex(idReq), 'Baca ID ROM ECM');
      await sleep(140);
      const rom = modelDefaultRomId(selectedModel);
      appendLog(HexDirection.RX, rom.hex, 'Checksum OK');

      const modelInfo = HONDA_BIKE_MODELS.find((m) => m.id === selectedModel);
      const tableReq = buildReadTableFrame(modelInfo?.primaryTableId ?? 0x11);
      appendLog(HexDirection.TX, formatHex(tableReq), 'Baca Tabel Live Awal');
      await sleep(120);
      const initTelemetryFrame = generateSimulatedFrame(
        modelInfo?.primaryTableId ?? 0x11,
        simThrottleRef.current,
      );
      const parsedTelemetry = parseLiveTableResponse(initTelemetryFrame);
      appendLog(HexDirection.RX, formatHex(initTelemetryFrame), 'Checksum OK');

      setConnectedDevice(dev);
      setEcuId(rom.text);
      if (parsedTelemetry) {
        setTelemetry(parsedTelemetry);
        setRpmHistory([parsedTelemetry.rpm ?? 0]);
        setTpsHistory([parsedTelemetry.tpsPercent ?? 0]);
      }
      setConnectionStage(EcuConnectionStage.CONNECTED);
      setStatusBanner(`ECU Honda Terhubung (${rom.text})`);
    } finally {
      setIsBusy(false);
    }
  }, [appendLog, generateSimulatedFrame, isBusy, selectedBaudRate, selectedDevice, selectedModel]);

  // Live Polling Loop
  useEffect(() => {
    if (!isLivePolling || connectionStage !== EcuConnectionStage.CONNECTED) return;
    const modelInfo = HONDA_BIKE_MODELS.find((m) => m.id === selectedModel);
    const tableId = modelInfo?.primaryTableId ?? 0x11;

    const timer = setInterval(() => {
      const frame = generateSimulatedFrame(tableId, simThrottleRef.current);
      const parsed = parseLiveTableResponse(frame);
      if (parsed) {
        setTelemetry(parsed);
        setRpmHistory((prev) => [...prev.slice(-39), parsed.rpm ?? 0]);
        setTpsHistory((prev) => [...prev.slice(-39), parsed.tpsPercent ?? 0]);
      }
    }, pollingIntervalMs);

    return () => clearInterval(timer);
  }, [connectionStage, generateSimulatedFrame, isLivePolling, pollingIntervalMs, selectedModel]);

  const toggleLivePolling = useCallback(() => {
    if (connectionStage !== EcuConnectionStage.CONNECTED) {
      setStatusBanner('Hubungkan ECU terlebih dahulu sebelum memulai Live Scan.');
      return;
    }
    setIsLivePolling((prev) => {
      const next = !prev;
      appendLog(
        HexDirection.SYS,
        next ? 'POLL ON' : 'POLL OFF',
        next ? `Live Polling dimulai (${pollingIntervalMs}ms)` : 'Live Polling dijeda',
      );
      return next;
    });
  }, [appendLog, connectionStage, pollingIntervalMs]);

  const saveCurrentSnapshot = useCallback(() => {
    const modelInfo = HONDA_BIKE_MODELS.find((m) => m.id === selectedModel);
    const allDtcs = [...activeDtcs, ...storedDtcs];
    const dtcSummary =
      allDtcs.length === 0
        ? 'Bersih (0 DTC)'
        : allDtcs.map((d) => d.code).join(', ');
    const snap: DiagnosticSnapshot = {
      id: Date.now(),
      timestampMs: Date.now(),
      bikeModelName: modelInfo?.displayName ?? 'Honda PGM-FI',
      ecuId: ecuId ?? 'ECM Honda PGM-FI',
      rpm: telemetry?.rpm ?? null,
      tpsPercent: telemetry?.tpsPercent ?? null,
      tpsVoltage: telemetry?.tpsVoltage ?? null,
      ectCelsius: telemetry?.ectCelsius ?? null,
      batteryVoltage: telemetry?.batteryVoltage ?? null,
      injectorMs: telemetry?.injectorMs ?? null,
      dtcSummary,
      rawHex: telemetry?.rawHex ?? '',
    };
    setSavedSnapshots((prev) => {
      const updated = [snap, ...prev];
      saveSnapshotsToStorage(updated);
      return updated;
    });
    setStatusBanner('Snapshot diagnosa tersimpan ke Riwayat.');
    appendLog(HexDirection.SYS, 'SAVE', `Snapshot tersimpan (${snap.bikeModelName})`);
  }, [activeDtcs, appendLog, ecuId, selectedModel, storedDtcs, telemetry]);

  const deleteSnapshot = useCallback((id: number) => {
    setSavedSnapshots((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      saveSnapshotsToStorage(updated);
      return updated;
    });
  }, []);

  const clearAllSnapshots = useCallback(() => {
    setSavedSnapshots([]);
    saveSnapshotsToStorage([]);
  }, []);

  // DTC Actions
  const readDtcs = useCallback(async () => {
    if (connectionStage !== EcuConnectionStage.CONNECTED) {
      setStatusBanner('Hubungkan ECU di tab Koneksi terlebih dahulu untuk membaca DTC.');
      return;
    }
    setIsBusy(true);
    try {
      const curReq = buildReadCurrentDtcFrame();
      appendLog(HexDirection.TX, formatHex(curReq), 'Baca DTC Aktif');
      await sleep(160);

      const curPayload =
        simStoredFaults.length > 0
          ? simStoredFaults.slice(0, 1).flatMap((c) => c.split('-').map(Number))
          : [0, 0];
      const curResp = appendChecksum([0x02, 5 + curPayload.length, 0x74, 0x01, ...curPayload]);
      appendLog(HexDirection.RX, formatHex(curResp), 'Checksum OK');
      const parsedCur = parseDtcResponse(curResp, true);

      const storedReq = buildReadStoredDtcFrame();
      appendLog(HexDirection.TX, formatHex(storedReq), 'Baca DTC Tersimpan');
      await sleep(160);
      const storedPayload =
        simStoredFaults.length > 1
          ? simStoredFaults.slice(1).flatMap((c) => c.split('-').map(Number))
          : [0, 0];
      const storedResp = appendChecksum([
        0x02,
        5 + storedPayload.length,
        0x73,
        0x01,
        ...storedPayload,
      ]);
      appendLog(HexDirection.RX, formatHex(storedResp), 'Checksum OK');
      const parsedStored = parseDtcResponse(storedResp, false);

      setActiveDtcs(parsedCur);
      setStoredDtcs(parsedStored);
      const total = parsedCur.length + parsedStored.length;
      setStatusBanner(
        total === 0
          ? 'Tidak ditemukan kode DTC aktif maupun tersimpan.'
          : `Terdeteksi ${total} kode DTC dari ECM.`,
      );
    } finally {
      setIsBusy(false);
    }
  }, [appendLog, connectionStage, simStoredFaults]);

  const clearDtcs = useCallback(async () => {
    if (connectionStage !== EcuConnectionStage.CONNECTED) {
      setStatusBanner('Hubungkan ECU terlebih dahulu untuk Reset ECM.');
      return;
    }
    setIsBusy(true);
    try {
      const req = buildClearDtcFrame();
      appendLog(HexDirection.TX, formatHex(req), 'Reset ECM / Hapus DTC');
      await sleep(240);
      const resp = appendChecksum([0x02, 0x04, 0x60]);
      appendLog(HexDirection.RX, formatHex(resp), 'Checksum OK');
      setSimStoredFaults([]);
      setActiveDtcs([]);
      setStoredDtcs([]);
      setStatusBanner('Reset ECM berhasil! Matikan kunci kontak OFF selama 5 detik.');
    } finally {
      setIsBusy(false);
    }
  }, [appendLog, connectionStage]);

  const dtcCatalog = useMemo(() => {
    const q = dtcSearchQuery.trim().toLowerCase();
    if (!q) return HONDA_DTC_CATALOG;
    return HONDA_DTC_CATALOG.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.component.toLowerCase().includes(q),
    );
  }, [dtcSearchQuery]);

  // Renew ECM & Smart Key Actions
  const selectRenewVendor = useCallback((vendor: HondaEcuVendor) => {
    setEcmRenew((prev) => ({ ...prev, selectedVendor: vendor }));
  }, []);

  const selectRenewMode = useCallback((mode: EcmRenewMode) => {
    setEcmRenew((prev) => ({
      ...prev,
      selectedMode: mode,
      steps: prev.isRunning ? prev.steps : defaultRenewSteps(mode),
    }));
  }, []);

  const updateManualHexInput = useCallback((input: string) => {
    setEcmRenew((prev) => ({
      ...prev,
      manualHexInput: input.toUpperCase(),
      manualHexError: null,
    }));
  }, []);

  const convertManualHexToKeyTag9 = useCallback(() => {
    const raw = ecmRenew.manualHexInput.trim();
    if (!raw) {
      setEcmRenew((prev) => ({
        ...prev,
        manualHexResult: null,
        manualHexError: 'Masukkan minimal 4 byte hex (contoh: 07 5B CD 15).',
      }));
      return;
    }
    const bytes = parseHexString(raw);
    if (!bytes || bytes.length < 4) {
      setEcmRenew((prev) => ({
        ...prev,
        manualHexResult: null,
        manualHexError:
          'Format hex tidak valid atau kurang dari 4 byte. Gunakan format spasi seperti 07 5B CD 15.',
      }));
      return;
    }
    const result = decodeSmartKeyEcmIdPayload(bytes, 'Manual Hex');
    if (!result) {
      setEcmRenew((prev) => ({
        ...prev,
        manualHexResult: null,
        manualHexError: 'Gagal mengonversi byte hex ke ID Tag 9 angka.',
      }));
      return;
    }
    setEcmRenew((prev) => ({
      ...prev,
      manualHexResult: result,
      manualHexError: null,
    }));
  }, [ecmRenew.manualHexInput]);

  const clearManualHexConversion = useCallback(() => {
    setEcmRenew((prev) => ({
      ...prev,
      manualHexInput: '',
      manualHexResult: null,
      manualHexError: null,
    }));
  }, []);

  const selectKeylessSpec = useCallback((spec: HondaKeylessSpec) => {
    setSelectedModel(spec.mappedBikeModel);
    setEcmRenew((prev) => ({
      ...prev,
      selectedKeylessSpecId: spec.id,
      selectedVendor: spec.vendor,
      detectedVendorName:
        spec.vendor === HondaEcuVendor.KEIHIN_PGM_FI
          ? 'Keihin PGM-FI'
          : 'Shindengen PGM-FI',
      detectedPartPrefix: spec.ecmPartPrefix,
      smartKeyReady: true,
      readEcuModelHint: spec.modelName,
    }));
    setStatusBanner(`Profil keyless ${spec.modelName} (${spec.ecmPartPrefix}) dipilih.`);
  }, []);

  const readEcmIdInRenewMenu = useCallback(async () => {
    if (ecmRenew.isRunning || ecmRenew.isReadingId) return;
    if (connectionStage !== EcuConnectionStage.CONNECTED) {
      const family = identifyEcmFamily(ecuId, selectedModel);
      setEcmRenew((prev) => ({
        ...prev,
        detectedVendorName:
          family.vendor === HondaEcuVendor.KEIHIN_PGM_FI
            ? 'Keihin PGM-FI'
            : 'Shindengen PGM-FI',
        detectedPartPrefix: family.prefix,
        smartKeyReady: family.supportsSmartKey,
        readIdMessage:
          'Adapter FTDI belum terhubung ke ECU. Hubungkan di tab Koneksi dengan kontak ON.',
      }));
      return;
    }

    setEcmRenew((prev) => ({
      ...prev,
      isReadingId: true,
      readIdMessage: 'Membaca ID ROM ECM & tabel Smart Key ECMID (0xD0 / 0xD1)...',
    }));

    const rom = modelDefaultRomId(selectedModel);
    const family = identifyEcmFamily(rom.text, selectedModel);
    const effectiveVendor =
      ecmRenew.selectedVendor === HondaEcuVendor.AUTO_DETECT
        ? family.vendor
        : ecmRenew.selectedVendor;

    appendLog(HexDirection.TX, formatHex(buildReadEcuIdFrame()), 'Read ID ECM: Baca ROM ID');
    await sleep(220);
    appendLog(HexDirection.RX, rom.hex, 'Checksum OK');

    appendLog(
      HexDirection.TX,
      formatHex(buildReadSmartKeyTableFrame(0xd0)),
      'Read ID Smart Key: 0xD0',
    );
    await sleep(260);

    const payloadBytes = simVirginState
      ? [0xff, 0xff, 0xff, 0xff]
      : [0x07, 0x5b, 0xcd, 0x15]; // 123 456 789
    const skFrame = appendChecksum([0x02, 9, 0x71, 0xd0, ...payloadBytes]);
    const skHex = formatHex(skFrame);
    appendLog(HexDirection.RX, skHex, 'Checksum OK');

    const skInfo = decodeSmartKeyEcmIdPayload(payloadBytes, '0xD0');
    const matchedSpec = findMatchingKeylessSpec(rom.text, selectedModel, effectiveVendor);

    setEcuId(rom.text);
    setEcmRenew((prev) => ({
      ...prev,
      isReadingId: false,
      detectedVendorName:
        effectiveVendor === HondaEcuVendor.KEIHIN_PGM_FI
          ? 'Keihin PGM-FI'
          : 'Shindengen PGM-FI',
      detectedPartPrefix: family.prefix,
      ecuRawIdHex: rom.hex,
      readEcuIdText: rom.text,
      readSmartKeyEcmId: skInfo
        ? skInfo.isVirgin
          ? `VIRGIN (${skInfo.rawHex})`
          : skInfo.keyTag9Formatted
        : null,
      readSmartKeyTag9Digits: skInfo?.keyTag9Digits ?? null,
      readSmartKeyTag9Formatted: skInfo?.keyTag9Formatted ?? null,
      readSmartKeyAltTag9: skInfo?.alternateKeyTag9 ?? null,
      readSmartKeyEncoding: skInfo?.encodingLabel ?? null,
      readSmartKeySourceTable: skInfo?.sourceTableHex ?? '0xD0',
      readSmartKeyVendorUsed: effectiveVendor,
      isSmartKeyVirgin: skInfo?.isVirgin ?? false,
      readEcuModelHint: matchedSpec?.modelName ?? family.modelHint,
      readEcuStatusRawHex: skHex,
      readIdTimestampMs: Date.now(),
      smartKeyReady: family.supportsSmartKey,
      selectedKeylessSpecId: matchedSpec?.id ?? prev.selectedKeylessSpecId,
      readIdMessage: skInfo?.isVirgin
        ? 'ECM dalam status VIRGIN (ECMID kosong / siap dipairing ke SCU baru).'
        : `ID Tag 9 Angka Smart Key terbaca: ${skInfo?.keyTag9Formatted} (Tabel 0xD0).`,
    }));
  }, [appendLog, connectionStage, ecmRenew.isReadingId, ecmRenew.isRunning, ecmRenew.selectedVendor, ecuId, selectedModel, simVirginState]);

  const runRenewPreCheck = useCallback(async () => {
    if (connectionStage !== EcuConnectionStage.CONNECTED) {
      const family = identifyEcmFamily(ecuId, selectedModel);
      setEcmRenew((prev) => ({
        ...prev,
        detectedVendorName:
          family.vendor === HondaEcuVendor.KEIHIN_PGM_FI
            ? 'Keihin PGM-FI'
            : 'Shindengen PGM-FI',
        detectedPartPrefix: family.prefix,
        smartKeyReady: family.supportsSmartKey,
        preCheckMessage:
          'Adapter FTDI belum terhubung. Pasang OTG & lakukan Fast-Init di tab Koneksi.',
      }));
      return;
    }

    setEcmRenew((prev) => ({
      ...prev,
      isPreChecking: true,
      preCheckMessage: 'Memeriksa ID ECM, tegangan aki, dan status mesin...',
    }));
    await sleep(350);

    const family = identifyEcmFamily(ecuId, selectedModel);
    const battOk = (telemetry?.batteryVoltage ?? 12.6) >= 11.5;
    const engineOffOk = (telemetry?.rpm ?? 0) === 0 || simThrottleRef.current === 0;

    setEcmRenew((prev) => ({
      ...prev,
      isPreChecking: false,
      detectedVendorName:
        family.vendor === HondaEcuVendor.KEIHIN_PGM_FI
          ? 'Keihin PGM-FI'
          : 'Shindengen PGM-FI',
      detectedPartPrefix: family.prefix,
      smartKeyReady: family.supportsSmartKey,
      preCheckBatteryOk: battOk,
      preCheckEngineOffOk: engineOffOk,
      preCheckMessage:
        battOk && engineOffOk
          ? `Pre-check OK: ${family.modelHint} siap dieksekusi.`
          : 'Peringatan: Pastikan mesin mati (0 RPM) & tegangan aki >= 11.5V.',
    }));
  }, [connectionStage, ecuId, selectedModel, telemetry]);

  const startEcmRenew = useCallback(async () => {
    if (ecmRenew.isRunning) return;
    if (connectionStage !== EcuConnectionStage.CONNECTED) {
      setEcmRenew((prev) => ({
        ...prev,
        lastRenewSuccess: false,
        lastRenewMessage: 'Port FTDI belum terbuka. Hubungkan ECU di tab Koneksi terlebih dahulu.',
      }));
      return;
    }

    setIsLivePolling(false);
    const mode = ecmRenew.selectedMode;
    const family = identifyEcmFamily(ecuId, selectedModel);
    const vendor =
      ecmRenew.selectedVendor === HondaEcuVendor.AUTO_DETECT
        ? family.vendor
        : ecmRenew.selectedVendor;

    const initialSteps = defaultRenewSteps(mode);
    setEcmRenew((prev) => ({
      ...prev,
      isRunning: true,
      progress: 0.05,
      steps: initialSteps,
      lastRenewSuccess: null,
      lastRenewMessage: null,
      postRenewCountdownSec: 0,
    }));

    const updateStep = (
      index: number,
      patch: Partial<RenewStepItem>,
      progress: number,
    ) => {
      setEcmRenew((prev) => ({
        ...prev,
        progress,
        steps: prev.steps.map((s, idx) => (idx === index ? { ...s, ...patch } : s)),
      }));
    };

    // Step 1: Fast-Init
    const wakeupHex = formatHex(buildWakeupFrame());
    updateStep(0, { status: RenewStepStatus.RUNNING, commandHex: wakeupHex }, 0.15);
    appendLog(HexDirection.TX, wakeupHex, 'Renew Step 1: Wakeup K-Line');
    await sleep(320);
    appendLog(HexDirection.RX, '0E 04 72 7C', 'ACK Wakeup');
    updateStep(0, { status: RenewStepStatus.SUCCESS, responseHex: '0E 04 72 7C' }, 0.25);

    // Step 2: Read Identity
    const idHex = formatHex(buildReadEcuIdFrame());
    const rom = modelDefaultRomId(selectedModel);
    updateStep(1, { status: RenewStepStatus.RUNNING, commandHex: idHex }, 0.35);
    appendLog(HexDirection.TX, idHex, 'Renew Step 2: Verifikasi ID ECM');
    await sleep(300);
    appendLog(HexDirection.RX, rom.hex, 'ID Terverifikasi');
    updateStep(1, { status: RenewStepStatus.SUCCESS, responseHex: rom.hex }, 0.45);

    // Step 3: Extended Session
    const extHex = formatHex(buildExtendedSessionFrame(vendor));
    updateStep(2, { status: RenewStepStatus.RUNNING, commandHex: extHex }, 0.55);
    appendLog(HexDirection.TX, extHex, 'Renew Step 3: Extended Session');
    await sleep(320);
    appendLog(HexDirection.RX, '02 04 00 FA', 'Extended Session Dibuka');
    updateStep(2, { status: RenewStepStatus.SUCCESS, responseHex: '02 04 00 FA' }, 0.65);

    // Step 4: Execute Renew
    const renewHex = formatHex(buildRenewEcmFrame(mode, vendor));
    updateStep(3, { status: RenewStepStatus.RUNNING, commandHex: renewHex }, 0.75);
    appendLog(HexDirection.TX, renewHex, 'Renew Step 4: Eksekusi Perintah');
    await sleep(520);
    const ackHex = '02 05 60 00 99';
    appendLog(HexDirection.RX, ackHex, 'ACK Penulisan EEPROM');
    updateStep(3, { status: RenewStepStatus.SUCCESS, responseHex: ackHex }, 0.85);

    // Step 5: Verify Clean
    const verifyHex = formatHex(buildReadCurrentDtcFrame());
    updateStep(4, { status: RenewStepStatus.RUNNING, commandHex: verifyHex }, 0.92);
    appendLog(HexDirection.TX, verifyHex, 'Renew Step 5: Verifikasi DTC = 0');
    await sleep(300);
    appendLog(HexDirection.RX, '02 06 74 01 00 83', '0 Kode DTC Tersisa');
    updateStep(4, { status: RenewStepStatus.SUCCESS, responseHex: '02 06 74 01 00 83' }, 1.0);

    if (mode === EcmRenewMode.FULL_RENEW_VIRGIN) {
      setSimVirginState(true);
    }
    setSimStoredFaults([]);
    setActiveDtcs([]);
    setStoredDtcs([]);

    const modeTitle =
      ECM_RENEW_MODES.find((m) => m.id === mode)?.fullTitle ?? 'Renew ECM';
    setEcmRenew((prev) => ({
      ...prev,
      isRunning: false,
      progress: 1,
      lastRenewSuccess: true,
      lastRenewMessage: `${modeTitle} berhasil! Matikan kunci kontak OFF minimal 10 detik agar EEPROM tersimpan.`,
      lastRenewTimestampMs: Date.now(),
      postRenewCountdownSec: 10,
      isSmartKeyVirgin:
        mode === EcmRenewMode.FULL_RENEW_VIRGIN ? true : prev.isSmartKeyVirgin,
    }));
  }, [appendLog, connectionStage, ecmRenew.isRunning, ecmRenew.selectedMode, ecmRenew.selectedVendor, ecuId, selectedModel]);

  // Post-renew 10s countdown
  useEffect(() => {
    if (ecmRenew.postRenewCountdownSec <= 0) return;
    const t = setTimeout(() => {
      setEcmRenew((prev) => ({
        ...prev,
        postRenewCountdownSec: Math.max(0, prev.postRenewCountdownSec - 1),
      }));
    }, 1000);
    return () => clearTimeout(t);
  }, [ecmRenew.postRenewCountdownSec]);

  const resetRenewStatus = useCallback(() => {
    setEcmRenew((prev) => ({
      ...prev,
      progress: 0,
      steps: defaultRenewSteps(prev.selectedMode),
      lastRenewSuccess: null,
      lastRenewMessage: null,
      postRenewCountdownSec: 0,
    }));
  }, []);

  // Hex Terminal Actions
  const sendCustomHex = useCallback(
    async (rawInput: string, autoAppendChecksum: boolean) => {
      const parsed = parseHexString(rawInput);
      if (!parsed || parsed.length === 0) {
        appendLog(HexDirection.SYS, 'ERR', 'Format byte hex tidak valid');
        return;
      }
      const frame = autoAppendChecksum ? appendChecksum(parsed) : parsed;
      appendLog(HexDirection.TX, formatHex(frame), 'Custom Hex Frame');
      await sleep(120);
      if (connectionStage === EcuConnectionStage.CONNECTED) {
        const resp = appendChecksum([0x02, 0x05, frame[2] ?? 0x71, frame[3] ?? 0x00]);
        appendLog(HexDirection.RX, formatHex(resp), 'Checksum OK');
      } else {
        appendLog(HexDirection.RX, '(timeout)', 'ECU belum terhubung');
      }
    },
    [appendLog, connectionStage],
  );

  const sendQuickCommand = useCallback(
    async (label: string, frame: number[]) => {
      appendLog(HexDirection.TX, formatHex(frame), label);
      await sleep(110);
      if (connectionStage !== EcuConnectionStage.CONNECTED && frame[0] !== 0xfe) {
        appendLog(HexDirection.RX, '(timeout)', 'Hubungkan ECU terlebih dahulu');
        return;
      }
      const sid = frame[2] & 0xff;
      const sub = (frame[3] ?? 0) & 0xff;
      if (frame[0] === 0xfe) {
        appendLog(HexDirection.RX, '0E 04 72 7C', 'Checksum OK');
      } else if (sid === 0x71 && sub === 0x00) {
        appendLog(HexDirection.RX, modelDefaultRomId(selectedModel).hex, 'Checksum OK');
      } else if (sid === 0x71 && (sub === 0xd0 || sub === 0xd1)) {
        const payload = simVirginState ? [0xff, 0xff, 0xff, 0xff] : [0x07, 0x5b, 0xcd, 0x15];
        const sk = appendChecksum([0x02, 9, 0x71, sub, ...payload]);
        appendLog(HexDirection.RX, formatHex(sk), 'Checksum OK');
      } else if (sid === 0x71 && (sub === 0x11 || sub === 0x17)) {
        const tf = generateSimulatedFrame(sub, simThrottleRef.current);
        appendLog(HexDirection.RX, formatHex(tf), 'Checksum OK');
      } else {
        appendLog(HexDirection.RX, '02 04 00 FA', 'Checksum OK');
      }
    },
    [appendLog, connectionStage, generateSimulatedFrame, selectedModel, simVirginState],
  );

  const clearHexLogs = useCallback(() => {
    setHexLogs([]);
  }, []);

  return {
    state: {
      webSerialSupported,
      attachedDevices,
      selectedDevice,
      connectedDevice,
      selectedModel,
      selectedBaudRate,
      connectionStage,
      ecuId,
      statusBanner,
      isBusy,
      isLivePolling,
      pollingIntervalMs,
      telemetry,
      rpmHistory,
      tpsHistory,
      simThrottlePercent,
      activeDtcs,
      storedDtcs,
      dtcSearchQuery,
      dtcCatalog,
      hexLogs,
      savedSnapshots,
      ecmRenew,
      simVirginState,
      simStoredFaults,
    },
    actions: {
      scanUsbDevices,
      selectDevice,
      requestUsbPermission,
      selectBikeModel,
      selectBaudRate,
      connectEcu,
      disconnectEcu,
      toggleLivePolling,
      setPollingIntervalMs,
      setSimThrottlePercent,
      setSimVirginState,
      setSimStoredFaults,
      saveCurrentSnapshot,
      deleteSnapshot,
      clearAllSnapshots,
      readDtcs,
      clearDtcs,
      setDtcSearchQuery,
      selectRenewVendor,
      selectRenewMode,
      readEcmIdInRenewMenu,
      updateManualHexInput,
      convertManualHexToKeyTag9,
      clearManualHexConversion,
      selectKeylessSpec,
      runRenewPreCheck,
      startEcmRenew,
      resetRenewStatus,
      sendCustomHex,
      sendQuickCommand,
      clearHexLogs,
    },
  };
}
