import { useState, useEffect } from 'react';
import { leadsAPI, whatsappAPI, quotationAPI, settingsAPI } from '../services/api';
import { 
  Search, Plus, Download, Loader2, Send, FileText, 
  MessageSquare, ChevronDown, X, Filter, RefreshCw
} from 'lucide-react';

const StatusBadge = ({ status, type }) => {
  const styles = {
    websiteStatus: {
      'Has Website': 'bg-emerald-100 text-emerald-700',
      'No Website': 'bg-red-100 text-red-700'
    },
    whatsappSent: {
      'true': 'bg-blue-100 text-blue-700',
      'false': 'bg-slate-100 text-slate-600'
    },
    replyStatus: {
      'No Reply': 'bg-slate-100 text-slate-600',
      'Replied': 'bg-green-100 text-green-700',
      'Not Interested': 'bg-red-100 text-red-700'
    },
    interested: {
      'Yes': 'bg-purple-100 text-purple-700',
      'No': 'bg-red-100 text-red-700',
      'Pending': 'bg-amber-100 text-amber-700'
    },
    dealStatus: {
      'Open': 'bg-blue-100 text-blue-700',
      'Won': 'bg-green-100 text-green-700',
      'Lost': 'bg-red-100 text-red-700'
    }
  };

  const displayStatus = typeof status === 'boolean' ? status.toString() : status;
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[type]?.[displayStatus] || 'bg-slate-100 text-slate-600'}`}>
      {displayStatus}
    </span>
  );
};

const Leads = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showQuotationModal, setShowQuotationModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [filters, setFilters] = useState({
    websiteStatus: '',
    city: '',
    category: '',
    search: ''
  });
  const [searchParams, setSearchParams] = useState({
    category: 'Gym',
    location: '',
    useApify: false,
    apiKey: ''
  });
  const [settings, setSettings] = useState(null);
  const [sendingId, setSendingId] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  useEffect(() => {
    fetchLeads();
    fetchSettings();
  }, [pagination.page, filters]);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v))
      };
      console.log('===== FETCHING LEADS =====');
      console.log('Params:', params);
      const res = await leadsAPI.getAll(params);
      console.log('Leads response:', res.data);
      console.log('Number of leads:', res.data.leads?.length);
      if (res.data.leads?.length > 0) {
        console.log('First lead keys:', Object.keys(res.data.leads[0]));
        console.log('First lead:', res.data.leads[0]);
        console.log('googleRating:', res.data.leads[0].googleRating);
      }
      setLeads(res.data.leads);
      setPagination(prev => ({
        ...prev,
        total: res.data.total,
        totalPages: res.data.totalPages
      }));
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await settingsAPI.get();
      setSettings(res.data);
      if (res.data.googleMapsApiKey) {
        setSearchParams(prev => ({ ...prev, apiKey: res.data.googleMapsApiKey }));
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const handleSearch = async () => {
    setSearchLoading(true);
    console.log('===== STARTING SEARCH =====');
    console.log('Search params being sent:', {
      category: searchParams.category,
      location: searchParams.location,
      useApify: searchParams.useApify,
      hasApiKey: !!searchParams.apiKey,
      apiKeyLength: searchParams.apiKey?.length || 0
    });
    try {
      console.log('Calling API...');
      const res = await leadsAPI.search(searchParams);
      console.log('===== API RESPONSE RECEIVED =====');
      console.log('Full response:', res);
      console.log('Response data:', res.data);
      console.log('Results length:', res.data?.length);
      if (res.data && res.data.length > 0) {
        console.log('First result keys:', Object.keys(res.data[0]));
        console.log('First result:', JSON.stringify(res.data[0], null, 2));
        console.log('googleRating value:', res.data[0].googleRating);
      }
      setSearchResults(res.data);
    } catch (error) {
      console.error('===== SEARCH ERROR =====');
      console.error('Error:', error);
      console.error('Error response:', error.response?.data);
      alert(error.response?.data?.message || 'Search failed');
    } finally {
      setSearchLoading(false);
      console.log('Search completed');
    }
  };

  const saveLead = async (lead) => {
    console.log('===== SAVING LEAD =====');
    console.log('Lead data to save:', lead);
    console.log('googleRating value:', lead.googleRating);
    try {
      const res = await leadsAPI.create(lead);
      console.log('Saved lead response:', res.data);
      fetchLeads();
      setSearchResults(prev => prev.filter(l => l.businessName !== lead.businessName));
    } catch (error) {
      console.error('Error saving lead:', error);
    }
  };

  const saveAllLeads = async () => {
    console.log('===== SAVING ALL LEADS =====');
    console.log('All leads to save:', searchResults);
    console.log('First lead rating:', searchResults[0]?.googleRating);
    try {
      const res = await leadsAPI.bulkCreate(searchResults);
      console.log('Bulk save response:', res.data);
      fetchLeads();
      setSearchResults([]);
    } catch (error) {
      console.error('Error saving leads:', error);
    }
  };

  const sendWhatsApp = async (leadId) => {
    console.log('sendWhatsApp called with:', leadId, typeof leadId);
    const id = Number(leadId);
    console.log('Converted id:', id, typeof id);
    setSendingId(leadId);
    try {
      console.log('Calling API with id:', id);
      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ leadId: id })
      });
      const data = await response.json();
      console.log('Response:', data);
      if (!response.ok) {
        alert(data.message || 'Failed to send message');
      } else {
        fetchLeads();
      }
    } catch (error) {
      console.error('WhatsApp error:', error);
      alert(error.message || 'Failed to send message');
    } finally {
      setSendingId(null);
    }
  };

  const updateStatus = async (leadId, field, value) => {
    try {
      await leadsAPI.updateStatus(leadId, { [field]: value });
      fetchLeads();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const generateQuotation = async (leadId, packageType) => {
    try {
      const res = await quotationAPI.generate({ leadId, packageType });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `quotation-${Date.now()}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error generating quotation:', error);
    }
  };

  const exportLeads = async () => {
    try {
      const res = await leadsAPI.export();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `leads-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error exporting leads:', error);
    }
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Leads</h1>
          <p className="text-slate-500 mt-1">Manage your leads and track conversions</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={exportLeads}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download size={18} />
            Export
          </button>
          <button
            onClick={async () => {
              if (window.confirm('Are you sure you want to delete ALL leads? This cannot be undone.')) {
                try {
                  await leadsAPI.deleteAll();
                  fetchLeads();
                } catch (error) {
                  console.error('Error deleting leads:', error);
                }
              }
            }}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            <X size={18} />
            Delete All
          </button>
          <button
            onClick={() => setShowSearchModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <Search size={18} />
            Search Leads
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search by business name or phone..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={filters.websiteStatus}
              onChange={(e) => setFilters({ ...filters, websiteStatus: e.target.value })}
              className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Website Status</option>
              <option value="Has Website">Has Website</option>
              <option value="No Website">No Website</option>
            </select>
            <input
              type="text"
              placeholder="Filter by city..."
              value={filters.city}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
              className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-blue-500" size={40} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Business</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">City</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Phone</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Rating</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Closed</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Email</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Website</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Reply</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Interested</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Deal</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{lead.businessName}</p>
                        {lead.address && <p className="text-xs text-slate-500">{lead.address}</p>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 capitalize">{lead.category}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{lead.city}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{lead.phoneNumber || lead.phone || '-'}</td>
                    <td className="px-4 py-3">
                      {lead.googleRating ? (
                        <span className="flex items-center gap-1 text-sm">
                          <span className="text-amber-500">★</span>
                          {lead.googleRating.toFixed(1)}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      {lead.dealStatus === 'Won' ? (
                        <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-700">
                          Won
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 rounded bg-slate-100 text-slate-600">
                          Open
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {lead.email ? (
                        <a href={`mailto:${lead.email}`} className="text-blue-500 hover:underline">
                          {lead.email}
                        </a>
                      ) : (
                        <input
                          type="email"
                          placeholder="Add email"
                          onBlur={(e) => {
                            if (e.target.value) {
                              leadsAPI.update(lead.id, { email: e.target.value }).then(() => fetchLeads());
                            }
                          }}
                          className="text-xs border border-slate-200 rounded px-2 py-1 w-28"
                        />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {lead.website ? (
                        <a 
                          href={lead.website} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-500 hover:underline text-sm"
                        >
                          Visit Website
                        </a>
                      ) : (
                        <StatusBadge status={lead.websiteStatus} type="websiteStatus" />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={lead.whatsappSent} type="whatsappSent" />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.replyStatus}
                        onChange={(e) => updateStatus(lead.id, 'replyStatus', e.target.value)}
                        className="text-sm border border-slate-200 rounded px-2 py-1"
                      >
                        <option value="No Reply">No Reply</option>
                        <option value="Replied">Replied</option>
                        <option value="Not Interested">Not Interested</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.interested}
                        onChange={(e) => updateStatus(lead.id, 'interested', e.target.value)}
                        className="text-sm border border-slate-200 rounded px-2 py-1"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={lead.dealStatus}
                          onChange={(e) => updateStatus(lead.id, 'dealStatus', e.target.value)}
                          className="text-sm border border-slate-200 rounded px-2 py-1"
                        >
                          <option value="Open">Open</option>
                          <option value="Won">Won</option>
                          <option value="Lost">Lost</option>
                        </select>
                        {lead.dealStatus === 'Won' && (
                          <input
                            type="number"
                            placeholder="Value"
                            value={lead.dealValue || ''}
                            onChange={(e) => updateStatus(lead.id, 'dealValue', parseInt(e.target.value) || 0)}
                            className="w-20 text-sm border border-slate-200 rounded px-2 py-1"
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { console.log('Button clicked, lead.id:', lead.id); sendWhatsApp(lead.id); }}
                          disabled={!lead.phone || sendingId === lead.id}
                          className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg disabled:opacity-50"
                          title="Send WhatsApp"
                        >
                          {sendingId === lead.id ? <Loader2 size={16} className="animate-spin" /> : <MessageSquare size={16} />}
                        </button>
                        <button
                          onClick={() => { setSelectedLead(lead); setShowQuotationModal(true); }}
                          className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg"
                          title="Generate Quotation"
                        >
                          <FileText size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                disabled={pagination.page === 1}
                className="px-3 py-1 border border-slate-200 rounded disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-1 border border-slate-200 rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {showSearchModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Search Businesses</h2>
              <button onClick={() => setShowSearchModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Category</label>
                  <select
                    value={searchParams.category}
                    onChange={(e) => setSearchParams({ ...searchParams, category: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                  >
                    <option value="Gym">Gym</option>
                    <option value="Restaurant">Restaurant</option>
                    <option value="Clinic">Clinic</option>
                    <option value="Salon">Salon</option>
                    <option value="Hotel">Hotel</option>
                    <option value="School">School</option>
                    <option value="Store">Store</option>
                    <option value="Shop">Shop</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Location (City)</label>
                  <input
                    type="text"
                    value={searchParams.location}
                    onChange={(e) => setSearchParams({ ...searchParams, location: e.target.value })}
                    placeholder="e.g., Mumbai, Delhi"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={searchParams.useApify}
                    onChange={(e) => setSearchParams({ ...searchParams, useApify: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-slate-600">Use Apify API</span>
                </label>
              </div>

              {(searchParams.useApify || !settings?.googleMapsApiKey) && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">API Key</label>
                  <input
                    type="text"
                    value={searchParams.apiKey}
                    onChange={(e) => setSearchParams({ ...searchParams, apiKey: e.target.value })}
                    placeholder="Enter API key"
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              )}

              <button
                onClick={handleSearch}
                disabled={!searchParams.location || searchLoading}
                className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {searchLoading ? <Loader2 className="animate-spin" size={20} /> : <Search size={20} />}
                Search Businesses
              </button>

              {searchResults.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-4">
                    <p className="font-medium">{searchResults.length} results found</p>
                    <button
                      onClick={saveAllLeads}
                      className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
                    >
                      <Plus size={18} />
                      Save All
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {searchResults.map((result, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div>
                          <p className="font-medium">{result.businessName}</p>
                          <p className="text-sm text-slate-500">
                            {result.city} • {result.category}
                            {result.googleRating && (
                              <span className="ml-2 text-amber-500">★ {result.googleRating.toFixed(1)}</span>
                            )}
                            {!result.googleRating && (
                              <span className="ml-2 text-red-400">NO RATING</span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={result.websiteStatus} type="websiteStatus" />
                          {result.website && (
                            <a 
                              href={result.website} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-xs text-blue-500 hover:underline ml-1"
                            >
                              URL
                            </a>
                          )}
                          <button
                            onClick={() => saveLead(result)}
                            className="p-2 text-blue-500 hover:bg-blue-50 rounded"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showQuotationModal && selectedLead && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Generate Quotation</h2>
              <button onClick={() => setShowQuotationModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-slate-600">
                Generate quotation for <strong>{selectedLead.businessName}</strong>
              </p>
              
              <button
                onClick={() => generateQuotation(selectedLead._id, 'Basic')}
                className="w-full p-4 border border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 text-left"
              >
                <p className="font-semibold">Basic Package</p>
                <p className="text-sm text-slate-500">₹15,000</p>
              </button>
              
              <button
                onClick={() => generateQuotation(selectedLead._id, 'Business')}
                className="w-full p-4 border border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 text-left"
              >
                <p className="font-semibold">Business Package</p>
                <p className="text-sm text-slate-500">₹25,000</p>
              </button>
              
              <button
                onClick={() => generateQuotation(selectedLead._id, 'Premium')}
                className="w-full p-4 border border-slate-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 text-left"
              >
                <p className="font-semibold">Premium Package</p>
                <p className="text-sm text-slate-500">₹40,000</p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Leads;
