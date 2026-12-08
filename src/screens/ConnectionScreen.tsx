import React from 'react';
import {
  Cable,
  CheckCircle2,
  Cpu,
  Info,
  Link2Off,
  Power,
  RefreshCw,
  ShieldCheck,
  Usb,
} from 'lucide-react';
import { StatusBadgePill } from '../components/TelemetryGauges';
import {
  EcuConnectionStage,
  HONDA_BIKE_MODELS,
  HondaBikeModelId,
  UsbDeviceSummary,
} from '../protocol/models';

interface ConnectionScreenProps {
  webSerialSupported: boolean;
  attachedDevices: UsbDeviceSummary[];
  selectedDevice: UsbDeviceSummary | null;
  connectedDevice: UsbDeviceSummary | null;
  selectedModel: HondaBikeModelId;
  selectedBaudRate: number;
  connectionStage: EcuConnectionStage;
  ecuId: string | null;
  statusBanner: string | null;
  isBusy: boolean;
  isLivePolling: boolean;
  onScanUsb: () => void;
  onSelectDevice: (device: UsbDeviceSummary) => void;
  onRequestPermission: (device: UsbDeviceSummary) => void;
  onSelectModel: (model: HondaBikeModelId) => void;
  onSelectBaudRate: (baud: number) => void;
  onConnectEcu: () => void;
  onDisconnectEcu: () => void;
}

