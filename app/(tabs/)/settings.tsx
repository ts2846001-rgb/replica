'use client';

import { View, Text, FlatList, Switch, Pressable } from 'react-native';
import { useEffect, useState } from 'react';
import { useSettingsStore, useSettings, useSettingsActions } from '@/stores';
import { Card, Button, Badge, Icons, ProgressBar, Input } from '@/components/primitives';
import { Sheet, ConfirmSheet } from '@/components/primitives';
import { EmptyState } from '@/components/ui/EmptyState';

const QUALITY_OPTIONS = [
  { value: 'normal' as const, label: 'Normal', description: '~96 kbps • Smallest files' },
  { value: 'high' as const, label: 'High', description: '~160 kbps • Balanced (recommended)' },
  { value: 'very_high' as const, label: 'Very High', description: '~320 kbps • Best quality, largest files' },
];

export default function SettingsScreen() {
  const {
    downloadQuality,
    wifiOnly,
    cacheLimitMb,
    autoRemovePlayed,
    licenseStatus,
    licenseExpiresAt,
    daysRemaining,
    storageBreakdown,
    isLoading,
    isCalculatingStorage,
  } = useSettings();
  const { loadSettings, setDownloadQuality, setWifiOnly, setCacheLimit, setAutoRemovePlayed, checkLicense, renewLicense, calculateStorage, removeAllDownloads, resetAll, formatBytes } = useSettingsActions();

  const [showQualitySheet, setShowQualitySheet] = useState(false);
  const [showCacheLimitSheet, setShowCacheLimitSheet] = useState(false);
  const [showRemoveAllConfirm, setShowRemoveAllConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [cacheLimitInput, setCacheLimitInput] = useState('');

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleQualitySelect = (quality: typeof downloadQuality) => {
    setDownloadQuality(quality);
    setShowQualitySheet(false);
  };

  const handleCacheLimitSave = () => {
    const mb = cacheLimitInput ? parseInt(cacheLimitInput, 10) : null;
    if (mb && mb > 0) {
      setCacheLimit(mb);
    } else {
      setCacheLimit(null);
    }
    setCacheLimitInput('');
    setShowCacheLimitSheet(false);
  };

  const handleRemoveAll = async () => {
    await removeAllDownloads();
    setShowRemoveAllConfirm(false);
  };

  const handleReset = async () => {
    await resetAll();
    setShowResetConfirm(false);
  };

  if (isLoading) {
    return (
      <View style="flex-1 p-4">
        <Text style="text-display-md mb-6">Settings</Text>
        <View style="gap-4">
          {Array(5).fill(0).map((_, i) => <EmptyState key={i} style={{ height: 100 }} />)}
        </View>
      </View>
    );
  }

  return (
    <View style="flex-1 bg-bg-primary">
      <FlatList
        data={[
          { id: 'license', title: 'Offline License', render: renderLicenseSection },
          { id: 'downloads', title: 'Downloads', render: renderDownloadsSection },
          { id: 'storage', title: 'Storage', render: renderStorageSection },
          { id: 'advanced', title: 'Advanced', render: renderAdvancedSection },
        ]}
        renderItem={({ item }) => (
          <View style="mb-6">
            <Text style="text-title-md text-text-secondary px-4 mb-3 uppercase tracking-wide">{item.title}</Text>
            {item.render()}
          </View>
        )}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style="px-4 py-4">
            <Text style="text-display-md">Settings</Text>
          </View>
        }
        ListFooterComponent={<View style="h-24" />}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadSettings} colors={['var(--color-accent-primary)']} />
        }
      />

      {/* Quality Sheet */}
      <Sheet
        isOpen={showQualitySheet}
        onClose={() => setShowQualitySheet(false)}
        title="Download Quality"
        size="md"
      >
        <View style="gap-2">
          {QUALITY_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => handleQualitySelect(option.value)}
              style={[
                'flex-row items-center justify-between p-4 rounded-lg',
                'active:bg-surface-hover',
                downloadQuality === option.value && 'bg-accent-subtle',
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: downloadQuality === option.value }}
            >
              <View style="flex-1">
                <Text style="text-body-lg text-text-primary">{option.label}</Text>
                <Text style="text-body-sm text-text-secondary mt-1">{option.description}</Text>
              </View>
              {downloadQuality === option.value && <Icons.CheckCircle size="lg" color="var(--color-accent-primary)" />}
            </Pressable>
          ))}
        </View>
      </Sheet>

      {/* Cache Limit Sheet */}
      <Sheet
        isOpen={showCacheLimitSheet}
        onClose={() => setShowCacheLimitSheet(false)}
        title="Cache Limit"
        size="sm"
      >
        <View style="gap-4">
          <View>
            <Text style="text-body-md text-text-secondary mb-2">Set maximum cache size (MB)</Text>
            <Text style="text-body-sm text-text-tertiary">Leave empty for unlimited. Current: {cacheLimitMb ? `${cacheLimitMb} MB` : 'Unlimited'}</Text>
          </View>
          <View style="flex-row items-center gap-3">
            <Input
              value={cacheLimitInput}
              onChangeText={setCacheLimitInput}
              placeholder="e.g., 500"
              type="number"
              style="flex-1"
            />
            <Text style="text-body-md text-text-secondary">MB</Text>
          </View>
          <View style="flex-row justify-end gap-3 pt-2">
            <Button variant="ghost" onPress={() => setShowCacheLimitSheet(false)}>Cancel</Button>
            <Button variant="primary" onPress={handleCacheLimitSave}>Save</Button>
          </View>
        </View>
      </Sheet>

      {/* Remove All Confirm */}
      <ConfirmSheet
        isOpen={showRemoveAllConfirm}
        onClose={() => setShowRemoveAllConfirm(false)}
        onConfirm={handleRemoveAll}
        title="Remove All Downloads"
        message="This will delete all downloaded music files from your device. This action cannot be undone."
        confirmLabel="Remove All"
        variant="danger"
      />

      {/* Reset Confirm */}
      <ConfirmSheet
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={handleReset}
        title="Reset App"
        message="This will delete ALL data including downloads, settings, and license. This action cannot be undone."
        confirmLabel="Reset App"
        variant="danger"
      />
    </View>
  );
}

