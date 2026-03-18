import { useState, useEffect } from 'react';
import { leadsAPI, settingsAPI } from '../services/api';
import { 
  Loader2, Search, Globe, MapPin, Phone, Star, Building2,
  Plus, CheckCircle, XCircle, Save, Trash2, RefreshCw, Settings
} from 'lucide-react';

const Scraper = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [selectedResults, setSelectedResults] = useState([]);
  const [searchParams, setSearchParams] = useState({
    category: 'Gym',
    location: '',
    useApify: false,
    apiKey: ''
  });
  const [settings, setSettings] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiSettings, setApiSettings] = useState({
    googleMapsApiKey: '',
    apifyApiKey: ''
  });
  const [filters, setFilters] = useState({
    hasWebsite: false,
    hasRating: false,
    minRating: 0
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await settingsAPI.get();
      setSettings(res.data);
      setApiSettings({
        googleMapsApiKey: res.data.googleMapsApiKey || '',
        apifyApiKey: res.data.apifyApiKey || ''
      });
      if (res.data.apifyApiKey) {
        setSearchParams(prev => ({ ...prev, apiKey: res.data.apifyApiKey }));
      } else if (res.data.googleMapsApiKey) {
        setSearchParams(prev => ({ ...prev, apiKey: res.data.googleMapsApiKey, useApify: false }));
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const saveApiSettings = async () => {
    try {
      await settingsAPI.update(apiSettings);
      setSettings({ ...settings, ...apiSettings });
      setShowSettings(false);
      alert('API settings saved!');
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchParams.location) {
      alert('Please enter a location');
      return;
    }

    setLoading(true);
    setSearchResults([]);
    setSavedCount(0);
    setSelectedResults([]);

    try {
      const params = {
        ...searchParams,
        apiKey: searchParams.apiKey || apiSettings.apifyApiKey || apiSettings.googleMapsApiKey
      };
      const res = await leadsAPI.search(params);
      setSearchResults(res.data);
    } catch (error) {
      console.error('Search error:', error);
      alert(error.response?.data?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const saveResult = async (result) => {
    setSaving(true);
    try {
      await leadsAPI.create(result);
      setSavedCount(prev => prev + 1);
      setSearchResults(prev => prev.filter(r => r.businessName !== result.businessName));
    } catch (error) {
      console.error('Error saving result:', error);
    } finally {
      setSaving(false);
    }
  };

  const saveSelected = async () => {
    if (selectedResults.length === 0) return;
    
    setSaving(true);
    try {
      const resultsToSave = searchResults.filter(r => selectedResults.includes(r.businessName));
      await leadsAPI.bulkCreate(resultsToSave);
      setSavedCount(prev => prev + resultsToSave.length);
      setSearchResults(prev => prev.filter(r => !selectedResults.includes(r.businessName)));
      setSelectedResults([]);
    } catch (error) {
      console.error('Error saving results:', error);
    } finally {
      setSaving(false);
    }
  };

  const toggleSelect = (businessName) => {
    if (selectedResults.includes(businessName)) {
      setSelectedResults(selectedResults.filter(b => b !== businessName));
    } else {
      setSelectedResults([...selectedResults, businessName]);
    }
  };

  const selectAllFiltered = () => {
    const filtered = getFilteredResults();
    if (selectedResults.length === filtered.length) {
      setSelectedResults([]);
    } else {
      setSelectedResults(filtered.map(r => r.businessName));
    }
  };

  const getFilteredResults = () => {
    return searchResults.filter(result => {
      if (filters.hasWebsite && !result.website) return false;
      if (filters.hasRating && !result.googleRating) return false;
      if (filters.minRating > 0 && (!result.googleRating || result.googleRating < filters.minRating)) return false;
      return true;
    });
  };

  const categories = [
    'Gym', 'Fitness Center', 'Restaurant', 'Clinic', 'Salon', 'Hotel', 
    'School', 'Store', 'Shop', 'Bakery', 'Cafe', 'Spa', 'Hospital',
    'Dental Clinic', 'Medical Store', 'Real Estate', 'Automobile',
    'Electronics', 'Clothing', 'Jewelry', 'Pet Shop', 'Yoga'
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Scraper</h1>
          <p className="text-slate-500 mt-1">Find and scrape businesses from Google Maps</p>
        </div>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          <Settings size={18} />
          API Settings
        </button>
      </div>

      {showSettings && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
          <h3 className="font-semibold text-slate-900 mb-3">API Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Google Maps API Key
              </label>
              <input
                type="password"
                value={apiSettings.googleMapsApiKey}
                onChange={(e) => setApiSettings({ ...apiSettings, googleMapsApiKey: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                placeholder="Enter Google Maps API key"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Apify API Key
              </label>
              <input
                type="password"
                value={apiSettings.apifyApiKey}
                onChange={(e) => setApiSettings({ ...apiSettings, apifyApiKey: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                placeholder="Enter Apify API key"
              />
            </div>
          </div>
          <button
            onClick={saveApiSettings}
            className="mt-3 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Save Settings
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Category</label>
            <select
              value={searchParams.category}
              onChange={(e) => setSearchParams({ ...searchParams, category: e.target.value })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Location</label>
            <input
              type="text"
              value={searchParams.location}
              onChange={(e) => setSearchParams({ ...searchParams, location: e.target.value })}
              placeholder="e.g., Mumbai, Delhi, Bangalore"
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">API Source</label>
            <select
              value={searchParams.useApify ? 'apify' : 'google'}
              onChange={(e) => setSearchParams({ ...searchParams, useApify: e.target.value === 'apify' })}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
            >
              <option value="google">Google Maps</option>
              <option value="apify">Apify (More Results)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">API Key</label>
            <input
              type="password"
              value={searchParams.apiKey}
              onChange={(e) => setSearchParams({ ...searchParams, apiKey: e.target.value })}
              placeholder={searchParams.useApify ? "Apify Key" : "Google Maps Key"}
              className="w-full px-4 py-2 border border-slate-200 rounded-lg"
            />
          </div>
        </div>
        <button
          onClick={handleSearch}
          disabled={loading || !searchParams.location}
          className="mt-4 w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            <Search size={20} />
          )}
          {loading ? 'Searching...' : 'Start Scraping'}
        </button>
      </div>

      {searchResults.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                {searchResults.length} Results Found
              </h2>
              <p className="text-sm text-slate-500">{savedCount} saved to database</p>
            </div>
            
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.hasWebsite}
                    onChange={(e) => setFilters({ ...filters, hasWebsite: e.target.checked })}
                    className="rounded"
                  />
                  Has Website
                </label>
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.hasRating}
                    onChange={(e) => setFilters({ ...filters, hasRating: e.target.checked })}
                    className="rounded"
                  />
                  Has Rating
                </label>
              </div>
              <select
                value={filters.minRating}
                onChange={(e) => setFilters({ ...filters, minRating: parseFloat(e.target.value) })}
                className="px-3 py-1 border border-slate-200 rounded-lg text-sm"
              >
                <option value={0}>Any Rating</option>
                <option value={3}>3+ Stars</option>
                <option value={4}>4+ Stars</option>
                <option value={4.5}>4.5+ Stars</option>
              </select>
              <button
                onClick={selectAllFiltered}
                className="px-3 py-1 border border-slate-200 rounded-lg text-sm hover:bg-slate-50"
              >
                {selectedResults.length === getFilteredResults().length ? 'Deselect All' : 'Select All'}
              </button>
              <button
                onClick={saveSelected}
                disabled={selectedResults.length === 0 || saving}
                className="px-4 py-1 bg-green-500 text-white rounded-lg text-sm hover:bg-green-600 disabled:opacity-50 flex items-center gap-1"
              >
                {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                Save Selected ({selectedResults.length})
              </button>
            </div>
          </div>

          <div className="max-h-[500px] overflow-y-auto">
            <table className="w-full">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600 w-10">
                    <input
                      type="checkbox"
                      checked={selectedResults.length === getFilteredResults().length && getFilteredResults().length > 0}
                      onChange={selectAllFiltered}
                      className="rounded"
                    />
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Business</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Location</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Phone</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Rating</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Website</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {getFilteredResults().map((result, idx) => (
                  <tr key={idx} className={`hover:bg-slate-50 ${selectedResults.includes(result.businessName) ? 'bg-blue-50' : ''}`}>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedResults.includes(result.businessName)}
                        onChange={() => toggleSelect(result.businessName)}
                        className="rounded"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Building2 size={16} className="text-slate-400" />
                        <span className="font-medium text-sm">{result.businessName}</span>
                      </div>
                      {result.address && (
                        <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[200px]">{result.address}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 capitalize">{result.category}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      <div className="flex items-center gap-1">
                        <MapPin size={12} />
                        {result.city}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {result.phone || result.phoneNumber ? (
                        <div className="flex items-center gap-1">
                          <Phone size={12} />
                          {result.phone || result.phoneNumber}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {result.googleRating ? (
                        <span className="flex items-center gap-1 text-sm text-amber-500">
                          <Star size={12} className="fill-current" />
                          {result.googleRating.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {result.website ? (
                        <a
                          href={result.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 hover:underline text-sm flex items-center gap-1"
                        >
                          <Globe size={12} />
                          Visit
                        </a>
                      ) : (
                        <span className="text-red-500 text-xs">No Website</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => saveResult(result)}
                        disabled={saving}
                        className="p-1.5 text-blue-500 hover:bg-blue-50 rounded disabled:opacity-50"
                        title="Save to database"
                      >
                        <Plus size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {getFilteredResults().length === 0 && (
            <div className="p-8 text-center text-slate-500">
              No results match the current filters
            </div>
          )}
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Loader2 className="animate-spin text-blue-500 mx-auto mb-4" size={40} />
          <p className="text-slate-600">Searching for businesses...</p>
          <p className="text-sm text-slate-500 mt-1">This may take a minute</p>
        </div>
      )}
    </div>
  );
};

export default Scraper;
