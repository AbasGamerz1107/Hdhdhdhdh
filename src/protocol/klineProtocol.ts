import { EcmRenewMode, HondaEcuVendor } from './ecmRenewModels';
import { lookupDtc } from './dtcCatalog';
import { DtcEntry, DtcSeverity, HondaLiveTelemetry } from './models';

export interface SmartKeyEcmIdInfo {
  keyTag9Digits: string;
  keyTag9Formatted: string;
  rawHex: string;
  encodingLabel: string;
  alternateKeyTag9?: string;
  sourceTableHex: string;
  isVirgin: boolean;
}

export function calculateChecksum(bytesWithoutChecksum: number[]): number {
  let sum = 0;
  for (const b of bytesWithoutChecksum) {
    sum = (sum + (b & 0xff)) & 0xff;
  }
  return (0x100 - sum) & 0xff;
}

export function appendChecksum(payloadWithoutChecksum: number[]): number[] {
  return [...payloadWithoutChecksum, calculateChecksum(payloadWithoutChecksum)];
}

export function verifyChecksum(frame: number[]): boolean {
  if (frame.length < 3) return false;
  const expected = calculateChecksum(frame.slice(0, frame.length - 1));
  return (frame[frame.length - 1] & 0xff) === expected;
}

export function buildWakeupFrame(): number[] {
  return appendChecksum([0xfe, 0x04, 0x72]);
}

export function buildInitSessionFrame(): number[] {
  return appendChecksum([0x72, 0x05, 0x00, 0xf0]);
}

export function buildReadEcuIdFrame(): number[] {
  return appendChecksum([0x72, 0x05, 0x71, 0x00]);
}

export function buildReadTableFrame(tableId = 0x11): number[] {
  return appendChecksum([0x72, 0x05, 0x71, tableId & 0xff]);
}

export function buildReadCurrentDtcFrame(): number[] {
  return appendChecksum([0x72, 0x05, 0x74, 0x01]);
}

export function buildReadStoredDtcFrame(): number[] {
  return appendChecksum([0x72, 0x05, 0x73, 0x01]);
}

export function buildClearDtcFrame(): number[] {
  return appendChecksum([0x72, 0x05, 0x60, 0x00]);
}

export function buildExtendedSessionFrame(vendor: HondaEcuVendor): number[] {
  if (vendor === HondaEcuVendor.SHINDENGEN_PGM_FI) {
    return appendChecksum([0x72, 0x05, 0x00, 0xf2]);
  }
  return appendChecksum([0x72, 0x05, 0x00, 0xf1]);
}

export function buildReadSmartKeyTableFrame(tableId: number): number[] {
  return appendChecksum([0x72, 0x05, 0x71, tableId & 0xff]);
}

export function buildRenewEcmFrame(mode: EcmRenewMode, vendor: HondaEcuVendor): number[] {
  switch (mode) {
    case EcmRenewMode.FACTORY_RESET_ADAPTATION:
      return appendChecksum([0x72, 0x05, 0x60, 0x00]);
    case EcmRenewMode.TPS_IDLE_CALIBRATION:
      return appendChecksum([0x72, 0x05, 0x60, 0x01]);
    case EcmRenewMode.FULL_RENEW_VIRGIN:
      return vendor === HondaEcuVendor.SHINDENGEN_PGM_FI
        ? appendChecksum([0x72, 0x06, 0x60, 0x02, 0x00])
        : appendChecksum([0x72, 0x06, 0x72, 0x01, 0x00]);
  }
}

export function formatHex(bytes: number[]): string {
  return bytes.map((b) => (b & 0xff).toString(16).toUpperCase().padStart(2, '0')).join(' ');
}

export function parseHexString(input: string): number[] | null {
  const cleaned = input.trim().replace(/0x/gi, '').replace(/[,-]/g, ' ');
  if (!cleaned) return null;
  let tokens: string[];
  if (cleaned.includes(' ')) {
    tokens = cleaned.split(/\s+/).filter(Boolean);
  } else {
    if (cleaned.length % 2 !== 0) return null;
    tokens = cleaned.match(/.{1,2}/g) ?? [];
  }
  const parsed: number[] = [];
  for (const t of tokens) {
    if (!/^[0-9a-fA-F]{1,2}$/.test(t)) return null;
    parsed.push(parseInt(t, 16) & 0xff);
  }
  return parsed;
}

