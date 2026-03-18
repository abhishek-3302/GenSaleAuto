import { useState, useEffect } from 'react';
import { settingsAPI } from '../services/api';
import { Save, Loader2, Eye, EyeOff, Key, MessageSquare, Clock, CheckCircle, Mail } from 'lucide-react';

const Settings = () => {
  const [settings, setSettings] = useState({
    googleMapsApiKey: '',
    apifyApiKey: '',
    whatsappPhoneNumberId: '',
    whatsappAccessToken: '',
    smtpHost: '',
    smtpPort: '',
    smtpUser: '',
    smtpPass: '',
    smtpFromEmail: '',
    emailTemplate: '',
    emailFollowUpTemplate: '',
    emailFallbackEnabled: false,
    messageTemplate: '',
    followUpTemplate: '',
    autoFollowUpEnabled: true,
    followUpDelayHours: 48
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showTokens, setShowTokens] = useState({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await settingsAPI.get();
      setSettings(res.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings({
      ...settings,
      [name]: type === 'checkbox' ? checked : value
    });
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await settingsAPI.update(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const toggleShowToken = (key) => {
    setShowTokens(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-blue-500" size={40} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="text-slate-500 mt-1">Configure your API keys and message templates</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {saved && (
        <div className="mb-6 flex items-center gap-2 p-4 bg-green-50 text-green-700 rounded-lg">
          <CheckCircle size={20} />
          Settings saved successfully!
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Key size={20} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">API Configuration</h2>
              <p className="text-sm text-slate-500">Configure your API keys</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Google Maps API Key</label>
              <input
                type="text"
                name="googleMapsApiKey"
                value={settings.googleMapsApiKey || ''}
                onChange={handleChange}
                placeholder="Enter Google Maps API Key"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-slate-500 mt-1">Required for searching businesses on Google Maps</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Apify API Key</label>
              <input
                type="text"
                name="apifyApiKey"
                value={settings.apifyApiKey || ''}
                onChange={handleChange}
                placeholder="Enter Apify API Key"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-slate-500 mt-1">Optional: Use Apify for more accurate results</p>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <h3 className="font-medium text-slate-900 mb-4">WhatsApp Cloud API</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Phone Number ID</label>
                  <input
                    type="text"
                    name="whatsappPhoneNumberId"
                    value={settings.whatsappPhoneNumberId || ''}
                    onChange={handleChange}
                    placeholder="Enter Phone Number ID"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Access Token</label>
                  <div className="relative">
                    <input
                      type={showTokens.accessToken ? 'text' : 'password'}
                      name="whatsappAccessToken"
                      value={settings.whatsappAccessToken || ''}
                      onChange={handleChange}
                      placeholder="Enter Access Token"
                      className="w-full px-4 py-2 pr-10 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShowToken('accessToken')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showTokens.accessToken ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Get this from Facebook Developer Portal</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-slate-900">Email SMTP (Fallback)</h3>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="emailFallbackEnabled"
                    checked={settings.emailFallbackEnabled}
                    onChange={handleChange}
                    className="rounded text-blue-500"
                  />
                  <span className="text-sm text-slate-600">Enable email fallback</span>
                </label>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">SMTP Host</label>
                    <input
                      type="text"
                      name="smtpHost"
                      value={settings.smtpHost || ''}
                      onChange={handleChange}
                      placeholder="smtp.gmail.com"
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">SMTP Port</label>
                    <input
                      type="text"
                      name="smtpPort"
                      value={settings.smtpPort || ''}
                      onChange={handleChange}
                      placeholder="587"
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">SMTP Username</label>
                  <input
                    type="text"
                    name="smtpUser"
                    value={settings.smtpUser || ''}
                    onChange={handleChange}
                    placeholder="your-email@gmail.com"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">SMTP Password / App Password</label>
                  <div className="relative">
                    <input
                      type={showTokens.smtpPass ? 'text' : 'password'}
                      name="smtpPass"
                      value={settings.smtpPass || ''}
                      onChange={handleChange}
                      placeholder="Enter SMTP password"
                      className="w-full px-4 py-2 pr-10 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShowToken('smtpPass')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showTokens.smtpPass ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">For Gmail, use App Password (16 characters)</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">From Email</label>
                  <input
                    type="text"
                    name="smtpFromEmail"
                    value={settings.smtpFromEmail || ''}
                    onChange={handleChange}
                    placeholder="Your Company <email@domain.com>"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                <MessageSquare size={20} className="text-emerald-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Message Templates</h2>
                <p className="text-sm text-slate-500">Customize your outreach messages</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Initial Message</label>
                <textarea
                  name="messageTemplate"
                  value={settings.messageTemplate || ''}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Enter your initial WhatsApp message..."
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Available variables: {'{{businessName}}'}, {'{{category}}'}, {'{{city}}'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Follow-up Message</label>
                <textarea
                  name="followUpTemplate"
                  value={settings.followUpTemplate || ''}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Enter your follow-up message..."
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              {settings.emailFallbackEnabled && (
                <>
                  <div className="pt-4 mt-4 border-t border-slate-200">
                    <div className="flex items-center gap-2 mb-4">
                      <Mail size={18} className="text-emerald-600" />
                      <h3 className="font-medium text-slate-900">Email Templates</h3>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Email Initial Message</label>
                    <textarea
                      name="emailTemplate"
                      value={settings.emailTemplate || ''}
                      onChange={handleChange}
                      rows={4}
                      placeholder="Enter your initial email message..."
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Available variables: {'{{businessName}}'}, {'{{category}}'}, {'{{city}}'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Email Follow-up Message</label>
                    <textarea
                      name="emailFollowUpTemplate"
                      value={settings.emailFollowUpTemplate || ''}
                      onChange={handleChange}
                      rows={4}
                      placeholder="Enter your email follow-up message..."
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Clock size={20} className="text-purple-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Automation Settings</h2>
                <p className="text-sm text-slate-500">Configure follow-up automation</p>
              </div>
            </div>

            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  name="autoFollowUpEnabled"
                  checked={settings.autoFollowUpEnabled}
                  onChange={handleChange}
                  className="rounded text-blue-500"
                />
                <span className="text-sm text-slate-700">Enable automatic follow-up</span>
              </label>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Follow-up Delay (hours)</label>
                <input
                  type="number"
                  name="followUpDelayHours"
                  value={settings.followUpDelayHours || 48}
                  onChange={handleChange}
                  min={1}
                  max={168}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-slate-500 mt-1">Time to wait before sending follow-up message</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
