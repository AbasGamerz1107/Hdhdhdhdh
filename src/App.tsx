import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  Cable,
  Moon,
  Sparkles,
  Sun,
  Terminal,
} from 'lucide-react';
import { StatusBadgePill } from './components/TelemetryGauges';
import { ConnectionScreen } from './screens/ConnectionScreen';
import { DtcScreen } from './screens/DtcScreen';
import { LiveDataScreen } from './screens/LiveDataScreen';
import { RenewEcmScreen } from './screens/RenewEcmScreen';
import { TerminalHistoryScreen } from './screens/TerminalHistoryScreen';
import { useHondaScanner } from './state/useHondaScanner';

type ScannerRoute = 'connection' | 'live_data' | 'dtc' | 'renew_ecm' | 'terminal';

const NAV_ITEMS: Array<{
  route: ScannerRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: 'connection', label: 'Koneksi', icon: Cable },
  { route: 'live_data', label: 'Live Data', icon: Activity },
  { route: 'dtc', label: 'Kode DTC', icon: AlertCircle },
  { route: 'renew_ecm', label: 'Renew ECM', icon: Sparkles },
  { route: 'terminal', label: 'Monitor', icon: Terminal },
];

export default function App() {
  const [route, setRoute] = useState<ScannerRoute>('connection');
  const [darkTheme, setDarkTheme] = useState(true);
  const { state, actions } = useHondaScanner();

  return (
    <div
      className={`flex min-h-screen flex-col bg-[var(--bg)] text-[var(--on-surface)] transition-colors ${
        darkTheme ? '' : 'theme-light'
      }`}
    >
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--outline)]/70 bg-[var(--bg)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/app_icon_badge.png"
              alt="Basuni Scen OTG"
              className="h-8 w-8 rounded-lg object-cover"
            />
            <h1 className="font-display text-lg font-bold tracking-tight">
              Basuni Scen OTG
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadgePill
              stage={state.connectionStage}
              isPolling={state.isLivePolling}
            />
            <button
              type="button"
              onClick={() => setDarkTheme((prev) => !prev)}
              aria-label={darkTheme ? 'Mode Terang' : 'Mode Gelap'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--outline)] bg-[var(--surface)] text-[var(--on-surface)] hover:bg-[var(--surface-variant)]"
            >
              {darkTheme ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content + Desktop NavigationRail */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 pb-20 md:pb-4">
        <aside className="hidden w-24 shrink-0 flex-col gap-2 border-r border-[var(--outline)]/70 bg-[var(--surface)] px-2 py-4 md:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const selected = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setRoute(item.route)}
                className="flex flex-col items-center gap-1 rounded-xl px-2 py-3 text-[11px] font-semibold transition"
                style={{
                  backgroundColor: selected
                    ? 'var(--primary-container)'
                    : 'transparent',
                  color: selected
                    ? 'var(--on-primary-container)'
                    : 'var(--on-surface-variant)',
                }}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="min-w-0 flex-1">
          {route === 'connection' && (
            <ConnectionScreen
              webSerialSupported={state.webSerialSupported}
              attachedDevices={state.attachedDevices}
              selectedDevice={state.selectedDevice}
              connectedDevice={state.connectedDevice}
              selectedModel={state.selectedModel}
              selectedBaudRate={state.selectedBaudRate}
              connectionStage={state.connectionStage}
              ecuId={state.ecuId}
              statusBanner={state.statusBanner}
              isBusy={state.isBusy}
              isLivePolling={state.isLivePolling}
              onScanUsb={actions.scanUsbDevices}
              onSelectDevice={actions.selectDevice}
              onRequestPermission={actions.requestUsbPermission}
              onSelectModel={actions.selectBikeModel}
              onSelectBaudRate={actions.selectBaudRate}
              onConnectEcu={actions.connectEcu}
              onDisconnectEcu={actions.disconnectEcu}
            />
          )}

          {route === 'live_data' && (
            <LiveDataScreen
              connectionStage={state.connectionStage}
              isLivePolling={state.isLivePolling}
              pollingIntervalMs={state.pollingIntervalMs}
              telemetry={state.telemetry}
              rpmHistory={state.rpmHistory}
              tpsHistory={state.tpsHistory}
              simThrottlePercent={state.simThrottlePercent}
              onSimThrottleChange={actions.setSimThrottlePercent}
              onTogglePolling={actions.toggleLivePolling}
              onSelectPollingInterval={actions.setPollingIntervalMs}
              onSaveSnapshot={actions.saveCurrentSnapshot}
              onGoToConnection={() => setRoute('connection')}
            />
          )}

          {route === 'dtc' && (
            <DtcScreen
              activeDtcs={state.activeDtcs}
              storedDtcs={state.storedDtcs}
              dtcSearchQuery={state.dtcSearchQuery}
              dtcCatalog={state.dtcCatalog}
              isBusy={state.isBusy}
              onReadDtc={actions.readDtcs}
              onClearDtc={actions.clearDtcs}
              onSearchChange={actions.setDtcSearchQuery}
            />
          )}

          {route === 'renew_ecm' && (
            <RenewEcmScreen
              connectionStage={state.connectionStage}
              connectedDevice={state.connectedDevice}
              selectedModel={state.selectedModel}
              ecuId={state.ecuId}
              telemetry={state.telemetry}
              renewState={state.ecmRenew}
              onSelectVendor={actions.selectRenewVendor}
              onSelectMode={actions.selectRenewMode}
              onReadEcmId={actions.readEcmIdInRenewMenu}
              onManualHexInputChange={actions.updateManualHexInput}
              onConvertManualHex={actions.convertManualHexToKeyTag9}
              onClearManualHex={actions.clearManualHexConversion}
              onSelectKeylessSpec={actions.selectKeylessSpec}
              onRunPreCheck={actions.runRenewPreCheck}
              onStartRenew={actions.startEcmRenew}
              onResetRenewStatus={actions.resetRenewStatus}
              onGoToConnection={() => setRoute('connection')}
            />
          )}

          {route === 'terminal' && (
            <TerminalHistoryScreen
              hexLogs={state.hexLogs}
              savedSnapshots={state.savedSnapshots}
              onSendCustomHex={actions.sendCustomHex}
              onSendQuickCommand={actions.sendQuickCommand}
              onClearHexLogs={actions.clearHexLogs}
              onDeleteSnapshot={actions.deleteSnapshot}
              onClearSnapshots={actions.clearAllSnapshots}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom NavigationBar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[var(--outline)] bg-[var(--surface)] md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const selected = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => setRoute(item.route)}
              className="flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold"
              style={{
                color: selected ? 'var(--primary)' : 'var(--on-surface-variant)',
              }}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