export function formatSmartKeyTag9(digits9: string): string {
  const clean = digits9.replace(/\D/g, '').padStart(9, '0').slice(-9);
  return `${clean.slice(0, 3)} ${clean.slice(3, 6)} ${clean.slice(6, 9)}`;
}

function bytesToUInt32BigEndian(bytes: number[]): number {
  let result = 0;
  for (const b of bytes) {
    result = (result * 256 + (b & 0xff)) >>> 0;
  }
  return result;
}

function bytesToUInt32LittleEndian(bytes: number[]): number {
  let result = 0;
  for (let i = bytes.length - 1; i >= 0; i--) {
    result = (result * 256 + (bytes[i] & 0xff)) >>> 0;
  }
  return result;
}

export function decodeSmartKeyEcmIdPayload(
  payload: number[],
  sourceTableHex = 'Manual Hex',
): SmartKeyEcmIdInfo | null {
  if (!payload || payload.length < 4) return null;
  const rawHex = formatHex(payload);
  const allZeroOrFf = payload.every((b) => (b & 0xff) === 0x00 || (b & 0xff) === 0xff);
  if (allZeroOrFf) {
    return {
      keyTag9Digits: '000000000',
      keyTag9Formatted: 'VIRGIN / KOSONG',
      rawHex,
      encodingLabel: 'EEPROM Virgin (Belum Terpairing)',
      sourceTableHex,
      isVirgin: true,
    };
  }

  // ASCII 9-digit check
  const asciiDigits = payload
    .filter((b) => (b & 0xff) >= 0x30 && (b & 0xff) <= 0x39)
    .map((b) => String.fromCharCode(b & 0xff))
    .join('');
  if (asciiDigits.length === 9) {
    return {
      keyTag9Digits: asciiDigits,
      keyTag9Formatted: formatSmartKeyTag9(asciiDigits),
      rawHex,
      encodingLabel: 'ASCII 9-Digit',
      sourceTableHex,
      isVirgin: false,
    };
  }

  // 5-byte Packed BCD check
  if (payload.length === 5) {
    const nibbles: number[] = [];
    for (const b of payload) {
      const v = b & 0xff;
      nibbles.push((v >>> 4) & 0x0f, v & 0x0f);
    }
    const first9Dec = nibbles.slice(0, 9).every((n) => n <= 9);
    const lastPad = nibbles[9] <= 9 || nibbles[9] === 0x0f;
    const firstPad = nibbles[0] === 0x00 || nibbles[0] === 0x0f;
    const last9Dec = nibbles.slice(1).every((n) => n <= 9);
    let bcdTag: string | null = null;
    if (first9Dec && (nibbles[9] === 0x0f || lastPad)) {
      bcdTag = nibbles.slice(0, 9).join('');
    } else if (firstPad && last9Dec) {
      bcdTag = nibbles.slice(1).join('');
    }
    if (bcdTag) {
      const altVal = bytesToUInt32BigEndian(payload.slice(0, 4)) % 1_000_000_000;
      const altStr = String(altVal).padStart(9, '0');
      return {
        keyTag9Digits: bcdTag,
        keyTag9Formatted: formatSmartKeyTag9(bcdTag),
        rawHex,
        encodingLabel: 'Packed BCD 5-Byte',
        alternateKeyTag9: altStr !== bcdTag ? formatSmartKeyTag9(altStr) : undefined,
        sourceTableHex,
        isVirgin: false,
      };
    }
  }

  // Standard 4-byte UInt32 Big-Endian
  const window4 = payload.slice(0, 4);
  const beVal = bytesToUInt32BigEndian(window4) % 1_000_000_000;
  const primaryTag = String(beVal).padStart(9, '0');
  const leVal = bytesToUInt32LittleEndian(window4) % 1_000_000_000;
  const leTag = String(leVal).padStart(9, '0');

  return {
    keyTag9Digits: primaryTag,
    keyTag9Formatted: formatSmartKeyTag9(primaryTag),
    rawHex,
    encodingLabel: 'ECMID 4-Byte UInt32 (Big-Endian)',
    alternateKeyTag9: leTag !== primaryTag ? formatSmartKeyTag9(leTag) : undefined,
    sourceTableHex,
    isVirgin: false,
  };
}

