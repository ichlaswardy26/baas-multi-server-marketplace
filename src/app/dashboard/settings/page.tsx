"use client";

import { useEffect, useState } from "react";

interface Setting {
  id: number;
  key: string;
  value: string;
  description: string | null;
}

// Default settings with descriptions
const defaultSettings = [
  { key: "command_prefix", value: "!", description: "Bot command prefix" },
  { key: "welcome_message", value: "Welcome to the marketplace! Use !products to browse.", description: "Welcome message for new users" },
  { key: "payment_instructions", value: "Please send payment to: example@paypal.com", description: "Payment instructions for manual payments" },
  { key: "order_channel", value: "", description: "Discord channel for order notifications" },
  { key: "log_level", value: "info", description: "Logging level (debug, info, warn, error)" },
  { key: "max_order_amount", value: "1000", description: "Maximum order amount allowed" },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/dashboard/settings");
      const data = await response.json();
      
      // Merge with defaults for any missing settings
      const existingKeys = new Set(data.settings?.map((s: Setting) => s.key) || []);
      const merged = [...(data.settings || [])];
      
      defaultSettings.forEach((defaultSetting) => {
        if (!existingKeys.has(defaultSetting.key)) {
          merged.push({
            id: 0,
            key: defaultSetting.key,
            value: defaultSetting.value,
            description: defaultSetting.description,
          });
        }
      });
      
      setSettings(merged);
    } catch (error) {
      console.error("Error fetching settings:", error);
      setSettings(defaultSettings.map((s, i) => ({ ...s, id: i + 1 })));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key: string, value: string) => {
    setSettings(settings.map((s) => 
      s.key === key ? { ...s, value } : s
    ));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/dashboard/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });

      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (error) {
      console.error("Error saving settings:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading settings...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white">Bot Settings</h1>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {saved && (
        <div className="mb-4 p-3 bg-green-500/20 border border-green-500 rounded text-green-500">
          Settings saved successfully!
        </div>
      )}

      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">General Configuration</h2>
          <p className="text-sm text-gray-400 mt-1">
            Configure how the bot behaves in your Discord server
          </p>
        </div>

        <div className="p-6 space-y-6">
          {settings.map((setting) => (
            <div key={setting.key}>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                {setting.key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
              </label>
              {setting.key === "welcome_message" || setting.key === "payment_instructions" ? (
                <textarea
                  value={setting.value}
                  onChange={(e) => handleChange(setting.key, e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
              ) : (
                <input
                  type="text"
                  value={setting.value}
                  onChange={(e) => handleChange(setting.key, e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
              )}
              {setting.description && (
                <p className="mt-1 text-xs text-gray-500">{setting.description}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bot Info */}
      <div className="mt-6 bg-gray-800 rounded-lg border border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Bot Information</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-400">Version:</span>
            <span className="text-white ml-2">1.0.0</span>
          </div>
          <div>
            <span className="text-gray-400">Payment Method:</span>
            <span className="text-white ml-2">Manual</span>
          </div>
          <div>
            <span className="text-gray-400">Status:</span>
            <span className="text-green-400 ml-2">Active</span>
          </div>
          <div>
            <span className="text-gray-400">Database:</span>
            <span className="text-white ml-2">SQLite</span>
          </div>
        </div>
      </div>
    </div>
  );
}
