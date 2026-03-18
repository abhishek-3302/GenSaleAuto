import { useState, useEffect } from 'react';
import { leadsAPI, whatsappAPI, emailAPI } from '../services/api';
import { Send, Loader2, CheckCircle, Clock, AlertCircle, RefreshCw, Mail } from 'lucide-react';

const Automation = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await leadsAPI.getAll({ limit: 50 });
      setLeads(res.data.leads);
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (leadId) => {
    setSendingId(leadId);
    try {
      await whatsappAPI.send(leadId);
      fetchLeads();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to send message');
    } finally {
      setSendingId(null);
    }
  };

  const sendFollowUp = async (leadId) => {
    setSendingId(leadId);
    try {
      await whatsappAPI.sendFollowup(leadId);
      fetchLeads();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to send follow-up');
    } finally {
      setSendingId(null);
    }
  };

  const sendEmail = async (leadId) => {
    setSendingId(leadId);
    try {
      await emailAPI.send(leadId);
      fetchLeads();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to send email');
    } finally {
      setSendingId(null);
    }
  };

  const sendEmailFollowUp = async (leadId) => {
    setSendingId(leadId);
    try {
      await emailAPI.sendFollowup(leadId);
      fetchLeads();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to send email follow-up');
    } finally {
      setSendingId(null);
    }
  };

  const filteredLeads = leads.filter(lead => {
    if (filter === 'pending') return !lead.whatsappSent;
    if (filter === 'sent') return lead.whatsappSent && lead.replyStatus === 'No Reply';
    if (filter === 'replied') return lead.replyStatus === 'Replied';
    if (filter === 'followup') return lead.whatsappSent && !lead.followUpSent && lead.replyStatus === 'No Reply';
    return true;
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Automation</h1>
        <p className="text-slate-500 mt-1">Manage your WhatsApp outreach and follow-ups</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 mb-6">
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'pending', label: 'Not Sent', icon: AlertCircle },
              { key: 'sent', label: 'Awaiting Reply', icon: Clock },
              { key: 'followup', label: 'Need Follow-up', icon: RefreshCw },
              { key: 'replied', label: 'Replied', icon: CheckCircle },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  filter === key
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-blue-500" size={40} />
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredLeads.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                No leads found in this category
              </div>
            ) : (
              filteredLeads.map((lead) => (
                <div key={lead.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <p className="font-medium text-slate-900">{lead.businessName}</p>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        lead.websiteStatus === 'Has Website' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {lead.websiteStatus}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500">{lead.city} • {lead.phone}</p>
                    {lead.whatsappSent && lead.whatsappSentAt && (
                      <p className="text-xs text-slate-400 mt-1">
                        Sent: {new Date(lead.whatsappSentAt).toLocaleString()}
                        {lead.followUpSent && <span className="ml-2 text-green-500">• Follow-up sent</span>}
                      </p>
                    )}
                  </div>
                   
                  <div className="flex items-center gap-2">
                    {!lead.whatsappSent ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => sendMessage(lead.id)}
                          disabled={sendingId === lead.id || !lead.phone}
                          className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                        >
                          {sendingId === lead.id ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            <Send size={18} />
                          )}
                          WhatsApp
                        </button>
                        {lead.email && (
                          <button
                            onClick={() => sendEmail(lead.id)}
                            disabled={sendingId === lead.id}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 disabled:opacity-50"
                          >
                            <Mail size={18} />
                            Email
                          </button>
                        )}
                      </div>
                    ) : lead.replyStatus === 'No Reply' && !lead.followUpSent ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => sendFollowUp(lead.id)}
                          disabled={sendingId === lead.id || !lead.phone}
                          className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:opacity-50"
                        >
                          {sendingId === lead.id ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            <RefreshCw size={18} />
                          )}
                          WhatsApp
                        </button>
                        {lead.email && (
                          <button
                            onClick={() => sendEmailFollowUp(lead.id)}
                            disabled={sendingId === lead.id}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50"
                          >
                            <Mail size={18} />
                            Email
                          </button>
                        )}
                      </div>
                    ) : lead.replyStatus === 'Replied' ? (
                      <span className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg">
                        <CheckCircle size={18} />
                        Replied
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-lg">
                        <Clock size={18} />
                        Awaiting Reply
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Automation;