export function parseLiveTableResponse(frame: number[]): HondaLiveTelemetry | null {
  if (frame.length < 14 || !verifyChecksum(frame)) return null;
  if ((frame[2] & 0xff) !== 0x71) return null;
  const tableId = frame[3] & 0xff;
  const data = frame.slice(4, frame.length - 1);
  if (data.length < 12) return null;

  const u8 = (idx: number): number | null => (idx < data.length ? data[idx] & 0xff : null);
  const u16 = (idx: number): number | null => {
    const hi = u8(idx);
    const lo = u8(idx + 1);
    return hi !== null && lo !== null ? (hi << 8) | lo : null;
  };

  const rpm = u16(0);
  const tpsVoltRaw = u8(2);
  const tpsDegRaw = u8(3);
  const ectVoltRaw = u8(4);
  const ectTempRaw = u8(5);
  const iatVoltRaw = u8(6);
  const iatTempRaw = u8(7);
  const mapVoltRaw = u8(8);
  const mapKpaRaw = u8(9);
  const battRaw = u8(12) ?? u8(10);
  const injRaw = u16(13) ?? u16(11);
  const ignRaw = u8(15);
  const iacvRaw = u8(16);
  const o2Raw = u8(18);
  const speedRaw = tableId === 0x17 ? u8(19) : u8(17);
  const switchFlags = u8(20) ?? u8(11);

  return {
    timestampMs: Date.now(),
    rpm,
    tpsVoltage: tpsVoltRaw !== null ? (tpsVoltRaw * 5.0) / 256.0 : null,
    tpsPercent: tpsDegRaw !== null ? Math.min(100, Math.max(0, tpsDegRaw / 2.0)) : null,
    ectCelsius: ectTempRaw !== null ? ectTempRaw - 40 : null,
    ectVoltage: ectVoltRaw !== null ? (ectVoltRaw * 5.0) / 256.0 : null,
    iatCelsius: iatTempRaw !== null ? iatTempRaw - 40 : null,
    iatVoltage: iatVoltRaw !== null ? (iatVoltRaw * 5.0) / 256.0 : null,
    mapKpa: mapKpaRaw,
    mapVoltage: mapVoltRaw !== null ? (mapVoltRaw * 5.0) / 256.0 : null,
    batteryVoltage: battRaw !== null ? battRaw / 10.0 : null,
    injectorMs: injRaw !== null ? injRaw / 100.0 : null,
    ignitionDeg: ignRaw !== null ? ignRaw / 2.0 - 64.0 : null,
    o2Voltage: o2Raw !== null ? (o2Raw * 5.0) / 256.0 : null,
    iacvSteps: iacvRaw,
    speedKmh: speedRaw,
    sideStandDown: switchFlags !== null ? (switchFlags & 0x01) !== 0 : null,
    bankAngleOk: switchFlags !== null ? (switchFlags & 0x04) === 0 : null,
    rawHex: formatHex(frame),
  };
}

export function parseDtcResponse(frame: number[], isCurrent: boolean): DtcEntry[] {
  if (frame.length < 5 || !verifyChecksum(frame)) return [];
  const payload = frame.slice(4, frame.length - 1);
  const entries: DtcEntry[] = [];
  for (let i = 0; i + 1 < payload.length; i += 2) {
    const high = payload[i] & 0xff;
    const low = payload[i + 1] & 0xff;
    if (high !== 0 || low !== 0) {
      const code = `${high}-${low}`;
      const known = lookupDtc(code);
      entries.push(
        known
          ? { ...known, isCurrent, isStored: !isCurrent }
          : {
              code,
              milLong: Math.floor(high / 10),
              milShort: high % 10,
              title: `Kode DTC ${code}`,
              component: `Sensor / Aktuator PGM-FI (${code})`,
              symptoms: `ECM mendeteksi penyimpangan sinyal pada kode ${code}.`,
              inspectionSteps:
                'Periksa soket sensor, kontinuitas kabel ke ECM, dan tegangan referensi 5V.',
              severity: DtcSeverity.WARNING,
              isCurrent,
              isStored: !isCurrent,
            },
      );
    }
  }
  return entries;
}