function renderLicenseSection() {
  const { licenseStatus, daysRemaining, licenseExpiresAt } = useSettings();
  const { checkLicense, renewLicense } = useSettingsActions();

  const statusColors = {
    valid: 'success',
    expiring: 'warning',
    expired: 'danger',
  } as const;

  const statusLabels = {
    valid: 'Valid',
    expiring: 'Expiring Soon',
    expired: 'Expired',
  } as const;

  return (
    <Card variant="elevated" style="overflow-hidden">
      <View style="p-4 flex-row items-center justify-between">
        <View style="flex-row items-center gap-3">
          <View style="w-12 h-12 rounded-full bg-accent-subtle items-center justify-center">
            <Icons.Shield size="lg" color="var(--color-accent-primary)" />
          </View>
          <View>
            <Text style="text-headline-sm text-text-primary">Offline License</Text>
            <Text style="text-body-sm text-text-secondary">Listen offline for 30 days</Text>
          </View>
        </View>
        <View style="flex-row items-center gap-3">
          <Badge variant={statusColors[licenseStatus]} size="md">
            {statusLabels[licenseStatus]}
          </Badge>
          <Button variant="ghost" size="sm" onPress={checkLicense}>
            Check
          </Button>
        </View>
      </View>

      {licenseStatus !== 'valid' && (
        <View style="px-4 pb-4 border-t border-border-divider">
          <Text style="text-body-md text-text-secondary mb-2">
            {licenseStatus === 'expired'
              ? 'Your offline license has expired. Connect to internet and tap "Renew" to continue listening offline.'
              : `Your license expires in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}. Go online to renew.`}
          </Text>
          <Button variant="primary" onPress={renewLicense} fullWidth>
            {licenseStatus === 'expired' ? 'Renew License' : 'Renew Now'}
          </Button>
        </View>
      )}

      {licenseStatus === 'valid' && (
        <View style="px-4 py-3 border-t border-border-divider">
          <View style="flex-row justify-between items-center">
            <Text style="text-body-md text-text-secondary">Expires in {daysRemaining} days</Text>
            <Text style="text-mono-md text-text-tertiary">
              {new Date(licenseExpiresAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      )}
    </Card>
  );
}

function renderDownloadsSection() {
  const { downloadQuality, wifiOnly, autoRemovePlayed } = useSettings();
  const { setDownloadQuality, setWifiOnly, setAutoRemovePlayed } = useSettingsActions();
  const [showQualitySheet, setShowQualitySheet] = useState(false);

  return (
    <View style="gap-3">
      <Card variant="outlined">
        <View style="p-4 flex-row items-center justify-between">
          <View style="flex-1">
            <Text style="text-headline-sm text-text-primary">Download Quality</Text>
            <Text style="text-body-sm text-text-secondary mt-1">{QUALITY_OPTIONS.find(q => q.value === downloadQuality)?.description}</Text>
          </View>
          <Pressable onPress={() => setShowQualitySheet(true)} style="flex-row items-center gap-2">
            <Text style="text-body-md text-accent-primary">{QUALITY_OPTIONS.find(q => q.value === downloadQuality)?.label}</Text>
            <Icons.ChevronRight size="sm" color="var(--color-icon-tertiary)" />
          </Pressable>
        </View>
      </Card>

      <Card variant="outlined">
        <View style="p-4 flex-row items-center justify-between">
          <View style="flex-1">
            <Text style="text-headline-sm text-text-primary">Download on Wi-Fi Only</Text>
            <Text style="text-body-sm text-text-secondary mt-1">Prevent downloads on cellular data</Text>
          </View>
          <Switch
            value={wifiOnly}
            onValueChange={setWifiOnly}
            trackColor={{ false: 'var(--color-border-primary)', true: 'var(--color-accent-primary)' }}
            thumbColor={wifiOnly ? 'var(--color-onAccent)' : 'var(--color-icon-tertiary)'}
          />
        </View>
      </Card>

      <Card variant="outlined">
        <View style="p-4 flex-row items-center justify-between">
          <View style="flex-1">
            <Text style="text-headline-sm text-text-primary">Auto-Remove Played Episodes</Text>
            <Text style="text-body-sm text-text-secondary mt-1">Delete podcast episodes after listening</Text>
          </View>
          <Switch
            value={autoRemovePlayed}
            onValueChange={setAutoRemovePlayed}
            trackColor={{ false: 'var(--color-border-primary)', true: 'var(--color-accent-primary)' }}
            thumbColor={autoRemovePlayed ? 'var(--color-onAccent)' : 'var(--color-icon-tertiary)'}
          />
        </View>
      </Card>

      {/* Quality Sheet */}
      <Sheet
        isOpen={showQualitySheet}
        onClose={() => setShowQualitySheet(false)}
        title="Download Quality"
        size="md"
      >
        <View style="gap-2">
          {QUALITY_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => {
                setDownloadQuality(option.value);
                setShowQualitySheet(false);
              }}
              style={[
                'flex-row items-center justify-between p-4 rounded-lg',
                'active:bg-surface-hover',
                downloadQuality === option.value && 'bg-accent-subtle',
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: downloadQuality === option.value }}
            >
              <View style="flex-1">
                <Text style="text-body-lg text-text-primary">{option.label}</Text>
                <Text style="text-body-sm text-text-secondary mt-1">{option.description}</Text>
              </View>
              {downloadQuality === option.value && <Icons.CheckCircle size="lg" color="var(--color-accent-primary)" />}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </View>
  );
}

function renderStorageSection() {
  const { storageBreakdown, isCalculatingStorage } = useSettings();
  const { calculateStorage, removeAllDownloads, formatBytes } = useSettingsActions();
  const [showRemoveAllConfirm, setShowRemoveAllConfirm] = useState(false);

  const handleRemoveAll = async () => {
    await removeAllDownloads();
    setShowRemoveAllConfirm(false);
  };

  if (isCalculatingStorage) {
    return (
      <Card variant="outlined">
        <View style="p-4 flex-row items-center gap-3">
          <Icons.Loader size="lg" color="var(--color-accent-primary)" />
          <Text style="text-body-md text-text-secondary">Calculating storage...</Text>
        </View>
      </Card>
    );
  }

  if (!storageBreakdown) {
    return (
      <Card variant="outlined">
        <View style="p-4 flex-row items-center justify-between">
          <View>
            <Text style="text-headline-sm text-text-primary">Storage</Text>
            <Text style="text-body-sm text-text-secondary mt-1">Tap to calculate usage</Text>
          </View>
          <Button variant="primary" size="sm" onPress={calculateStorage}>
            Calculate
          </Button>
        </View>
      </Card>
    );
  }

  const { downloadsBytes, cacheBytes, otherBytes, freeBytes, bySet } = storageBreakdown;
  const totalUsed = downloadsBytes + cacheBytes + otherBytes;
  const totalSpace = totalUsed + freeBytes;

  return (
    <View style="gap-3">
      <Card variant="outlined">
        <View style="p-4">
          <View style="flex-row justify-between items-center mb-4">
            <Text style="text-headline-sm text-text-primary">Storage Breakdown</Text>
            <Button variant="ghost" size="sm" onPress={calculateStorage}>
              <Icons.RefreshCw size="sm" /> Refresh
            </Button>
          </View>

          {/* Visual bar */}
          <View style="h-6 bg-surface-tertiary rounded-progress overflow-hidden mb-4">
            <View
              style={[
                'h-full flex-row',
                { width: `${(totalUsed / totalSpace) * 100}%` },
              ]}
            >
              <View style={[{ backgroundColor: 'var(--color-accent-primary)', width: `${(downloadsBytes / totalUsed) * 100}%` }]} />
              <View style={[{ backgroundColor: 'var(--color-warning-primary)', width: `${(cacheBytes / totalUsed) * 100}%` }]} />
              <View style={[{ backgroundColor: 'var(--color-neutral-600)', width: `${(otherBytes / totalUsed) * 100}%` }]} />
            </View>
          </View>

          {/* Legend */}
          <View style="flex-row flex-wrap gap-4">
            <LegendItem color="var(--color-accent-primary)" label="Downloads" value={formatBytes(downloadsBytes)} />
            <LegendItem color="var(--color-warning-primary)" label="Cache" value={formatBytes(cacheBytes)} />
            <LegendItem color="var(--color-neutral-600)" label="Other" value={formatBytes(otherBytes)} />
            <LegendItem color="var(--color-success-primary)" label="Free" value={formatBytes(freeBytes)} />
          </View>

          {/* By set */}
          {bySet.length > 0 && (
            <View style="mt-4 border-t border-border-divider pt-4">
              <Text style="text-title-md text-text-secondary mb-3">By Download Set</Text>
              <FlatList
                data={bySet}
                renderItem={({ item }) => (
                  <View key={item.id} style="flex-row justify-between items-center py-2">
                    <View style="flex-row items-center gap-3">
                      <Text style="text-body-md text-text-primary truncate max-w-[200px]">{item.name}</Text>
                      <Badge variant="outline" size="xs">{item.type}</Badge>
                    </View>
                    <Text style="text-mono-md text-text-secondary">{formatBytes(item.sizeBytes)}</Text>
                  </View>
                )}
                keyExtractor={(item) => item.id}
                nestedScrollEnabled={false}
              />
            </View>
          )}
        </View>
      </Card>

      <Card variant="outlined">
        <View style="p-4 flex-row items-center justify-between">
          <View>
            <Text style="text-headline-sm text-text-primary">Remove All Downloads</Text>
            <Text style="text-body-sm text-text-secondary mt-1">Free up {formatBytes(downloadsBytes)} of space</Text>
          </View>
          <Button variant="danger" size="sm" onPress={() => setShowRemoveAllConfirm(true)}>
            Remove All
          </Button>
        </View>
      </Card>

      <ConfirmSheet
        isOpen={showRemoveAllConfirm}
        onClose={() => setShowRemoveAllConfirm(false)}
        onConfirm={handleRemoveAll}
        title="Remove All Downloads"
        message="This will delete all downloaded music files from your device. This action cannot be undone."
        confirmLabel="Remove All"
        variant="danger"
      />
    </View>
  );
}

function LegendItem({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style="flex-row items-center gap-2">
      <View style="w-3 h-3 rounded-full" backgroundColor={color} />
      <Text style="text-body-sm text-text-secondary">{label}</Text>
      <Text style="text-mono-sm text-text-tertiary">{value}</Text>
    </View>
  );
}

function renderAdvancedSection() {
  const { resetAll } = useSettingsActions();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  return (
    <View style="gap-3">
      <Card variant="outlined">
        <View style="p-4 flex-row items-center justify-between">
          <View>
            <Text style="text-headline-sm text-text-primary">Reset App</Text>
            <Text style="text-body-sm text-text-secondary mt-1">Delete all data and start fresh</Text>
          </View>
          <Button variant="danger" size="sm" onPress={() => setShowResetConfirm(true)}>
            Reset
          </Button>
        </View>
      </Card>

      <Card variant="outlined">
        <View style="p-4 flex-row items-center justify-between">
          <View>
            <Text style="text-headline-sm text-text-primary">Version</Text>
            <Text style="text-body-sm text-text-secondary mt-1">1.0.0 (Build 1)</Text>
          </View>
          <Text style="text-mono-sm text-text-tertiary">Debug</Text>
        </View>
      </Card>

      <ConfirmSheet
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={async () => { await resetAll(); setShowResetConfirm(false); }}
        title="Reset App"
        message="This will delete ALL data including downloads, settings, and license. This action cannot be undone."
        confirmLabel="Reset App"
        variant="danger"
      />
    </View>
  );
}