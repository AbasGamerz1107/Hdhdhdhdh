import { HondaEcuVendor } from './ecmRenewModels';
import { HondaBikeModelId } from './models';

export interface HondaKeylessSpec {
  id: string;
  modelName: string;
  yearRange: string;
  ecmPartPrefix: string;
  ecmPartExample: string;
  vendor: HondaEcuVendor;
  vendorArchitectureNote: string;
  scuCode: string;
  remoteType: string;
  klineProtocol: string;
  dlcConnector: string;
  keyTagFormat: string;
  memoryChipNote: string;
  lostKeyRegistrationSteps: string;
  mappedBikeModel: HondaBikeModelId;
  romIdPrefixes?: string[];
}

export const HONDA_KEYLESS_SPECS: HondaKeylessSpec[] = [
  {
    id: 'keihin_vario150_k59',
    modelName: 'Honda Vario 150 eSP Keyless',
    yearRange: '2018–2022',
    ecmPartPrefix: 'K59J / K59A',
    ecmPartExample: '38770-K59-A71',
    vendor: HondaEcuVendor.KEIHIN_PGM_FI,
    vendorArchitectureNote: 'Keihin PGM-FI ACG K-Line (sebagian batch akhir menggunakan Shindengen)',
    scuCode: 'SCU K59J (12-Pin)',
    remoteType: 'FOB 2 Tombol (Answer Back + Anti-Theft, 433.92 MHz)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF1 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 4-Pin Merah (Pin 2 K-Line Oranye/Putih)',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32 / Hex2ID)',
    memoryChipNote: 'MCU Keihin + Internal EEPROM (Read ID & Renew via K-Line)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka dari memori ECM via tombol Read ID.\n2. Masuk mode darurat / registrasi SCU menggunakan kabel EM (konektor hijau) ke +12V aki.\n3. Masukkan 9 angka ID Tag satu per satu via tombol starter sesuai kedipan indikator Smart Key.\n4. Setelah indikator menyala konstan, aktifkan remote FOB baru (LED hijau) lalu putar knob ke ON untuk sinkronisasi.',
    mappedBikeModel: HondaBikeModelId.VARIO_125_150_160,
  },
  {
    id: 'keihin_vario125_k2v',
    modelName: 'Honda Vario 125 CBS-ISS Smart Key',
    yearRange: '2022–Sekarang',
    ecmPartPrefix: 'K2V / K60R',
    ecmPartExample: '30400-K2V-N11',
    vendor: HondaEcuVendor.KEIHIN_PGM_FI,
    vendorArchitectureNote: 'Keihin PGM-FI New Gen ACG (varian ISS Keyless)',
    scuCode: 'SCU K2V Gen-2',
    remoteType: 'FOB 2 Tombol (433.92 MHz)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF1 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 6-Pin Euro-5 (Gunakan adaptor ke 4-Pin K-Line)',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'MCU Internal Data Flash (Read ID & Renew via K-Line tanpa bongkar)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka yang tersimpan di ECM lewat menu Read ID ECM.\n2. Siapkan adaptor SCU EM Mode (+12V) dan remote baru dalam kondisi OFF (LED merah).\n3. Input 9 angka ID Tag via tombol starter hingga SCU membuka sesi registrasi.\n4. Tekan tombol remote baru hingga LED berubah hijau, putar knob ke ON untuk mengunci pairing.',
    mappedBikeModel: HondaBikeModelId.VARIO_125_150_160,
  },
  {
    id: 'keihin_scoopy_k2f',
    modelName: 'Honda Scoopy Prestige / Stylish Smart Key',
    yearRange: '2020–Sekarang',
    ecmPartPrefix: 'K2F',
    ecmPartExample: '30400-K2F-N11 / N61',
    vendor: HondaEcuVendor.KEIHIN_PGM_FI,
    vendorArchitectureNote: 'Keihin PGM-FI eSAF 110cc Keyless',
    scuCode: 'SCU K2F (35141-K2F-N11)',
    remoteType: 'FOB 2 Tombol (433.92 MHz)',
    klineProtocol: '10400 bps • Table 0x11/0x17 • Ext 0xF1 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 4-Pin / Euro-5 6-Pin (model 2023+)',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32 / BCD)',
    memoryChipNote: 'MCU Keihin eSAF (Read ID Tag 9 angka langsung via jalur K-Line)',
    lostKeyRegistrationSteps:
      '1. Klik Read ID ECM untuk mengambil ID Tag 9 angka yang masih tersimpan di ECM.\n2. Sambungkan soket EM Mode SCU Scoopy ke kutub positif aki.\n3. Input tiap digit dari 9 angka ID Tag melalui tombol starter.\n4. Ubah LED remote baru dari merah ke hijau, lalu putar knob kontak ke ON untuk menyimpan ID FOB baru.',
    mappedBikeModel: HondaBikeModelId.BEAT_SCOOPY_GENIO,
  },
  {
    id: 'keihin_beat_smartkey_k1a',
    modelName: 'Honda BeAT Deluxe Smart Key',
    yearRange: '2024–Sekarang',
    ecmPartPrefix: 'K1A-N81',
    ecmPartExample: '30400-K1A-NB1',
    vendor: HondaEcuVendor.KEIHIN_PGM_FI,
    vendorArchitectureNote: 'Keihin PGM-FI eSAF 110cc Smart Key 2024',
    scuCode: 'SCU K1A Smart Key',
    remoteType: 'FOB 2 Tombol (Smart Key + Alarm)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF1 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 6-Pin Euro-5 (Pin K-Line ke FTDI Pin 2)',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'MCU Flash Keihin K1A (Read ID Tag 9 angka via K-Line DLC)',
    lostKeyRegistrationSteps:
      '1. Pastikan kontak OFF/ON jumper DLC aktif, lalu baca ID Tag 9 angka dari ECM.\n2. Hubungkan soket darurat EM SCU ke +12V aki untuk memulai mode input ID 9 angka.\n3. Masukkan 9 digit ID Tag via penekanan knob / tombol starter.\n4. Aktifkan FOB pengganti (LED hijau) saat lampu Smart Key berkedip cepat hingga pairing selesai.',
    mappedBikeModel: HondaBikeModelId.BEAT_SCOOPY_GENIO,
  },
  {
    id: 'keihin_pcx150_k97',
    modelName: 'Honda PCX 150 Lokal / Hybrid',
    yearRange: '2018–2021',
    ecmPartPrefix: 'K97',
    ecmPartExample: '38770-K97-N01',
    vendor: HondaEcuVendor.KEIHIN_PGM_FI,
    vendorArchitectureNote: 'Keihin PGM-FI (terdapat varian batch Shindengen pada beberapa tipe)',
    scuCode: 'SCU K97 (35141-K97-N01)',
    remoteType: 'FOB 3 Tombol (Answer Back, Alarm, Ignition)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF1 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 4-Pin Merah',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'MCU Keihin K97 + Internal EEPROM (Read/Renew via K-Line)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka dari ECM via K-Line (pilih Keihin atau Auto-Detect).\n2. Pasang konektor EM Mode pada soket biru/hijau SCU ke +12V aki.\n3. Masukkan 9 digit ID Tag menggunakan tombol starter/knob.\n4. Aktifkan remote FOB 3-tombol baru dan putar knob ke posisi ON untuk registrasi.',
    mappedBikeModel: HondaBikeModelId.PCX_ADV_STYLO,
  },
  {
    id: 'keihin_supercub_monkey_k0g',
    modelName: 'Honda Super Cub C125 / Monkey / CT125 Keyless',
    yearRange: '2019–Sekarang',
    ecmPartPrefix: 'K0G / K0F / K2E',
    ecmPartExample: '38770-K0G-T21',
    vendor: HondaEcuVendor.KEIHIN_PGM_FI,
    vendorArchitectureNote: 'Keihin PGM-FI 125cc Smart Key',
    scuCode: 'SCU K0G (2-Button Smart Key)',
    remoteType: 'FOB 2 Tombol (Answer Back + Smart Key)',
    klineProtocol: '10400 bps • Table 0x11/0x17 • Ext 0xF1 • ID Table 0xD0',
    dlcConnector: 'DLC 4-Pin / 6-Pin Euro-5',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'MCU Keihin C125 (Read ECMID via K-Line)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka pada menu Read ID ECM.\n2. Masuk mode registrasi darurat SCU menggunakan EM connector ke +12V.\n3. Input 9 angka ID Tag via tombol starter, lalu daftarkan FOB baru.',
    mappedBikeModel: HondaBikeModelId.BEAT_SCOOPY_GENIO,
  },
  {
    id: 'shindengen_pcx160_k1z',
    modelName: 'Honda PCX 160 CBS / ABS / e:HEV',
    yearRange: '2021–Sekarang',
    ecmPartPrefix: 'K1Z',
    ecmPartExample: '30400-K1Z-N21 / N31',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    vendorArchitectureNote: 'Shindengen PGM-FI eSP+ 4-Valve K-Line (sebagian batch Keihin)',
    scuCode: 'SCU Gen-2 K1Z (35141-K1Z-N21)',
    remoteType: 'FOB 2 / 3 Tombol (433.92 MHz)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF2 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 6-Pin Euro-5 / DLC 4-Pin (versi awal 2021)',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32 / Renesas Flash)',
    memoryChipNote: 'Renesas MCU Shindengen (Read ID 9 angka & Renew Virgin via K-Line)',
    lostKeyRegistrationSteps:
      '1. Tekan Read ID ECM (pilih Shindengen/Auto) untuk membaca ID Tag 9 angka.\n2. Hubungkan soket EM Mode SCU K1Z ke +12V aki (remote lama tidak diperlukan).\n3. Masukkan ke-9 digit ID Tag via penekanan tombol starter sesuai jumlah kedipan.\n4. Ubah remote baru ke LED hijau dan putar knob Smart Key ke ON hingga tersimpan.',
    mappedBikeModel: HondaBikeModelId.PCX_ADV_STYLO,
  },
  {
    id: 'shindengen_vario160_k2s',
    modelName: 'Honda Vario 160 CBS / ABS',
    yearRange: '2022–Sekarang',
    ecmPartPrefix: 'K2S',
    ecmPartExample: '30400-K2SA-N02 / K2S-N01',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    vendorArchitectureNote: 'Shindengen PGM-FI eSP+ 160cc (terdapat juga varian Keihin)',
    scuCode: 'SCU Gen-2 K2S (35141-K2S-N01)',
    remoteType: 'FOB 2 Tombol (Answer Back + Anti-Theft)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF2 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 6-Pin Euro-5 (di area dek/baterai)',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'Renesas MCU Shindengen K2S (Read ID 9 angka langsung via DLC)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka yang tersimpan di ECM Vario 160 lewat Read ID.\n2. Catat 9 angka tersebut atau klik Salin, lalu pasang adaptor EM Mode pada SCU.\n3. Input 9 angka ID Tag dengan tombol starter/knob untuk membuka mode add-key.\n4. Aktifkan remote baru (LED hijau) lalu putar knob ke ON untuk sinkronisasi permanen.',
    mappedBikeModel: HondaBikeModelId.VARIO_125_150_160,
    romIdPrefixes: ['01046B0F01', '01046B0F'],
  },
  {
    id: 'shindengen_adv150_k0w',
    modelName: 'Honda ADV 150 CBS / ABS',
    yearRange: '2019–2022',
    ecmPartPrefix: 'K0W',
    ecmPartExample: '38770-K0W-N01 / N11',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    vendorArchitectureNote: 'Shindengen PGM-FI 150cc ACG Keyless',
    scuCode: 'SCU K0W (35141-K0W-N01)',
    remoteType: 'FOB 2 / 3 Tombol (433.92 MHz)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF2 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 4-Pin Merah',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'MCU Shindengen K0W (Read ECMID 9 angka & Renew via K-Line)',
    lostKeyRegistrationSteps:
      '1. Lakukan Read ID ECM untuk mendapatkan ID Tag 9 angka dari memori ECM.\n2. Sambungkan soket EM Mode SCU ADV 150 ke +12V aki.\n3. Masukkan 9 digit ID Tag via tombol starter, lalu aktifkan remote baru ke LED hijau.',
    mappedBikeModel: HondaBikeModelId.PCX_ADV_STYLO,
  },
  {
    id: 'shindengen_adv160_k0wl',
    modelName: 'Honda ADV 160 CBS / ABS',
    yearRange: '2022–Sekarang',
    ecmPartPrefix: 'K0WL / K0W-NA',
    ecmPartExample: '30400-K0W-NA1 / NB1',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    vendorArchitectureNote: 'Shindengen PGM-FI eSP+ 160cc HSTC',
    scuCode: 'SCU Gen-2 K0WL',
    remoteType: 'FOB 2 Tombol (Smart Key + Alarm)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF2 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 6-Pin Euro-5',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'Renesas MCU Shindengen eSP+ (Read ID Tag 9 angka via K-Line)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka ECM via K-Line (gunakan adaptor Euro-5 ke 4-Pin).\n2. Jalankan prosedur EM Mode pada SCU dan input ke-9 angka tersebut.\n3. Daftarkan FOB baru dalam kondisi LED hijau lalu putar knob ke posisi ON.',
    mappedBikeModel: HondaBikeModelId.PCX_ADV_STYLO,
  },
  {
    id: 'shindengen_stylo160_k3v',
    modelName: 'Honda Stylo 160 CBS / ABS',
    yearRange: '2024–Sekarang',
    ecmPartPrefix: 'K3V',
    ecmPartExample: '30400-K3V-N01 / N11',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    vendorArchitectureNote: 'Shindengen PGM-FI eSP+ 160cc Smart Key',
    scuCode: 'SCU Gen-2 K3V',
    remoteType: 'FOB 2 Tombol (Smart Key + Answer Back)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF2 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 6-Pin Euro-5',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'Renesas MCU Shindengen K3V (Read ID Tag 9 angka via K-Line)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka dari memori ECM lewat tombol Read ID.\n2. Pasang jumper EM Mode pada SCU Stylo 160 ke +12V.\n3. Masukkan 9 digit ID Tag via tombol starter dan sinkronkan FOB baru.',
    mappedBikeModel: HondaBikeModelId.PCX_ADV_STYLO,
  },
  {
    id: 'shindengen_forza250_k0b',
    modelName: 'Honda Forza 250 Smart Key',
    yearRange: '2018–Sekarang',
    ecmPartPrefix: 'K0B / K0C',
    ecmPartExample: '38770-K0B-T01',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    vendorArchitectureNote: 'Shindengen PGM-FI 250cc Big Scooter',
    scuCode: 'SCU K0B (Honda Smart Key Big Scooter)',
    remoteType: 'FOB 2 Tombol (433.92 MHz)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF2 • ID Table 0xD0 / 0xD1',
    dlcConnector: 'DLC 4-Pin / 6-Pin Euro-5',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'MCU Shindengen 250cc (Read ID Tag 9 angka via K-Line)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka ECM menggunakan profil Shindengen / Forza.\n2. Masuk mode registrasi darurat SCU Forza menggunakan EM cable +12V.\n3. Masukkan 9 digit ID Tag dan pairing remote baru ke SCU.',
    mappedBikeModel: HondaBikeModelId.CBR250RR_FORZA,
  },
  {
    id: 'shindengen_sh150i_k77',
    modelName: 'Honda SH150i Smart Key',
    yearRange: '2017–2021',
    ecmPartPrefix: 'K77 / K0R',
    ecmPartExample: '38770-K77-V01',
    vendor: HondaEcuVendor.SHINDENGEN_PGM_FI,
    vendorArchitectureNote: 'Shindengen PGM-FI 150cc European Scooter',
    scuCode: 'SCU K77 (Generasi Awal Smart Key)',
    remoteType: 'FOB 2 / 3 Tombol (433.92 MHz)',
    klineProtocol: '10400 bps • Table 0x17 • Ext 0xF2 • ID Table 0xD0',
    dlcConnector: 'DLC 4-Pin Merah',
    keyTagFormat: '9 Angka Desimal (ECMID 4-Byte UInt32)',
    memoryChipNote: 'MCU Shindengen K77 (Read ECMID via K-Line)',
    lostKeyRegistrationSteps:
      '1. Baca ID Tag 9 angka yang tersimpan di ECM melalui menu Read ID.\n2. Hubungkan soket darurat EM pada SCU ke +12V aki.\n3. Input 9 angka ID Tag dan daftarkan remote baru saat indikator Smart Key aktif.',
    mappedBikeModel: HondaBikeModelId.PCX_ADV_STYLO,
  },
];

