import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Power,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  ECM_RENEW_MODES,
  EcmRenewMode,
  HONDA_ECU_VENDORS,
  HondaEcuVendor,
  identifyEcmFamily,
  RenewStepStatus,
} from '../protocol/ecmRenewModels';
import { HondaKeylessSpec } from '../protocol/keylessSpecs';
import {
  EcuConnectionStage,
  HONDA_BIKE_MODELS,
  HondaBikeModelId,
  HondaLiveTelemetry,
  UsbDeviceSummary,
} from '../protocol/models';
import { EcmRenewUiState } from '../state/useHondaScanner';
import { SmartKeyIdSection } from './SmartKeyIdSection';

interface RenewEcmScreenProps {
  connectionStage: EcuConnectionStage;
  connectedDevice: UsbDeviceSummary | null;
  selectedModel: HondaBikeModelId;
  ecuId: string | null;
  telemetry: HondaLiveTelemetry | null;
  renewState: EcmRenewUiState;
  onSelectVendor: (vendor: HondaEcuVendor) => void;
  onSelectMode: (mode: EcmRenewMode) => void;
  onReadEcmId: () => void;
  onManualHexInputChange: (val: string) => void;
  onConvertManualHex: () => void;
  onClearManualHex: () => void;
  onSelectKeylessSpec: (spec: HondaKeylessSpec) => void;
  onRunPreCheck: () => void;
  onStartRenew: () => void;
  onResetRenewStatus: () => void;
  onGoToConnection: () => void;
}

