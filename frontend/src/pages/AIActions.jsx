import { useState, useEffect } from 'react';
import { leadsAPI, whatsappAPI } from '../services/api';
import { 
  Loader2, Zap, MessageSquare, Users, Target, TrendingUp,
  Brain, Send, CheckCircle, XCircle, Clock, Filter
} from 'lucide-react';

const AIActions = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [sending, setSending] = useState(false);
  const [actionType, setActionType] = useState('bulkMessage');
  const [results, setResults] = useState(null);
  const [filters, setFilters] = useState({
    websiteStatus: '',
    replyStatus: '',
    interested: '',
    hasWebsite: false
  });

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await leadsAPI.getAll({ limit: 200 });
      setLeads(res.data.leads);
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredLeads = () => {
    return leads.filter(lead => {
      if (filters.websiteStatus && lead.websiteStatus !== filters.websiteStatus) return false;
      if (filters.replyStatus && lead.replyStatus !== filters.replyStatus) return false;
      if (filters.interested && lead.interested !== filters.interested) return false;
      if (filters.hasWebsite && !lead.website) return false;
      return true;
    });
  };

  const handleSelectAll = () => {
    const filtered = getFilteredLeads();
    if (selectedLeads.length === filtered.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(filtered.map(l => l.id));
    }
  };

  const handleSelectLead = (id) => {
    if (selectedLeads.includes(id)) {
      setSelectedLeads(selectedLeads.filter(l => l !== id));
    } else {
      setSelectedLeads([...selectedLeads, id]);
    }
  };

  const executeAction = async () => {
    setSending(true);
    setResults(null);

    try {
      if (actionType === 'bulkMessage') {
        const resultsList = [];
        for (const leadId of selectedLeads) {
          const lead = leads.find(l => l.id === leadId);
          if (lead?.phone) {
            try {
              await whatsappAPI.send(leadId);
              resultsList.push({ id: leadId, success: true, name: lead.businessName });
            } catch (e) {
              resultsList.push({ id: leadId, success: false, name: lead.businessName, error: e.message });
            }
          }
        }
        setResults({ type: 'bulkMessage', results: resultsList });
      } else if (actionType === 'score') {
        const scored = selectedLeads.map(id => {
          const lead = leads.find(l => l.id === id);
          let score = 0;
          if (lead.website) score += 25;
          if (lead.googleRating >= 4) score += 25;
          if (lead.replyStatus === 'Replied') score += 30;
          if (lead.interested === 'Yes') score += 20;
          return { ...lead, aiScore: score };
        });
        setResults({ type: 'score', results: scored });
      } else if (actionType === 'followup') {
        const resultsList = [];
        for (const leadId of selectedLeads) {
          const lead = leads.find(l => l.id === leadId);
          if (lead?.whatsappSent && !lead.followUpSent) {
            try {
              await whatsappAPI.sendFollowup(leadId);
              resultsList.push({ id: leadId, success: true, name: lead.businessName });
            } catch (e) {
              resultsList.push({ id: leadId, success: false, name: lead.businessName, error: e.message });
            }
          }
        }
        setResults({ type: 'followup', results: resultsList });
      }
    } catch (error) {
      console.error('Action error:', error);
    } finally {
      setSending(false);
    }
  };

  const getActionStats = () => {
    const filtered = getFilteredLeads();
    return {
      total: filtered.length,
      withPhone: filtered.filter(l => l.phone || l.phoneNumber).length,
      withWebsite: filtered.filter(l => l.website).length,
      noReply: filtered.filter(l => l.replyStatus === 'No Reply').length,
      interested: filtered.filter(l => l.interested === 'Yes').length
    };
  };

  const stats = getActionStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="animate-spin text-blue-500" size={40} />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">AI Actions</h1>
        <p className="text-slate-500 mt-1">Automate your lead management with AI-powered actions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="text-blue-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
              <p className="text-sm text-slate-500">Total Leads</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <MessageSquare className="text-green-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.withPhone}</p>
              <p className="text-sm text-slate-500">With Phone</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Target className="text-purple-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.withWebsite}</p>
              <p className="text-sm text-slate-500">With Website</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <Clock className="text-amber-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.noReply}</p>
              <p className="text-sm text-slate-500">No Reply</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="p-4 border-b border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">Select Leads</h2>
                <div className="flex gap-2">
                  <button
                    onClick={handleSelectAll}
                    className="text-sm text-blue-600 hover:underline"
                  >
                    {selectedLeads.length === getFilteredLeads().length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2">
                <select
                  value={filters.websiteStatus}
                  onChange={(e) => setFilters({ ...filters, websiteStatus: e.target.value })}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="">All Website Status</option>
                  <option value="Has Website">Has Website</option>
                  <option value="No Website">No Website</option>
                </select>
                <select
                  value={filters.replyStatus}
                  onChange={(e) => setFilters({ ...filters, replyStatus: e.target.value })}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="">All Reply Status</option>
                  <option value="No Reply">No Reply</option>
                  <option value="Replied">Replied</option>
                  <option value="Not Interested">Not Interested</option>
                </select>
                <select
                  value={filters.interested}
                  onChange={(e) => setFilters({ ...filters, interested: e.target.value })}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="">All Interest</option>
                  <option value="Pending">Pending</option>
                  <option value="Yes">Interested</option>
                  <option value="No">Not Interested</option>
                </select>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.hasWebsite}
                    onChange={(e) => setFilters({ ...filters, hasWebsite: e.target.checked })}
                    className="rounded"
                  />
                  Has Website Only
                </label>
              </div>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {getFilteredLeads().map((lead) => (
                <div
                  key={lead.id}
                  className={`p-3 border-b border-slate-100 flex items-center gap-3 cursor-pointer hover:bg-slate-50 ${
                    selectedLeads.includes(lead.id) ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => handleSelectLead(lead.id)}
                >
                  <input
                    type="checkbox"
                    checked={selectedLeads.includes(lead.id)}
                    onChange={() => handleSelectLead(lead.id)}
                    className="rounded"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-sm text-slate-900">{lead.businessName}</p>
                    <p className="text-xs text-slate-500">{lead.category} • {lead.city}</p>
                  </div>
                  <div className="text-xs text-slate-500">
                    {lead.website ? (
                      <span className="text-green-600">✓ Website</span>
                    ) : (
                      <span className="text-red-500">✗ Website</span>
                    )}
                  </div>
                  <div className="text-xs">
                    {lead.replyStatus === 'Replied' ? (
                      <span className="text-green-600">✓ Replied</span>
                    ) : (
                      <span className="text-slate-400">○ No Reply</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h2 className="font-semibold text-slate-900 mb-4">AI Actions</h2>
            
            <div className="space-y-2 mb-4">
              <button
                onClick={() => setActionType('bulkMessage')}
                className={`w-full p-3 rounded-lg border text-left transition-colors ${
                  actionType === 'bulkMessage' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <MessageSquare className="text-blue-500" size={20} />
                  <div>
                    <p className="font-medium text-sm">Bulk WhatsApp</p>
                    <p className="text-xs text-slate-500">Send to {selectedLeads.length} leads</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setActionType('score')}
                className={`w-full p-3 rounded-lg border text-left transition-colors ${
                  actionType === 'score' 
                    ? 'border-purple-500 bg-purple-50' 
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Brain className="text-purple-500" size={20} />
                  <div>
                    <p className="font-medium text-sm">Lead Scoring</p>
                    <p className="text-xs text-slate-500">AI score based on quality</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setActionType('followup')}
                className={`w-full p-3 rounded-lg border text-left transition-colors ${
                  actionType === 'followup' 
                    ? 'border-amber-500 bg-amber-50' 
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Send className="text-amber-500" size={20} />
                  <div>
                    <p className="font-medium text-sm">Send Follow-ups</p>
                    <p className="text-xs text-slate-500">Auto follow-up messages</p>
                  </div>
                </div>
              </button>
            </div>

            <button
              onClick={executeAction}
              disabled={selectedLeads.length === 0 || sending}
              className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {sending ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <Zap size={20} />
              )}
              Execute Action
            </button>
          </div>

          {results && (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h2 className="font-semibold text-slate-900 mb-4">Results</h2>
              
              {results.type === 'bulkMessage' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="text-green-500" size={16} />
                    <span>Success: {results.results.filter(r => r.success).length}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <XCircle className="text-red-500" size={16} />
                    <span>Failed: {results.results.filter(r => !r.success).length}</span>
                  </div>
                </div>
              )}

              {results.type === 'score' && (
                <div className="space-y-2">
                  {results.results.slice(0, 5).map((lead) => (
                    <div key={lead.id} className="flex items-center justify-between text-sm">
                      <span>{lead.businessName}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${
                              lead.aiScore >= 70 ? 'bg-green-500' : 
                              lead.aiScore >= 40 ? 'bg-amber-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${lead.aiScore}%` }}
                          />
                        </div>
                        <span className="font-medium">{lead.aiScore}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {results.type === 'followup' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle className="text-green-500" size={16} />
                    <span>Sent: {results.results.filter(r => r.success).length}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIActions;
