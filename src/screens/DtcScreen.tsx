import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  Trash2,
} from 'lucide-react';
import { DtcEntry, DtcSeverity } from '../protocol/models';

interface DtcScreenProps {
  activeDtcs: DtcEntry[];
  storedDtcs: DtcEntry[];
  dtcSearchQuery: string;
  dtcCatalog: DtcEntry[];
  isBusy: boolean;
  onReadDtc: () => void;
  onClearDtc: () => void;
  onSearchChange: (q: string) => void;
}

export const DtcScreen: React.FC<DtcScreenProps> = ({
  activeDtcs,
  storedDtcs,
  dtcSearchQuery,
  dtcCatalog,
  isBusy,
  onReadDtc,
  onClearDtc,
  onSearchChange,
}) => {
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const ecuDtcs = [...activeDtcs, ...storedDtcs];

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-3 p-4">
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
            <h3 className="font-display text-lg font-bold">Konfirmasi Reset ECM</h3>
            <p className="mt-2 text-sm text-[var(--on-surface-variant)]">
              Tindakan ini akan menghapus memori kode kerusakan (DTC) dan mengembalikan
              adaptasi idle ECM Honda ke setelan awal. Pastikan masalah sensor telah
              diperbaiki, lalu matikan kontak OFF selama 5 detik setelah reset.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[var(--on-surface-variant)]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetConfirm(false);
                  onClearDtc();
                }}
                className="rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white"
              >
                Ya, Reset ECM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h3 className="text-base font-semibold">Diagnosa Kode Kerusakan (DTC / MIL)</h3>
        <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
          Membaca frame 0x74 (aktif) & 0x73 (tersimpan) atau menghapus memori DTC (0x60 0x00).
        </p>
        <div className="mt-3 flex gap-2.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={onReadDtc}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-bold text-white disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            Baca Kode DTC
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] px-4 text-sm font-semibold disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            Reset ECM / Hapus DTC
          </button>
        </div>
      </div>

      {/* ECU Readout */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h4 className="text-sm font-semibold">Hasil Pembacaan ECM ({ecuDtcs.length})</h4>
        <div className="mt-2.5">
          {ecuDtcs.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-[var(--on-surface-variant)]">
              <CheckCircle2 className="h-5 w-5 text-[#18C964]" />
              <span>Tidak ada kode kerusakan aktif maupun tersimpan yang terbaca.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {ecuDtcs.map((entry, idx) => (
                <DtcReferenceCard
                  key={`${entry.code}-${idx}`}
                  entry={entry}
                  initiallyExpanded
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Catalog Search */}
      <div className="mt-1">
        <h3 className="text-base font-semibold">Kamus Kode MIL Honda PGM-FI</h3>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--on-surface-variant)]" />
          <input
            type="text"
            value={dtcSearchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari kode (misal 8-1, TPS, CKP, Injektor)..."
            className="w-full rounded-[14px] border border-[var(--outline)] bg-[var(--surface)] py-3 pl-10 pr-4 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)] focus:border-[var(--secondary)] focus:outline-none"
          />
        </div>
      </div>

      {/* Catalog List */}
      <div className="flex flex-col gap-2.5">
        {dtcCatalog.map((entry) => (
          <DtcReferenceCard key={entry.code} entry={entry} initiallyExpanded={false} />
        ))}
      </div>
    </div>
  );
};

const DtcReferenceCard: React.FC<{
  entry: DtcEntry;
  initiallyExpanded: boolean;
}> = ({ entry, initiallyExpanded }) => {
  const [expanded, setExpanded] = useState(initiallyExpanded);

  const severityColor =
    entry.severity === DtcSeverity.CRITICAL
      ? '#E5192D'
      : entry.severity === DtcSeverity.WARNING
        ? '#FFB020'
        : '#00D4FF';

  const blinkParts: string[] = [];
  if (entry.milLong > 0) blinkParts.push(`${entry.milLong}x panjang`);
  if (entry.milShort > 0) blinkParts.push(`${entry.milShort}x pendek`);

  return (
    <div
      onClick={() => setExpanded((p) => !p)}
      className="cursor-pointer rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--secondary)]/50"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className="rounded-lg px-2.5 py-1.5 font-mono-num text-base font-bold"
            style={{
              backgroundColor: `${severityColor}26`,
              color: severityColor,
            }}
          >
            {entry.code}
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold">{entry.title}</div>
            <div className="truncate text-xs text-[var(--on-surface-variant)]">
              {entry.component}
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-[var(--on-surface-variant)]" />
        ) : (
          <ChevronDown className="h-5 w-5 shrink-0 text-[var(--on-surface-variant)]" />
        )}
      </div>

      {expanded && (
        <div className="mt-3 flex flex-col gap-2 border-t border-[var(--outline)]/50 pt-3">
          <div className="flex items-center gap-2 rounded-lg bg-[var(--surface-variant)] px-2.5 py-1.5 text-xs font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: severityColor }} />
            <span>Pola Kedipan MIL: {blinkParts.join(' ')}</span>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-[var(--secondary)]">Gejala:</div>
            <div className="text-xs">{entry.symptoms}</div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-[var(--secondary)]">
              Langkah Pemeriksaan:
            </div>
            <div className="whitespace-pre-line text-xs text-[var(--on-surface-variant)]">
              {entry.inspectionSteps}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