export const ConnectionScreen: React.FC<ConnectionScreenProps> = ({
  webSerialSupported,
  attachedDevices,
  selectedDevice,
  selectedModel,
  selectedBaudRate,
  connectionStage,
  ecuId,
  statusBanner,
  isBusy,
  isLivePolling,
  onScanUsb,
  onSelectDevice,
  onRequestPermission,
  onSelectModel,
  onSelectBaudRate,
  onConnectEcu,
  onDisconnectEcu,
}) => {
  const isPortOpen =
    connectionStage !== EcuConnectionStage.DISCONNECTED &&
    connectionStage !== EcuConnectionStage.USB_READY;

  const handshakeSteps = [
    { label: '1. Port', active: connectionStage >= EcuConnectionStage.FTDI_OPENED },
    { label: `2. ${selectedBaudRate}`, active: connectionStage >= EcuConnectionStage.FTDI_OPENED },
    { label: '3. Wakeup', active: connectionStage >= EcuConnectionStage.FAST_INIT_WAKEUP },
    { label: '4. ECM', active: connectionStage === EcuConnectionStage.CONNECTED },
  ];

  const pinouts = [
    {
      pin: 'Pin 1',
      color: '#22C55E',
      wire: 'Hijau (GND)',
      mapping: 'Massa Aki -> GND FTDI & IC K-Line',
    },
    {
      pin: 'Pin 2',
      color: '#F97316',
      wire: 'Oranye / Putih (K-Line)',
      mapping: 'Data 10400 bps -> Pin K-Line -> TX & RX FTDI',
    },
    {
      pin: 'Pin 3',
      color: '#E5192D',
      wire: 'Hitam / Coklat (+12V)',
      mapping: 'Tegangan Kontak ON -> VBAT Transceiver',
    },
    {
      pin: 'Pin 4',
      color: '#94A3B8',
      wire: 'Coklat / Kuning (SCS)',
      mapping: 'Tidak disambung (khusus jumper manual)',
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4 p-4">
      {/* Hero Banner */}
      <div className="relative h-[180px] w-full overflow-hidden rounded-[22px] border border-[var(--outline)] bg-[var(--surface)]">
        <img
          src="/assets/img_honda_dlc_hero.jpg"
          alt="Ilustrasi skema konektor diagnosa DLC 4-pin Honda ke adapter FTDI USB OTG"
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(13,15,20,0.28), rgba(13,15,20,0.92))',
          }}
        />
        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-lg bg-[var(--primary-container)]/90 px-2.5 py-1 font-mono-num text-[10px] font-semibold tracking-wider text-[var(--on-primary-container)]">
              PGM-FI K-LINE
            </span>
            <StatusBadgePill stage={connectionStage} isPolling={isLivePolling} />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#F2F5FA]">
              Basuni Scen OTG
            </h2>
            <p className="mt-0.5 text-xs text-[#00D4FF]">
              {ecuId
                ? `ECM: ${ecuId}`
                : `Komunikasi FTDI USB Serial • ISO 9141 (${selectedBaudRate} bps)`}
            </p>
          </div>
        </div>
      </div>

      {/* USB OTG & FTDI Adapter Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Usb className="h-5 w-5 text-[var(--secondary)]" />
            <div>
              <h3 className="text-base font-semibold">Perangkat USB OTG & FTDI</h3>
              <p
                className="text-xs"
                style={{ color: webSerialSupported ? '#18C964' : '#FFB020' }}
              >
                {webSerialSupported
                  ? 'Web Serial FTDI + Simulator ECM Aktif'
                  : 'Mode Simulator ECM Honda Aktif (Browser)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onScanUsb}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] px-3.5 text-xs font-semibold hover:brightness-110"
          >
            <RefreshCw className="h-4 w-4" />
            Pindai
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {attachedDevices.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-[var(--surface-variant)]/65 p-3.5 text-xs text-[var(--on-surface-variant)]">
              <Cable className="h-5 w-5 shrink-0" />
              <span>
                Belum ada adapter FTDI terdeteksi. Hubungkan kabel USB OTG dan modul
                FT232R/FT231X.
              </span>
            </div>
          ) : (
            attachedDevices.map((device) => {
              const isSelected = selectedDevice?.deviceId === device.deviceId;
              return (
                <div
                  key={device.deviceId}
                  onClick={() => onSelectDevice(device)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 transition"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--secondary-container)'
                      : 'var(--surface-variant)',
                    border: `1.5px solid ${isSelected ? '#00D4FF' : 'var(--outline)'}`,
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 shrink-0 text-[var(--secondary)]" />
                      <span className="truncate text-sm font-semibold">
                        {device.productName}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono-num text-xs text-[var(--on-surface-variant)]">
                      {device.chipLabel} • VID {device.vendorIdHex} / PID{' '}
                      {device.productIdHex}
                    </p>
                  </div>
                  {device.hasPermission ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#18C964]/15 px-2.5 py-1 text-xs font-semibold text-[#18C964]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Siap
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequestPermission(device);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Beri Izin USB
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bike Model & Baud Rate Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h3 className="text-base font-semibold">Tipe Motor Honda & Baud Rate</h3>
        <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
          Pilih profil motor Honda PGM-FI untuk menyesuaikan tabel sensor K-Line (0x11 / 0x17).
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {HONDA_BIKE_MODELS.map((model) => {
            const active = selectedModel === model.id;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => onSelectModel(model.id)}
                className="flex flex-col items-start rounded-xl p-3 text-left transition"
                style={{
                  backgroundColor: active
                    ? 'rgba(229, 25, 45, 0.12)'
                    : 'var(--surface-variant)',
                  border: `1.5px solid ${active ? '#E5192D' : 'var(--outline)'}`,
                }}
              >
                <span className="text-sm font-semibold">{model.displayName}</span>
                <span className="mt-0.5 text-[11px] text-[var(--on-surface-variant)]">
                  {model.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--on-surface-variant)]">
            Baud Rate K-Line:
          </span>
          {[10400, 9600, 19200].map((baud) => {
            const active = selectedBaudRate === baud;
            return (
              <button
                key={baud}
                type="button"
                onClick={() => onSelectBaudRate(baud)}
                className="rounded-lg px-3 py-1.5 font-mono-num text-xs font-semibold transition"
                style={{
                  backgroundColor: active
                    ? 'var(--secondary)'
                    : 'var(--surface-variant)',
                  color: active ? '#00242E' : 'var(--on-surface)',
                  border: `1px solid ${active ? 'var(--secondary)' : 'var(--outline)'}`,
                }}
              >
                {baud} bps
              </button>
            );
          })}
        </div>
      </div>

      {/* Fast-Init Handshake Control Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h3 className="text-base font-semibold">Handshake Fast-Init ECU</h3>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {handshakeSteps.map((step) => (
            <div
              key={step.label}
              className="flex items-center justify-center rounded-lg py-2 font-mono-num text-[11px] font-bold"
              style={{
                backgroundColor: step.active
                  ? 'rgba(24, 201, 100, 0.16)'
                  : 'var(--surface-variant)',
                color: step.active ? '#18C964' : 'var(--on-surface-variant)',
                border: `1px solid ${
                  step.active ? 'rgba(24, 201, 100, 0.35)' : 'var(--outline)'
                }`,
              }}
            >
              {step.label}
            </div>
          ))}
        </div>

        {statusBanner && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--surface-variant)] p-2.5 text-xs">
            <Info className="h-4 w-4 shrink-0 text-[var(--secondary)]" />
            <span>{statusBanner}</span>
          </div>
        )}

        <div className="mt-3.5">
          {isPortOpen ? (
            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={onConnectEcu}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-bold text-white disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${isBusy ? 'animate-spin' : ''}`} />
                Ulang Fast-Init
              </button>
              <button
                type="button"
                onClick={onDisconnectEcu}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-variant)] px-4 text-sm font-semibold"
              >
                <Link2Off className="h-4 w-4" />
                Putuskan
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={onConnectEcu}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-bold text-white shadow-sm disabled:opacity-60"
            >
              <Power className="h-4 w-4" />
              {isBusy ? 'Menghubungkan ECU...' : 'Hubungkan ECU (Fast-Init)'}
            </button>
          )}
        </div>
      </div>

      {/* Pinout Guide Card */}
      <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-4">
        <h3 className="text-base font-semibold">Skema Pinout DLC 4-Pin Honda -&gt; FTDI</h3>
        <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
          Gunakan rangkaian transceiver K-Line (L9637D / LM393 / dual transistor) antara
          TX/RX FTDI (5V) dan pin K-Line motor (12V).
        </p>
        <div className="mt-3 flex flex-col gap-2">
          {pinouts.map((p) => (
            <div
              key={p.pin}
              className="flex items-center gap-2.5 rounded-xl bg-[var(--surface-variant)]/55 p-2.5"
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              <span className="w-12 shrink-0 font-mono-num text-xs font-medium">
                {p.pin}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold">{p.wire}</div>
                <div className="text-xs text-[var(--on-surface-variant)]">{p.mapping}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
