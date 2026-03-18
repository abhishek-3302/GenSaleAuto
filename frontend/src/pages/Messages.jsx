import { useState, useEffect } from 'react';
import { leadsAPI } from '../services/api';
import { 
  Loader2, MessageSquare, Mail, Send, CheckCircle, Clock, 
  Search, Filter, ChevronDown, Phone, Building2, Calendar
} from 'lucide-react';

const Messages = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await leadsAPI.getAll({ limit: 100 });
      setLeads(res.data.leads.filter(l => l.messages && l.messages.length > 0));
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLeadsWithMessages = () => {
    return leads.filter(lead => {
      const hasMessages = lead.messages && lead.messages.length > 0;
      if (!hasMessages) return false;
      
      const matchesSearch = !searchTerm || 
        lead.businessName.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (filterType === 'all') return matchesSearch;
      
      const hasType = lead.messages.some(m => m.type === filterType);
      return matchesSearch && hasType;
    });
  };

  const getMessageStats = () => {
    let totalMessages = 0;
    let whatsappMessages = 0;
    let emailMessages = 0;
    let followups = 0;

    leads.forEach(lead => {
      if (lead.messages) {
        lead.messages.forEach(msg => {
          totalMessages++;
          if (msg.type === 'initial' || msg.type === 'whatsapp') whatsappMessages++;
          if (msg.type === 'email') emailMessages++;
          if (msg.type === 'followup' || msg.type === 'email_followup') followups++;
        });
      }
    });

    return { totalMessages, whatsappMessages, emailMessages, followups };
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMessageIcon = (type) => {
    switch (type) {
      case 'initial':
      case 'whatsapp':
        return <MessageSquare size={14} className="text-green-500" />;
      case 'email':
      case 'email_fallback':
        return <Mail size={14} className="text-blue-500" />;
      case 'followup':
      case 'email_followup':
        return <Send size={14} className="text-amber-500" />;
      default:
        return <MessageSquare size={14} className="text-slate-500" />;
    }
  };

  const stats = getMessageStats();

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
        <h1 className="text-2xl font-bold text-slate-900">Messages</h1>
        <p className="text-slate-500 mt-1">View all sent messages and conversation history</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <MessageSquare className="text-blue-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.totalMessages}</p>
              <p className="text-sm text-slate-500">Total Messages</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <MessageSquare className="text-green-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.whatsappMessages}</p>
              <p className="text-sm text-slate-500">WhatsApp</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Mail className="text-purple-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.emailMessages}</p>
              <p className="text-sm text-slate-500">Emails</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <Send className="text-amber-600" size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{stats.followups}</p>
              <p className="text-sm text-slate-500">Follow-ups</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="p-4 border-b border-slate-200">
              <h2 className="font-semibold text-slate-900 mb-3">Conversations</h2>
              <div className="space-y-2">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search conversations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="initial">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="followup">Follow-up</option>
                </select>
              </div>
            </div>

            <div className="max-h-[500px] overflow-y-auto">
              {getLeadsWithMessages().length === 0 ? (
                <div className="p-6 text-center text-slate-500">
                  <MessageSquare size={32} className="mx-auto mb-2 opacity-50" />
                  <p>No messages found</p>
                </div>
              ) : (
                getLeadsWithMessages().map((lead) => (
                  <button
                    key={lead.id}
                    onClick={() => setSelectedLead(lead)}
                    className={`w-full p-3 text-left border-b border-slate-100 hover:bg-slate-50 transition-colors ${
                      selectedLead?.id === lead.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-slate-900 truncate">
                          {lead.businessName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {lead.city} • {lead.category}
                        </p>
                      </div>
                      <div className="ml-2 flex flex-col items-end">
                        <span className="text-xs text-slate-400">
                          {lead.messages?.length || 0} messages
                        </span>
                        {lead.whatsappSent && (
                          <CheckCircle size={12} className="text-green-500 mt-1" />
                        )}
                      </div>
                    </div>
                    {lead.messages && lead.messages.length > 0 && (
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {lead.messages[lead.messages.length - 1]?.content?.substring(0, 50)}...
                      </p>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 h-full">
            {selectedLead ? (
              <>
                <div className="p-4 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Building2 size={20} className="text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{selectedLead.businessName}</h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin size={12} />
                          {selectedLead.city}
                        </span>
                        {selectedLead.phone && (
                          <span className="flex items-center gap-1">
                            <Phone size={12} />
                            {selectedLead.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 max-h-[500px] overflow-y-auto space-y-4">
                  {selectedLead.messages && selectedLead.messages.map((msg, idx) => (
                    <div key={idx} className="flex gap-3">
                      <div className="flex-shrink-0 mt-1">
                        {getMessageIcon(msg.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-slate-900 capitalize">
                            {msg.type === 'initial' ? 'WhatsApp Message' : 
                             msg.type === 'email_fallback' ? 'Email (Fallback)' : 
                             msg.type?.replace('_', ' ')}
                          </span>
                          {msg.to && (
                            <span className="text-xs text-slate-500">
                              to: {msg.to}
                            </span>
                          )}
                        </div>
                        <div className="bg-slate-50 rounded-lg p-3">
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                          <Clock size={12} />
                          {formatDate(msg.sentAt)}
                          {msg.status === 'sent' && (
                            <span className="flex items-center gap-1 text-green-500">
                              <CheckCircle size={12} />
                              Sent
                            </span>
                          )}
                          {msg.fallbackFrom && (
                            <span className="text-amber-500">
                              (Fallback from WhatsApp)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {(!selectedLead.messages || selectedLead.messages.length === 0) && (
                    <div className="text-center py-12 text-slate-500">
                      <MessageSquare size={32} className="mx-auto mb-2 opacity-50" />
                      <p>No messages for this lead</p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full min-h-[400px] text-slate-500">
                <div className="text-center">
                  <MessageSquare size={48} className="mx-auto mb-2 opacity-50" />
                  <p>Select a conversation to view messages</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Messages;