export const RenewEcmScreen: React.FC<RenewEcmScreenProps> = ({
  connectionStage,
  connectedDevice,
  selectedModel,
  ecuId,
  telemetry,
  renewState,
  onSelectVendor,
  onSelectMode,
  onReadEcmId,
  onManualHexInputChange,
  onConvertManualHex,
  onClearManualHex,
  onSelectKeylessSpec,
  onRunPreCheck,
  onStartRenew,
  onResetRenewStatus,
  onGoToConnection,
}) => {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const isConnected = connectionStage === EcuConnectionStage.CONNECTED;
  const isPortReady = connectedDevice !== null;
  const modelInfo = HONDA_BIKE_MODELS.find((m) => m.id === selectedModel);
  const family = useMemo(
    () => identifyEcmFamily(ecuId, selectedModel),
    [ecuId, selectedModel],
  );
  const currentModeInfo = ECM_RENEW_MODES.find(
    (m) => m.id === renewState.selectedMode,
  )!;

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-3.5 p-4">
      {/* Confirmation Modal */}
      {showConfirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-5 shadow-xl">
            <h3 className="font-display text-lg font-bold">
              Konfirmasi {currentModeInfo.shortTitle}
            </h3>
            <p className="mt-2 whitespace-pre-line text-sm text-[var(--on-surface-variant)]">
              {`Motor: ${modelInfo?.displayName}\nProtokol: ${
                HONDA_ECU_VENDORS[renewState.selectedVendor].displayName
              }\nOperasi: ${
                currentModeInfo.fullTitle
              }\n\nPastikan kunci kontak ON, mesin dalam keadaan MATI (0 RPM), tegangan aki stabil (>= 11.5V), dan jangan mencabut kabel USB OTG selama proses berlangsung.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConfirmDialog(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-[var(--on-surface-variant)]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmDialog(false);
                  onStartRenew();
                }}
                className="rounded-xl bg-[#E5192D] px-4 py-2 text-sm font-bold text-white"
              >
                Ya, Eksekusi Renew
              </button>
            </div>
          </div>
        </div>
      )}

      {!isPortReady && (
        <div
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--outline)] p-3.5"
          style={{ backgroundColor: 'var(--tertiary-container)' }}
        >
          <div>
            <div className="text-sm font-semibold">Adapter FTDI OTG Belum Terbuka</div>
            <div className="text-xs text-[var(--on-surface-variant)]">
              Hubungkan kabel OTG + FTDI K-Line di tab Koneksi dengan kunci kontak ON
              sebelum eksekusi Renew ECM.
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

      {/* ECM Summary & Safety Pre-Check Card */}
      <div className="rounded-[22px] border border-[var(--outline)] bg-[var(--surface)] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="rounded-xl bg-[#E5192D]/15 p-2.5 text-[#E5192D]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold">Renew ECM Honda PGM-FI</h3>
              <p className="truncate text-xs text-[var(--on-surface-variant)]">
                {modelInfo?.displayName} •{' '}
                {ecuId ?? renewState.detectedPartPrefix ?? 'Siap Scan ID'}
              </p>
            </div>
          </div>
          <span
            className="rounded-full px-2.5 py-1 text-[10px] font-bold"
            style={{
              backgroundColor: isConnected
                ? 'rgba(24, 201, 100, 0.16)'
                : 'rgba(255, 176, 32, 0.16)',
              color: isConnected ? '#18C964' : '#FFB020',
            }}
          >
            {isConnected ? 'ECM SIAP' : isPortReady ? 'PORT SIAP' : 'STANDBY'}
          </span>
        </div>

        {/* Safety Chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          <SafetyChip
            icon={BatteryCharging}
            label={`Aki: ${
              telemetry?.batteryVoltage != null
                ? `${telemetry.batteryVoltage.toFixed(1)}V`
                : 'Min 11.5V'
            }`}
            tint={
              renewState.preCheckBatteryOk === false
                ? '#E5192D'
                : renewState.preCheckBatteryOk === true
                  ? '#18C964'
                  : '#00D4FF'
            }
          />
          <SafetyChip
            icon={Power}
            label={`Mesin: ${
              telemetry?.rpm != null
                ? telemetry.rpm === 0
                  ? 'MATI (0 RPM)'
                  : `${telemetry.rpm} RPM`
                : 'Harus MATI'
            }`}
            tint={
              renewState.preCheckEngineOffOk === false
                ? '#E5192D'
                : renewState.preCheckEngineOffOk === true
                  ? '#18C964'
                  : '#FFB020'
            }
          />
          <SafetyChip
            icon={Wrench}
            label={`Tipe: ${
              renewState.detectedVendorName ??
              HONDA_ECU_VENDORS[family.vendor].displayName
            }`}
            tint="#00D4FF"
          />
        </div>

        {renewState.preCheckMessage && (
          <div className="mt-3 rounded-xl bg-[var(--surface-variant)] px-3 py-2 text-xs">
            {renewState.preCheckMessage}
          </div>
        )}

        <div className="mt-3">
          <button
            type="button"
            disabled={renewState.isRunning || renewState.isPreChecking}
            onClick={onRunPreCheck}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)]/60 text-xs font-semibold"
          >
            <ShieldAlert className="h-4 w-4 text-[var(--secondary)]" />
            {renewState.isPreChecking
              ? 'Memeriksa Kondisi ECM...'
              : 'Cek Keamanan & Identitas ECM (Pre-Check)'}
          </button>
        </div>
      </div>

      {/* Smart Key ID & Keyless Catalog Section */}
      <SmartKeyIdSection
        ecuId={ecuId}
        renewState={renewState}
        onReadEcmId={onReadEcmId}
        onManualHexInputChange={onManualHexInputChange}
        onConvertManualHex={onConvertManualHex}
        onClearManualHex={onClearManualHex}
        onSelectKeylessSpec={onSelectKeylessSpec}
      />

      {/* Vendor & Mode Selection Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h3 className="text-base font-semibold">Protokol & Mode Renew ECM</h3>
        <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
          Pilih vendor ECU dan jenis operasi renew / kalibrasi yang diinginkan.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {Object.values(HondaEcuVendor).map((v) => {
            const active = renewState.selectedVendor === v;
            return (
              <button
                key={v}
                type="button"
                disabled={renewState.isRunning}
                onClick={() => onSelectVendor(v)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: active
                    ? 'var(--secondary)'
                    : 'var(--surface-variant)',
                  color: active ? '#00242E' : 'var(--on-surface)',
                  border: `1px solid ${active ? 'var(--secondary)' : 'var(--outline)'}`,
                }}
              >
                {HONDA_ECU_VENDORS[v].displayName}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {ECM_RENEW_MODES.map((m) => {
            const selected = renewState.selectedMode === m.id;
            return (
              <div
                key={m.id}
                onClick={() => {
                  if (!renewState.isRunning) onSelectMode(m.id);
                }}
                className="cursor-pointer rounded-xl p-3 transition"
                style={{
                  backgroundColor: selected
                    ? 'rgba(229, 25, 45, 0.10)'
                    : 'var(--surface-variant)',
                  border: `${selected ? '1.5px' : '1px'} solid ${
                    selected ? '#E5192D' : 'var(--outline)'
                  }`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{m.fullTitle}</span>
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: selected
                        ? 'rgba(229, 25, 45, 0.2)'
                        : 'var(--surface)',
                      color: selected ? '#E5192D' : 'var(--on-surface-variant)',
                    }}
                  >
                    {m.badgeText}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
                  {m.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Execution & 5-Step Progress Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Eksekusi & Progres Renew</h3>
          {(renewState.lastRenewSuccess !== null || renewState.progress > 0) &&
            !renewState.isRunning && (
              <button
                type="button"
                onClick={onResetRenewStatus}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--secondary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Status
              </button>
            )}
        </div>

        {(renewState.isRunning || renewState.progress > 0) && (
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-variant)]">
            <div
              className="h-full bg-[#E5192D] transition-all duration-300"
              style={{ width: `${Math.round(renewState.progress * 100)}%` }}
            />
          </div>
        )}

        <div className="mt-3 flex flex-col gap-2">
          {renewState.steps.map((step) => {
            const accent =
              step.status === RenewStepStatus.RUNNING
                ? '#00D4FF'
                : step.status === RenewStepStatus.SUCCESS
                  ? '#18C964'
                  : step.status === RenewStepStatus.WARNING
                    ? '#FFB020'
                    : step.status === RenewStepStatus.FAILED
                      ? '#E5192D'
                      : 'var(--on-surface-variant)';

            return (
              <div
                key={step.id}
                className="flex items-start gap-2.5 rounded-xl bg-[var(--surface-variant)]/55 p-2.5"
              >
                <div
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${accent}26` }}
                >
                  {step.status === RenewStepStatus.RUNNING ? (
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#00D4FF] border-t-transparent" />
                  ) : step.status === RenewStepStatus.SUCCESS ? (
                    <CheckCircle2 className="h-4 w-4 text-[#18C964]" />
                  ) : step.status === RenewStepStatus.WARNING ||
                    step.status === RenewStepStatus.FAILED ? (
                    <AlertTriangle className="h-4 w-4" style={{ color: accent }} />
                  ) : (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: accent, opacity: 0.6 }}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold">{step.title}</div>
                  <div className="text-xs text-[var(--on-surface-variant)]">
                    {step.subtitle}
                  </div>
                  {step.commandHex && (
                    <div className="mt-1 font-mono-num text-[11px] text-[#00D4FF]">
                      TX: {step.commandHex}
                    </div>
                  )}
                  {step.responseHex && (
                    <div
                      className="font-mono-num text-[11px]"
                      style={{ color: accent }}
                    >
                      RX: {step.responseHex}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {renewState.lastRenewMessage && (
          <div
            className="mt-3 rounded-xl p-3 text-xs"
            style={{
              backgroundColor: renewState.lastRenewSuccess
                ? 'rgba(24, 201, 100, 0.14)'
                : 'rgba(255, 176, 32, 0.14)',
              border: `1px solid ${
                renewState.lastRenewSuccess
                  ? 'rgba(24, 201, 100, 0.4)'
                  : 'rgba(255, 176, 32, 0.4)'
              }`,
            }}
          >
            <div className="font-semibold">{renewState.lastRenewMessage}</div>
            {renewState.postRenewCountdownSec > 0 && (
              <div className="mt-1 font-mono-num text-[#18C964]">
                Timer Kontak OFF: {renewState.postRenewCountdownSec} detik tersisa...
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={renewState.isRunning || renewState.isPreChecking}
          onClick={() => setShowConfirmDialog(true)}
          className="mt-3.5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E5192D] px-4 text-sm font-bold text-white disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {renewState.isRunning
            ? 'Menjalankan Renew ECM...'
            : `Mulai ${currentModeInfo.shortTitle}`}
        </button>
      </div>

      {/* Technical Guide */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h4 className="text-sm font-semibold">Panduan Teknis Renew ECM Honda</h4>
        <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[var(--on-surface-variant)]">
          {`• Renew ECM (Virgin): Mengembalikan status EEPROM pairing Smart Key & learning ECM agar ECM bekas dapat dipasangkan ke unit SCU/motor lain.\n• Reset Pabrik: Cocok setelah penggantian injektor, sensor O2, atau kondisi motor brebet akibat koreksi bahan bakar (fuel trim) menumpuk.\n• Reset TPS & IACV: Wajib dilakukan setelah membersihkan throttle body atau menyetel baut idle agar bukaan gas 0% terbaca presisi.`}
        </p>
      </div>
    </div>
  );
};

const SafetyChip: React.FC<{
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  tint: string;
}> = ({ icon: Icon, label, tint }) => (
  <div
    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium"
    style={{ backgroundColor: `${tint}24` }}
  >
    <Icon className="h-3.5 w-3.5" style={{ color: tint }} />
    <span>{label}</span>
  </div>
);
