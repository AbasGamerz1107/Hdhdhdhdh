import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  KeyRound,
  Search,
} from 'lucide-react';
import { HondaEcuVendor } from '../protocol/ecmRenewModels';
import { HONDA_KEYLESS_SPECS, HondaKeylessSpec } from '../protocol/keylessSpecs';
import { EcmRenewUiState } from '../state/useHondaScanner';

interface SmartKeyIdSectionProps {
  ecuId: string | null;
  renewState: EcmRenewUiState;
  onReadEcmId: () => void;
  onManualHexInputChange: (val: string) => void;
  onConvertManualHex: () => void;
  onClearManualHex: () => void;
  onSelectKeylessSpec: (spec: HondaKeylessSpec) => void;
}

type VendorFilter = 'ALL' | 'KEIHIN' | 'SHINDENGEN';

export const SmartKeyIdSection: React.FC<SmartKeyIdSectionProps> = ({
  ecuId,
  renewState,
  onReadEcmId,
  onManualHexInputChange,
  onConvertManualHex,
  onClearManualHex,
  onSelectKeylessSpec,
}) => {
  const [copiedTag9, setCopiedTag9] = useState(false);
  const [copiedEcmId, setCopiedEcmId] = useState(false);
  const [showLostRemoteGuide, setShowLostRemoteGuide] = useState(false);
  const [showHexConverter, setShowHexConverter] = useState(false);
  const [vendorFilter, setVendorFilter] = useState<VendorFilter>('ALL');
  const [specQuery, setSpecQuery] = useState('');
  const [expandedSpecId, setExpandedSpecId] = useState<string | null>(null);

  const displayedEcuId = renewState.readEcuIdText || ecuId;
  const tag9Digits = renewState.readSmartKeyTag9Digits;
  const tag9Formatted = renewState.readSmartKeyTag9Formatted;
  const isVirgin = renewState.isSmartKeyVirgin === true;
  const hasSmartKeyResult = Boolean(
    tag9Formatted || renewState.readSmartKeyEcmId || renewState.isSmartKeyVirgin !== null,
  );
  const hasIdentityData = Boolean(
    displayedEcuId || renewState.ecuRawIdHex || hasSmartKeyResult,
  );

  const filteredSpecs = useMemo(() => {
    const q = specQuery.trim().toLowerCase();
    return HONDA_KEYLESS_SPECS.filter((spec) => {
      const matchVendor =
        vendorFilter === 'ALL' ||
        (vendorFilter === 'KEIHIN' && spec.vendor === HondaEcuVendor.KEIHIN_PGM_FI) ||
        (vendorFilter === 'SHINDENGEN' &&
          spec.vendor === HondaEcuVendor.SHINDENGEN_PGM_FI);
      const matchQuery =
        !q ||
        spec.modelName.toLowerCase().includes(q) ||
        spec.ecmPartPrefix.toLowerCase().includes(q) ||
        spec.ecmPartExample.toLowerCase().includes(q) ||
        spec.scuCode.toLowerCase().includes(q);
      return matchVendor && matchQuery;
    });
  }, [specQuery, vendorFilter]);

  const copyText = (text: string, which: 'tag9' | 'ecm') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    if (which === 'tag9') {
      setCopiedTag9(true);
      setTimeout(() => setCopiedTag9(false), 1800);
    } else {
      setCopiedEcmId(true);
      setTimeout(() => setCopiedEcmId(false), 1800);
    }
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* Read ID ECM & Smart Key Card */}
      <div className="rounded-[22px] border border-[var(--outline)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="rounded-xl bg-[#00D4FF]/15 p-2 text-[#00D4FF]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold">Read ID ECM & Smart Key</h3>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Baca ID Tag Kunci Smart Key 9 angka di memori ECM (Keihin & Shindengen)
                untuk daftar ulang remote hilang
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={renewState.isRunning || renewState.isReadingId || renewState.isPreChecking}
            onClick={() => {
              setCopiedTag9(false);
              setCopiedEcmId(false);
              onReadEcmId();
            }}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--secondary)] px-4 text-xs font-bold text-[#00242E] disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {renewState.isReadingId ? 'Membaca...' : 'Read ID'}
          </button>
        </div>

        {hasIdentityData && (
          <div className="mt-3.5 flex flex-col gap-2.5">
            {hasSmartKeyResult && (
              <div
                className="rounded-[14px] p-3.5"
                style={{
                  backgroundColor: isVirgin
                    ? 'rgba(24, 201, 100, 0.11)'
                    : 'rgba(255, 176, 32, 0.11)',
                  border: `1.2px solid ${
                    isVirgin ? 'rgba(24, 201, 100, 0.45)' : 'rgba(255, 176, 32, 0.45)'
                  }`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--on-surface-variant)]">
                    {isVirgin
                      ? 'Status Smart Key EEPROM'
                      : 'ID Tag Smart Key (9 Angka)'}
                  </span>
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: isVirgin
                        ? 'rgba(24, 201, 100, 0.18)'
                        : 'rgba(255, 176, 32, 0.18)',
                      color: isVirgin ? '#18C964' : '#FFB020',
                    }}
                  >
                    {isVirgin ? 'VIRGIN' : 'SIAP DAFTAR ULANG'}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <span
                    className="font-mono-num text-2xl font-bold sm:text-3xl"
                    style={{ color: isVirgin ? '#18C964' : '#FFB020' }}
                  >
                    {tag9Formatted ?? renewState.readSmartKeyEcmId}
                  </span>
                  {!isVirgin && tag9Digits && (
                    <button
                      type="button"
                      onClick={() => copyText(tag9Digits, 'tag9')}
                      className="rounded-lg p-2 hover:bg-white/10"
                      title="Salin ID Tag 9 Angka"
                    >
                      {copiedTag9 ? (
                        <CheckCircle2 className="h-5 w-5 text-[#18C964]" />
                      ) : (
                        <Copy className="h-5 w-5 text-[#FFB020]" />
                      )}
                    </button>
                  )}
                </div>

                <div className="mt-1.5 text-xs text-[var(--on-surface-variant)]">
                  {[
                    renewState.readSmartKeyVendorUsed === HondaEcuVendor.KEIHIN_PGM_FI
                      ? 'Keihin PGM-FI'
                      : renewState.readSmartKeyVendorUsed ===
                          HondaEcuVendor.SHINDENGEN_PGM_FI
                        ? 'Shindengen PGM-FI'
                        : null,
                    renewState.readSmartKeySourceTable
                      ? `Tabel ${renewState.readSmartKeySourceTable}`
                      : null,
                    renewState.readSmartKeyEncoding,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </div>

                {renewState.readSmartKeyAltTag9 && (
                  <div className="mt-1 font-mono-num text-xs text-[var(--on-surface-variant)]">
                    Alternatif Little-Endian: {renewState.readSmartKeyAltTag9}
                  </div>
                )}

                {!isVirgin && tag9Digits && tag9Digits.length === 9 && (
                  <div className="mt-2.5 border-t border-[var(--outline)]/40 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowLostRemoteGuide((p) => !p)}
                      className="flex w-full items-center justify-between text-left text-xs font-semibold text-[var(--secondary)]"
                    >
                      <span>Cara Daftar Ulang Remote Baru (ID: {tag9Formatted})</span>
                      {showLostRemoteGuide ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    {showLostRemoteGuide && (
                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed">
                        {`1. Siapkan remote FOB baru (LED indikator merah/OFF) & adaptor kabel EM Mode (+12V aki ke soket darurat SCU).\n2. Masukkan 9 angka ID Tag (${tag9Digits
                          .split('')
                          .join(
                            ' - ',
                          )}) satu per satu dengan menekan tombol starter / knob kontak sesuai jumlah kedipan lampu Smart Key.\n3. Setelah ke-9 angka terkonfirmasi (lampu Smart Key menyala konstan), tekan tombol FOB baru hingga LED berubah hijau, lalu putar knob ke ON untuk mengunci pairing.`}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ROM ID & Raw Frames */}
            <div className="rounded-xl bg-[var(--surface-variant)]/55 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[var(--on-surface-variant)]">
                    ID ROM / Part Number ECM
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--secondary)]">
                    {displayedEcuId ?? '--'}
                  </div>
                </div>
                {displayedEcuId && (
                  <button
                    type="button"
                    onClick={() => copyText(displayedEcuId, 'ecm')}
                    className="rounded-lg p-2 hover:bg-white/10"
                    title="Salin ID ECM"
                  >
                    {copiedEcmId ? (
                      <CheckCircle2 className="h-4 w-4 text-[#18C964]" />
                    ) : (
                      <Copy className="h-4 w-4 text-[var(--on-surface-variant)]" />
                    )}
                  </button>
                )}
              </div>

              {(renewState.detectedPartPrefix || renewState.readEcuModelHint) && (
                <div className="mt-1 text-xs">
                  {[
                    renewState.detectedPartPrefix
                      ? `Prefix: ${renewState.detectedPartPrefix}`
                      : null,
                    renewState.readEcuModelHint,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </div>
              )}

              {renewState.ecuRawIdHex && (
                <div className="mt-1 font-mono-num text-[11px] text-[var(--on-surface-variant)]">
                  RX ROM: {renewState.ecuRawIdHex}
                </div>
              )}

              {renewState.readEcuStatusRawHex && (
                <div className="font-mono-num text-[11px] text-[var(--on-surface-variant)]">
                  RX ECMID: {renewState.readEcuStatusRawHex}
                </div>
              )}
            </div>
          </div>
        )}

        {renewState.readIdMessage && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--surface-variant)] p-2.5 text-xs">
            <Info className="h-4 w-4 shrink-0 text-[var(--secondary)]" />
            <span>{renewState.readIdMessage}</span>
          </div>
        )}

        <div className="my-3 border-t border-[var(--outline)]/50" />

        {/* Collapsible Hex2ID Converter */}
        <button
          type="button"
          onClick={() => setShowHexConverter((p) => !p)}
          className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-left text-xs font-bold"
        >
          <span className="inline-flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[var(--secondary)]" />
            Konversi Manual Hex ECM -&gt; ID Tag 9 Angka (Hex2ID)
          </span>
          {showHexConverter ? (
            <ChevronUp className="h-4 w-4 text-[var(--on-surface-variant)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--on-surface-variant)]" />
          )}
        </button>

        {showHexConverter && (
          <div className="mt-2 flex flex-col gap-2">
            <input
              type="text"
              value={renewState.manualHexInput}
              onChange={(e) => onManualHexInputChange(e.target.value)}
              placeholder="Byte Hex ECMID (contoh: 07 5B CD 15)"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)]/50 px-3 py-2.5 font-mono-num text-xs focus:border-[var(--secondary)] focus:outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onConvertManualHex}
                className="h-10 flex-1 rounded-xl bg-[var(--primary)] px-3 text-xs font-bold text-white"
              >
                Konversi 9 Angka
              </button>
              {(renewState.manualHexInput || renewState.manualHexResult) && (
                <button
                  type="button"
                  onClick={onClearManualHex}
                  className="h-10 rounded-xl border border-[var(--outline)] px-3 text-xs font-semibold"
                >
                  Bersihkan
                </button>
              )}
            </div>

            {renewState.manualHexError && (
              <p className="text-xs text-[#E5192D]">{renewState.manualHexError}</p>
            )}

            {renewState.manualHexResult && (
              <div className="flex items-center justify-between rounded-xl bg-[#FFB020]/15 p-3">
                <div>
                  <div className="text-[11px] text-[var(--on-surface-variant)]">
                    Hasil ID Tag 9 Angka ({renewState.manualHexResult.encodingLabel})
                  </div>
                  <div
                    className="font-mono-num text-xl font-bold"
                    style={{
                      color: renewState.manualHexResult.isVirgin ? '#18C964' : '#FFB020',
                    }}
                  >
                    {renewState.manualHexResult.keyTag9Formatted}
                  </div>
                  {renewState.manualHexResult.alternateKeyTag9 && (
                    <div className="font-mono-num text-xs text-[var(--on-surface-variant)]">
                      Alt Little-Endian: {renewState.manualHexResult.alternateKeyTag9}
                    </div>
                  )}
                </div>
                {!renewState.manualHexResult.isVirgin && (
                  <button
                    type="button"
                    onClick={() =>
                      copyText(renewState.manualHexResult!.keyTag9Digits, 'tag9')
                    }
                    className="rounded-lg p-2 hover:bg-white/10"
                  >
                    <Copy className="h-4 w-4 text-[#FFB020]" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Keyless Specs Catalog Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h3 className="text-base font-semibold">
          Katalog Spesifikasi Keyless Keihin & Shindengen
        </h3>
        <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
          Pilih profil motor Honda Smart Key untuk melihat tipe SCU, soket DLC, & prosedur
          registrasi remote hilang.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ['ALL', 'Semua'],
              ['KEIHIN', 'Keihin'],
              ['SHINDENGEN', 'Shindengen'],
            ] as Array<[VendorFilter, string]>
          ).map(([id, label]) => {
            const active = vendorFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setVendorFilter(id)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: active
                    ? 'var(--secondary)'
                    : 'var(--surface-variant)',
                  color: active ? '#00242E' : 'var(--on-surface)',
                  border: `1px solid ${active ? 'var(--secondary)' : 'var(--outline)'}`,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative mt-2.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--on-surface-variant)]" />
          <input
            type="text"
            value={specQuery}
            onChange={(e) => setSpecQuery(e.target.value)}
            placeholder="Cari motor keyless (Vario 160, PCX, Scoopy, K2S, K1Z)..."
            className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)]/40 py-2.5 pl-9 pr-3 text-xs focus:border-[var(--secondary)] focus:outline-none"
          />
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {filteredSpecs.map((spec) => {
            const isSelected = renewState.selectedKeylessSpecId === spec.id;
            const isExpanded = expandedSpecId === spec.id;
            const vendorAccent =
              spec.vendor === HondaEcuVendor.KEIHIN_PGM_FI ? '#00D4FF' : '#FFB020';

            return (
              <div
                key={spec.id}
                onClick={() => setExpandedSpecId(isExpanded ? null : spec.id)}
                className="cursor-pointer rounded-xl p-3 transition"
                style={{
                  backgroundColor: isSelected
                    ? `${vendorAccent}1A`
                    : 'var(--surface-variant)',
                  border: `${isSelected ? '1.5px' : '1px'} solid ${
                    isSelected ? vendorAccent : 'var(--outline)'
                  }`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{spec.modelName}</div>
                    <div className="font-mono-num text-[11px] text-[var(--on-surface-variant)]">
                      {spec.ecmPartPrefix} ({spec.yearRange}) • {spec.ecmPartExample}
                    </div>
                  </div>
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: `${vendorAccent}2E`,
                      color: vendorAccent,
                    }}
                  >
                    {spec.vendor === HondaEcuVendor.KEIHIN_PGM_FI
                      ? 'KEIHIN'
                      : 'SHINDENGEN'}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[var(--on-surface-variant)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--on-surface-variant)]" />
                  )}
                </div>

                {isExpanded && (
                  <div
                    className="mt-2.5 flex flex-col gap-1.5 border-t border-[var(--outline)]/50 pt-2.5 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <SpecRow label="Arsitektur ECM" value={spec.vendorArchitectureNote} />
                    <SpecRow
                      label="SCU & Remote"
                      value={`${spec.scuCode} • ${spec.remoteType}`}
                    />
                    <SpecRow label="Protokol K-Line" value={spec.klineProtocol} />
                    <SpecRow label="Soket DLC" value={spec.dlcConnector} />
                    <SpecRow label="Format ID Tag" value={spec.keyTagFormat} />
                    <SpecRow label="Memori ECM" value={spec.memoryChipNote} />

                    <div className="mt-1 rounded-lg bg-[var(--surface)]/75 p-2.5">
                      <div className="font-semibold" style={{ color: vendorAccent }}>
                        Prosedur Daftar Ulang Remote Hilang:
                      </div>
                      <p className="mt-1 whitespace-pre-line leading-relaxed">
                        {spec.lostKeyRegistrationSteps}
                      </p>
                    </div>

                    <div className="mt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onSelectKeylessSpec(spec)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-bold"
                        style={{ color: isSelected ? '#18C964' : vendorAccent }}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {isSelected ? 'Profil Aktif' : 'Pilih Profil Motor Ini'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const SpecRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex gap-2">
    <span className="w-28 shrink-0 text-[11px] text-[var(--on-surface-variant)]">
      {label}:
    </span>
    <span className="flex-1">{value}</span>
  </div>
);
