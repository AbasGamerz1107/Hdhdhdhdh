import React, { useState } from 'react';
import { Eraser, History, Send, Terminal, Trash2 } from 'lucide-react';
import {
  buildInitSessionFrame,
  buildReadEcuIdFrame,
  buildReadSmartKeyTableFrame,
  buildReadTableFrame,
  buildWakeupFrame,
} from '../protocol/klineProtocol';
import { DiagnosticSnapshot, HexDirection, HexLogEntry } from '../protocol/models';

interface TerminalHistoryScreenProps {
  hexLogs: HexLogEntry[];
  savedSnapshots: DiagnosticSnapshot[];
  onSendCustomHex: (hex: string, autoChecksum: boolean) => void;
  onSendQuickCommand: (label: string, frame: number[]) => void;
  onClearHexLogs: () => void;
  onDeleteSnapshot: (id: number) => void;
  onClearSnapshots: () => void;
}

export const TerminalHistoryScreen: React.FC<TerminalHistoryScreenProps> = ({
  hexLogs,
  savedSnapshots,
  onSendCustomHex,
  onSendQuickCommand,
  onClearHexLogs,
  onDeleteSnapshot,
  onClearSnapshots,
}) => {
  const [selectedTab, setSelectedTab] = useState<0 | 1>(0);
  const [hexInput, setHexInput] = useState('72 05 71 11');
  const [autoChecksum, setAutoChecksum] = useState(true);

  const quickCommands: Array<{ label: string; title: string; frame: number[] }> = [
    { label: 'Wakeup FE 04 72', title: 'Wakeup', frame: buildWakeupFrame() },
    { label: 'Init 72 05 00 F0', title: 'Init Sesi', frame: buildInitSessionFrame() },
    { label: 'ID 72 05 71 00', title: 'ECU ID', frame: buildReadEcuIdFrame() },
    { label: 'Data 72 05 71 11', title: 'Table 0x11', frame: buildReadTableFrame(0x11) },
    { label: 'SK D0: 72 05 71 D0', title: 'SmartKey D0', frame: buildReadSmartKeyTableFrame(0xd0) },
    { label: 'SK D1: 72 05 71 D1', title: 'SmartKey D1', frame: buildReadSmartKeyTableFrame(0xd1) },
    { label: 'SK D2: 72 05 71 D2', title: 'SmartKey D2', frame: buildReadSmartKeyTableFrame(0xd2) },
    { label: 'SK 20: 72 05 71 20', title: 'SmartKey 20', frame: buildReadSmartKeyTableFrame(0x20) },
  ];

  const dirColor = (d: HexDirection) =>
    d === HexDirection.TX ? '#00D4FF' : d === HexDirection.RX ? '#18C964' : '#FFB020';

  const formatDate = (ms: number) => {
    const d = new Date(ms);
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-3 p-4">
      {/* Sub-tab switch */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setSelectedTab(0)}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition"
          style={{
            backgroundColor:
              selectedTab === 0 ? 'var(--secondary)' : 'var(--surface)',
            color: selectedTab === 0 ? '#00242E' : 'var(--on-surface)',
            border: `1px solid ${selectedTab === 0 ? 'var(--secondary)' : 'var(--outline)'}`,
          }}
        >
          <Terminal className="h-4 w-4" />
          Terminal Hex FTDI
        </button>
        <button
          type="button"
          onClick={() => setSelectedTab(1)}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition"
          style={{
            backgroundColor:
              selectedTab === 1 ? 'var(--secondary)' : 'var(--surface)',
            color: selectedTab === 1 ? '#00242E' : 'var(--on-surface)',
            border: `1px solid ${selectedTab === 1 ? 'var(--secondary)' : 'var(--outline)'}`,
          }}
        >
          <History className="h-4 w-4" />
          Riwayat ({savedSnapshots.length})
        </button>
      </div>

      {selectedTab === 0 ? (
        <div className="flex flex-col gap-3">
          {/* Quick commands & Custom Hex input */}
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Kirim Frame K-Line / Uji Loopback</h3>
              <button
                type="button"
                onClick={onClearHexLogs}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--secondary)]"
              >
                <Eraser className="h-3.5 w-3.5" />
                Bersihkan
              </button>
            </div>

            <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
              {quickCommands.map((qc) => (
                <button
                  key={qc.label}
                  type="button"
                  onClick={() => onSendQuickCommand(qc.title, qc.frame)}
                  className="shrink-0 rounded-lg border border-[var(--outline)] bg-[var(--surface-variant)]/60 px-2.5 py-1.5 font-mono-num text-[11px] font-medium hover:border-[var(--secondary)]"
                >
                  {qc.label}
                </button>
              ))}
            </div>

            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="text"
                value={hexInput}
                onChange={(e) => setHexInput(e.target.value.toUpperCase())}
                placeholder="Byte Hex (spasi)"
                className="min-w-0 flex-1 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)]/40 px-3 py-2.5 font-mono-num text-xs focus:border-[var(--secondary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onSendCustomHex(hexInput, autoChecksum)}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 text-xs font-bold text-white"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim
              </button>
            </div>

            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--on-surface-variant)]">
              <input
                type="checkbox"
                checked={autoChecksum}
                onChange={(e) => setAutoChecksum(e.target.checked)}
                className="h-4 w-4 accent-[#00D4FF]"
              />
              Otomatis hitung &amp; tambah Checksum Honda di akhir frame
            </label>
          </div>

          {/* Log Stream */}
          <div className="min-h-[340px] rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3">
            {hexLogs.length === 0 ? (
              <div className="flex h-[310px] flex-col items-center justify-center gap-2 text-center text-xs text-[var(--on-surface-variant)]">
                <Terminal className="h-9 w-9 opacity-60" />
                <span>Log komunikasi serial FTDI TX/RX akan tampil di sini secara real-time.</span>
              </div>
            ) : (
              <div className="flex max-h-[420px] flex-col gap-1.5 overflow-y-auto">
                {[...hexLogs].reverse().map((log) => {
                  const c = dirColor(log.direction);
                  return (
                    <div
                      key={log.id}
                      className="flex items-center gap-2.5 rounded-lg bg-[var(--surface-variant)]/55 px-2.5 py-2"
                    >
                      <span
                        className="rounded-md px-1.5 py-0.5 font-mono-num text-[11px] font-bold"
                        style={{ backgroundColor: `${c}26`, color: c }}
                      >
                        {log.direction}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="break-all font-mono-num text-xs font-medium">
                          {log.payloadHex}
                        </div>
                        <div className="font-mono-num text-[10px] text-[var(--on-surface-variant)]">
                          {log.timeLabel} • {log.note}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {savedSnapshots.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClearSnapshots}
                className="text-xs font-semibold text-[var(--primary)]"
              >
                Hapus Semua Riwayat
              </button>
            </div>
          )}

          {savedSnapshots.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-8 text-center">
              <History className="h-9 w-9 text-[var(--on-surface-variant)] opacity-70" />
              <div className="mt-2 text-sm font-semibold">
                Belum ada snapshot diagnosa tersimpan
              </div>
              <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
                Gunakan tombol &apos;Simpan Snapshot&apos; pada tab Live Data untuk mencatat
                kondisi sensor motor.
              </p>
            </div>
          ) : (
            savedSnapshots.map((snap) => (
              <div
                key={snap.id}
                className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{snap.bikeModelName}</div>
                    <div className="text-xs text-[var(--on-surface-variant)]">
                      {formatDate(snap.timestampMs)} • {snap.ecuId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="rounded-lg p-1.5 text-[var(--on-surface-variant)] hover:text-[#E5192D]"
                    title="Hapus snapshot"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 font-mono-num text-xs text-[var(--secondary)]">
                  RPM: {snap.rpm ?? '--'} | TPS:{' '}
                  {snap.tpsPercent != null ? `${snap.tpsPercent.toFixed(1)}%` : '--'} | ECT:{' '}
                  {snap.ectCelsius ?? '--'}°C | Aki:{' '}
                  {snap.batteryVoltage != null
                    ? `${snap.batteryVoltage.toFixed(1)}V`
                    : '--'}
                </div>
                <div
                  className="mt-1 text-xs font-semibold"
                  style={{
                    color: snap.dtcSummary.startsWith('Bersih') ? '#18C964' : '#FFB020',
                  }}
                >
                  DTC: {snap.dtcSummary}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
