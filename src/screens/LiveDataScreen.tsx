import React from 'react';
import {
  Activity,
  BatteryCharging,
  BookmarkPlus,
  Flame,
  Fuel,
  Gauge,
  Pause,
  Play,
  Sliders,
  Thermometer,
  Wind,
  Zap,
} from 'lucide-react';
import { RpmTachometerGauge, TelemetrySparkline } from '../components/TelemetryGauges';
import { EcuConnectionStage, HondaLiveTelemetry } from '../protocol/models';

interface LiveDataScreenProps {
  connectionStage: EcuConnectionStage;
  isLivePolling: boolean;
  pollingIntervalMs: number;
  telemetry: HondaLiveTelemetry | null;
  rpmHistory: number[];
  tpsHistory: number[];
  simThrottlePercent: number;
  onSimThrottleChange: (val: number) => void;
  onTogglePolling: () => void;
  onSelectPollingInterval: (ms: number) => void;
  onSaveSnapshot: () => void;
  onGoToConnection: () => void;
}

export const LiveDataScreen: React.FC<LiveDataScreenProps> = ({
  connectionStage,
  isLivePolling,
  pollingIntervalMs,
  telemetry,
  rpmHistory,
  tpsHistory,
  simThrottlePercent,
  onSimThrottleChange,
  onTogglePolling,
  onSelectPollingInterval,
  onSaveSnapshot,
  onGoToConnection,
}) => {
  const isConnected = connectionStage === EcuConnectionStage.CONNECTED;
  const t = telemetry;

  const tiles = [
    {
      title: 'Tegangan Aki',
      value: t?.batteryVoltage !== null && t?.batteryVoltage !== undefined ? t.batteryVoltage.toFixed(1) : '--',
      unit: 'V',
      subText:
        t?.batteryVoltage == null
          ? 'Menunggu ECM'
          : t.batteryVoltage < 11.8
            ? 'Aki Lemah'
            : t.batteryVoltage > 14.8
              ? 'Overcharge'
              : 'Pengisian Normal',
      icon: BatteryCharging,
      accent: '#18C964',
    },
    {
      title: 'Bukaan TPS',
      value: t?.tpsPercent !== null && t?.tpsPercent !== undefined ? t.tpsPercent.toFixed(1) : '--',
      unit: '%',
      subText:
        t?.tpsVoltage !== null && t?.tpsVoltage !== undefined
          ? `${t.tpsVoltage.toFixed(2)} V`
          : 'Tegangan -- V',
      icon: Sliders,
      accent: '#E5192D',
    },
    {
      title: 'Suhu Mesin (ECT)',
      value: t?.ectCelsius !== null && t?.ectCelsius !== undefined ? String(t.ectCelsius) : '--',
      unit: '°C',
      subText:
        t?.ectVoltage !== null && t?.ectVoltage !== undefined
          ? `${t.ectVoltage.toFixed(2)} V`
          : 'Sensor EOT/ECT',
      icon: Thermometer,
      accent: '#FFB020',
    },
    {
      title: 'Suhu Udara (IAT)',
      value: t?.iatCelsius !== null && t?.iatCelsius !== undefined ? String(t.iatCelsius) : '--',
      unit: '°C',
      subText:
        t?.iatVoltage !== null && t?.iatVoltage !== undefined
          ? `${t.iatVoltage.toFixed(2)} V`
          : 'Intake Air',
      icon: Wind,
      accent: '#00D4FF',
    },
    {
      title: 'Tekanan MAP',
      value: t?.mapKpa !== null && t?.mapKpa !== undefined ? String(t.mapKpa) : '--',
      unit: 'kPa',
      subText:
        t?.mapVoltage !== null && t?.mapVoltage !== undefined
          ? `${t.mapVoltage.toFixed(2)} V`
          : 'Manifold Vacuum',
      icon: Gauge,
      accent: '#00D4FF',
    },
    {
      title: 'Durasi Injektor',
      value: t?.injectorMs !== null && t?.injectorMs !== undefined ? t.injectorMs.toFixed(2) : '--',
      unit: 'ms',
      subText: 'Pulse Width BBM',
      icon: Fuel,
      accent: '#E5192D',
    },
    {
      title: 'Waktu Pengapian',
      value: t?.ignitionDeg !== null && t?.ignitionDeg !== undefined ? t.ignitionDeg.toFixed(1) : '--',
      unit: '°',
      subText: 'Advance BTDC',
      icon: Zap,
      accent: '#FFB020',
    },
    {
      title: 'Sensor O2',
      value: t?.o2Voltage !== null && t?.o2Voltage !== undefined ? t.o2Voltage.toFixed(2) : '--',
      unit: 'V',
      subText: 'Loop Campuran',
      icon: Activity,
      accent: '#18C964',
    },
    {
      title: 'Katup IACV',
      value: t?.iacvSteps !== null && t?.iacvSteps !== undefined ? String(t.iacvSteps) : '--',
      unit: 'step',
      subText: 'Kontrol Idle',
      icon: Flame,
      accent: '#00D4FF',
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-3.5 p-4">
      {!isConnected && (
        <div
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--outline)] p-3.5"
          style={{ backgroundColor: 'var(--tertiary-container)' }}
        >
          <div>
            <div className="text-sm font-semibold">ECU Belum Terhubung</div>
            <div className="text-xs text-[var(--on-surface-variant)]">
              Lakukan Fast-Init di tab Koneksi untuk membaca sensor PGM-FI.
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToConnection}
            className="h-10 shrink-0 rounded-xl bg-[var(--primary)] px-4 text-xs font-bold text-white"
          >
            Koneksi
          </button>
        </div>
      )}

      {/* Tachometer + Sparkline Control Card */}
      <div className="flex flex-col items-center rounded-[22px] border border-[var(--outline)] bg-[var(--surface)] p-4">
        <RpmTachometerGauge rpm={t?.rpm ?? null} />

        {/* Simulator Throttle Slider when connected */}
        {isConnected && (
          <div className="mt-2 w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)]/50 px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--on-surface-variant)]">
                Simulasi Bukaan Gas (TPS)
              </span>
              <span className="font-mono-num font-bold text-[var(--secondary)]">
                {simThrottlePercent}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={simThrottlePercent}
              onChange={(e) => onSimThrottleChange(Number(e.target.value))}
              className="mt-1.5 w-full accent-[#E5192D]"
            />
          </div>
        )}

        <div className="mt-3 flex w-full gap-2.5">
          <button
            type="button"
            onClick={onTogglePolling}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--outline)] px-4 text-sm font-semibold transition"
            style={{
              backgroundColor: isLivePolling
                ? 'var(--primary)'
                : 'var(--surface-variant)',
              color: isLivePolling ? '#FFFFFF' : 'var(--on-surface)',
            }}
          >
            {isLivePolling ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isLivePolling ? 'Jeda Scan' : 'Mulai Scan'}
          </button>

          <button
            type="button"
            onClick={onSaveSnapshot}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-bold text-white"
          >
            <BookmarkPlus className="h-4 w-4" />
            Simpan Snapshot
          </button>
        </div>

        <div className="mt-3 flex w-full items-center gap-2">
          <span className="text-xs font-semibold text-[var(--on-surface-variant)]">
            Interval:
          </span>
          {[100, 200, 500].map((ms) => {
            const active = pollingIntervalMs === ms;
            return (
              <button
                key={ms}
                type="button"
                onClick={() => onSelectPollingInterval(ms)}
                className="rounded-lg px-3 py-1.5 font-mono-num text-[11px] font-semibold"
                style={{
                  backgroundColor: active
                    ? 'var(--secondary)'
                    : 'var(--surface-variant)',
                  color: active ? '#00242E' : 'var(--on-surface)',
                  border: `1px solid ${active ? 'var(--secondary)' : 'var(--outline)'}`,
                }}
              >
                {ms}ms
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 w-full">
          <TelemetrySparkline rpmSamples={rpmHistory} tpsSamples={tpsHistory} />
        </div>
      </div>

      {/* Sensor Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <div
              key={tile.title}
              className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--on-surface-variant)]">
                  {tile.title}
                </span>
                <Icon className="h-4 w-4" style={{ color: tile.accent }} />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="font-mono-num text-xl font-bold">{tile.value}</span>
                <span className="text-xs font-semibold" style={{ color: tile.accent }}>
                  {tile.unit}
                </span>
              </div>
              <div className="mt-1 text-xs text-[var(--on-surface-variant)]">
                {tile.subText}
              </div>
            </div>
          );
        })}
      </div>

      {/* Switch Status Flags */}
      <div className="grid grid-cols-2 gap-2.5">
        <FlagStatusCard
          label="Standar Samping"
          status={
            t?.sideStandDown == null
              ? '--'
              : t.sideStandDown
                ? 'TURUN (Safety)'
                : 'NAIK (Siap)'
          }
          isNormal={t?.sideStandDown !== true}
        />
        <FlagStatusCard
          label="Bank Angle Sensor"
          status={
            t?.bankAngleOk == null
              ? '--'
              : t.bankAngleOk
                ? 'NORMAL (Tegak)'
                : 'TERJATUH (Cut)'
          }
          isNormal={t?.bankAngleOk !== false}
        />
      </div>
    </div>
  );
};

const FlagStatusCard: React.FC<{
  label: string;
  status: string;
  isNormal: boolean;
}> = ({ label, status, isNormal }) => {
  const accent =
    status === '--' ? 'var(--on-surface-variant)' : isNormal ? '#18C964' : '#FFB020';

  return (
    <div className="rounded-[14px] border border-[var(--outline)] bg-[var(--surface)] p-3">
      <div className="font-mono-num text-[10px] text-[var(--on-surface-variant)]">
        {label}
      </div>
      <div
        className="mt-1.5 inline-block rounded-md px-2 py-1 text-xs font-semibold"
        style={{
          backgroundColor:
            status === '--'
              ? 'var(--surface-variant)'
              : isNormal
                ? 'rgba(24, 201, 100, 0.14)'
                : 'rgba(255, 176, 32, 0.14)',
          color: accent,
        }}
      >
        {status}
      </div>
    </div>
  );
};