export function findMatchingKeylessSpec(
  ecuIdText: string | null | undefined,
  selectedModel: HondaBikeModelId,
  vendor: HondaEcuVendor = HondaEcuVendor.AUTO_DETECT,
): HondaKeylessSpec | undefined {
  if (ecuIdText && ecuIdText.trim().length > 0) {
    const upper = ecuIdText.toUpperCase();
    const compactHex = upper.replace(/[\s-]/g, '');
    const byRom = HONDA_KEYLESS_SPECS.find((spec) =>
      spec.romIdPrefixes?.some((rom) => compactHex.startsWith(rom) || compactHex.includes(rom)),
    );
    if (byRom) return byRom;

    const byPrefix = HONDA_KEYLESS_SPECS.find((spec) =>
      spec.ecmPartPrefix
        .split('/')
        .map((p) => p.trim().split('-')[0])
        .some((prefix) => prefix.length >= 3 && upper.includes(prefix)),
    );
    if (byPrefix) return byPrefix;
  }

  return (
    HONDA_KEYLESS_SPECS.find(
      (spec) =>
        spec.mappedBikeModel === selectedModel &&
        (vendor === HondaEcuVendor.AUTO_DETECT || spec.vendor === vendor),
    ) ?? HONDA_KEYLESS_SPECS.find((spec) => spec.mappedBikeModel === selectedModel)
  );
}
