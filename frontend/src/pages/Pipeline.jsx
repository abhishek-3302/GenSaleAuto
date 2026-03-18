import { useState, useEffect } from 'react';
import { leadsAPI, whatsappAPI } from '../services/api';
import { 
  Loader2, MessageSquare, Mail, Phone, MapPin, Star, 
  ChevronRight, GripVertical, Plus, X
} from 'lucide-react';

const Pipeline = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedLead, setDraggedLead] = useState(null);

  const columns = [
    { id: 'Open', title: 'Open', color: 'bg-blue-500' },
    { id: 'Qualified', title: 'Qualified', color: 'bg-amber-500' },
    { id: 'Proposal', title: 'Proposal', color: 'bg-purple-500' },
    { id: 'Won', title: 'Won', color: 'bg-green-500' },
    { id: 'Lost', title: 'Lost', color: 'bg-red-500' }
  ];

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await leadsAPI.getAll({ limit: 100 });
      setLeads(res.data.leads);
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (leadId, newStatus) => {
    try {
      await leadsAPI.updateStatus(leadId, { dealStatus: newStatus });
      fetchLeads();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleDragStart = (e, lead) => {
    setDraggedLead(lead);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, newStatus) => {
    e.preventDefault();
    if (draggedLead) {
      updateStatus(draggedLead.id, newStatus);
      setDraggedLead(null);
    }
  };

  const sendWhatsApp = async (leadId) => {
    try {
      await whatsappAPI.send(leadId);
      fetchLeads();
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
    }
  };

  const getColumnLeads = (status) => {
    if (status === 'Open') {
      return leads.filter(l => l.dealStatus === 'Open' || l.dealStatus === null);
    }
    return leads.filter(l => l.dealStatus === status);
  };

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
        <h1 className="text-2xl font-bold text-slate-900">Pipeline</h1>
        <p className="text-slate-500 mt-1">Manage your leads through the sales pipeline</p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map((column) => (
          <div
            key={column.id}
            className="flex-shrink-0 w-72"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, column.id)}
          >
            <div className={`${column.color} text-white px-4 py-2 rounded-t-lg flex items-center justify-between`}>
              <span className="font-semibold">{column.title}</span>
              <span className="bg-white/20 px-2 py-0.5 rounded text-sm">
                {getColumnLeads(column.id).length}
              </span>
            </div>
            <div className="bg-slate-100 rounded-b-lg p-2 min-h-[500px] max-h-[600px] overflow-y-auto">
              {getColumnLeads(column.id).map((lead) => (
                <div
                  key={lead.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, lead)}
                  className="bg-white rounded-lg p-3 mb-2 shadow-sm cursor-move hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-slate-900 text-sm">{lead.businessName}</h3>
                    <GripVertical size={16} className="text-slate-400" />
                  </div>
                  
                  <p className="text-xs text-slate-500 mb-2 capitalize">{lead.category}</p>
                  
                  <div className="flex items-center gap-1 text-xs text-slate-500 mb-2">
                    <MapPin size={12} />
                    {lead.city}
                    {lead.googleRating && (
                      <span className="ml-2 flex items-center text-amber-500">
                        <Star size={12} className="fill-current" />
                        {lead.googleRating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-xs text-slate-500 mb-3">
                    {lead.phoneNumber || lead.phone ? (
                      <Phone size={12} />
                    ) : null}
                    {lead.phoneNumber || lead.phone || 'No phone'}
                  </div>

                  {lead.dealStatus === 'Won' && lead.dealValue > 0 && (
                    <div className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-medium mb-2">
                      ₹{lead.dealValue.toLocaleString()}
                    </div>
                  )}

                  <div className="flex gap-1">
                    {(lead.phoneNumber || lead.phone) && !lead.whatsappSent && (
                      <button
                        onClick={() => sendWhatsApp(lead.id)}
                        className="p-1.5 text-blue-500 hover:bg-blue-50 rounded"
                        title="Send WhatsApp"
                      >
                        <MessageSquare size={14} />
                      </button>
                    )}
                    {lead.email && (
                      <button
                        className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded"
                        title="Send Email"
                      >
                        <Mail size={14} />
                      </button>
                    )}
                    {lead.website && (
                      <a
                        href={lead.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-purple-500 hover:bg-purple-50 rounded"
                        title="Visit Website"
                      >
                        <ChevronRight size={14} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 mb-2">💡 Drag and Drop Tips</h3>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Drag leads between columns to update their status</li>
          <li>• Click the action buttons to send WhatsApp or emails</li>
          <li>• View deal values in the Won column</li>
        </ul>
      </div>
    </div>
  );
};

export default Pipeline;
