import { useState, useEffect } from 'react';
import { leadsAPI, quotationAPI } from '../services/api';
import { 
  Loader2, FileText, Download, Send, Building2, Mail, Phone,
  Sparkles, CheckCircle, CreditCard, Zap, Shield, Clock
} from 'lucide-react';

const QuotationAI = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [customPackages, setCustomPackages] = useState({
    basic: { name: 'Basic', price: 15000, features: [] },
    business: { name: 'Business', price: 25000, features: [] },
    premium: { name: 'Premium', price: 40000, features: [] }
  });
  const [showCustomize, setShowCustomize] = useState(false);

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

  const getFilteredLeads = () => {
    return leads.filter(lead => 
      lead.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.city.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const generateQuotation = async (leadId, packageType) => {
    setGenerating({ id: leadId, type: packageType });
    try {
      const packageData = customPackages[packageType.toLowerCase()];
      const res = await quotationAPI.generate({
        leadId,
        packageType: packageData.name,
        customAmount: packageData.price
      });
      
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      const lead = leads.find(l => l.id === leadId);
      link.setAttribute('download', `quotation-${lead?.businessName || 'client'}-${packageType}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error generating quotation:', error);
      alert('Failed to generate quotation');
    } finally {
      setGenerating(null);
    }
  };

  const packages = [
    {
      id: 'basic',
      name: 'Basic',
      price: customPackages.basic.price,
      icon: <CreditCard className="text-blue-500" size={24} />,
      color: 'blue',
      features: [
        '5 Pages Website',
        'Contact Form',
        'Basic SEO',
        'Mobile Responsive',
        '1 Year Domain & Hosting'
      ]
    },
    {
      id: 'business',
      name: 'Business',
      price: customPackages.business.price,
      icon: <Zap className="text-amber-500" size={24} />,
      color: 'amber',
      features: [
        '10 Pages Website',
        'CMS Admin Panel',
        'Advanced SEO',
        'Social Media Integration',
        'Google Analytics',
        '1 Year Domain & Hosting',
        'Priority Support'
      ]
    },
    {
      id: 'premium',
      name: 'Premium',
      price: customPackages.premium.price,
      icon: <Sparkles className="text-purple-500" size={24} />,
      color: 'purple',
      features: [
        'Unlimited Pages',
        'E-commerce Ready',
        'Advanced SEO',
        'Social Media Integration',
        'Analytics Dashboard',
        'Email Marketing',
        '2 Year Domain & Hosting',
        '24/7 Priority Support',
        'Custom Features'
      ]
    }
  ];

  const aiSuggestions = [
    { label: 'Hot Lead (High Budget)', condition: (l) => l.interested === 'Yes' && l.dealValue > 30000, suggestion: 'Recommend Premium Package' },
    { label: 'Has Website Already', condition: (l) => l.websiteStatus === 'Has Website', suggestion: 'Offer Upgrade/Redesign' },
    { label: 'New Business', condition: (l) => !l.website, suggestion: 'Start with Basic Package' },
    { label: 'High Rating', condition: (l) => l.googleRating >= 4, suggestion: 'Premium with E-commerce' }
  ];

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
        <h1 className="text-2xl font-bold text-slate-900">Quotation AI</h1>
        <p className="text-slate-500 mt-1">Generate professional quotations for your leads</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">Select Lead</h2>
              <span className="text-sm text-slate-500">{leads.length} leads available</span>
            </div>
            
            <div className="relative mb-4">
              <input
                type="text"
                placeholder="Search by business name or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2">
              {getFilteredLeads().slice(0, 10).map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => setSelectedLead(lead)}
                  className={`w-full p-3 text-left rounded-lg border transition-colors ${
                    selectedLead?.id === lead.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{lead.businessName}</p>
                      <p className="text-sm text-slate-500">{lead.category} • {lead.city}</p>
                    </div>
                    <div className="text-right">
                      {lead.interested === 'Yes' && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Interested</span>
                      )}
                      {lead.dealStatus === 'Won' && (
                        <p className="text-sm font-medium text-green-600">₹{lead.dealValue?.toLocaleString()}</p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {selectedLead && (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-900">Generate Quotation</h2>
                <button
                  onClick={() => setShowCustomize(!showCustomize)}
                  className="text-sm text-blue-500 hover:underline"
                >
                  {showCustomize ? 'Hide' : 'Customize'} Packages
                </button>
              </div>

              {showCustomize && (
                <div className="mb-4 p-4 bg-slate-50 rounded-lg space-y-3">
                  <p className="text-sm font-medium text-slate-700">Customize Package Prices</p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-slate-500">Basic Price</label>
                      <input
                        type="number"
                        value={customPackages.basic.price}
                        onChange={(e) => setCustomPackages({
                          ...customPackages,
                          basic: { ...customPackages.basic, price: parseInt(e.target.value) }
                        })}
                        className="w-full px-2 py-1 border rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500">Business Price</label>
                      <input
                        type="number"
                        value={customPackages.business.price}
                        onChange={(e) => setCustomPackages({
                          ...customPackages,
                          business: { ...customPackages.business, price: parseInt(e.target.value) }
                        })}
                        className="w-full px-2 py-1 border rounded text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500">Premium Price</label>
                      <input
                        type="number"
                        value={customPackages.premium.price}
                        onChange={(e) => setCustomPackages({
                          ...customPackages,
                          premium: { ...customPackages.premium, price: parseInt(e.target.value) }
                        })}
                        className="w-full px-2 py-1 border rounded text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`border rounded-xl p-4 hover:shadow-lg transition-shadow cursor-pointer ${
                      pkg.color === 'blue' ? 'border-blue-200 hover:border-blue-400' :
                      pkg.color === 'amber' ? 'border-amber-200 hover:border-amber-400' :
                      'border-purple-200 hover:border-purple-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <div className={`p-2 rounded-lg ${
                        pkg.color === 'blue' ? 'bg-blue-100' :
                        pkg.color === 'amber' ? 'bg-amber-100' :
                        'bg-purple-100'
                      }`}>
                        {pkg.icon}
                      </div>
                      <h3 className="font-semibold text-slate-900">{pkg.name}</h3>
                    </div>
                    
                    <p className="text-2xl font-bold text-slate-900 mb-3">
                      ₹{pkg.price.toLocaleString()}
                    </p>

                    <ul className="space-y-1 mb-4">
                      {pkg.features.slice(0, 4).map((feature, idx) => (
                        <li key={idx} className="text-xs text-slate-600 flex items-center gap-1">
                          <CheckCircle size={12} className="text-green-500" />
                          {feature}
                        </li>
                      ))}
                      {pkg.features.length > 4 && (
                        <li className="text-xs text-slate-500">
                          + {pkg.features.length - 4} more features
                        </li>
                      )}
                    </ul>

                    <button
                      onClick={() => generateQuotation(selectedLead.id, pkg.id)}
                      disabled={generating?.id === selectedLead.id}
                      className={`w-full py-2 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                        pkg.color === 'blue' ? 'bg-blue-500 text-white hover:bg-blue-600' :
                        pkg.color === 'amber' ? 'bg-amber-500 text-white hover:bg-amber-600' :
                        'bg-purple-500 text-white hover:bg-purple-600'
                      } disabled:opacity-50`}
                    >
                      {generating?.id === selectedLead.id && generating?.type === pkg.id ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <Download size={16} />
                      )}
                      Download PDF
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {selectedLead && (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900 mb-3">Lead Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Building2 size={14} className="text-slate-400" />
                  <span className="text-slate-600">{selectedLead.businessName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-slate-400" />
                  <span className="text-slate-600">{selectedLead.phone || selectedLead.phoneNumber || 'N/A'}</span>
                </div>
                {selectedLead.email && (
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="text-slate-400" />
                    <span className="text-slate-600">{selectedLead.email}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl p-4 text-white">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={20} />
              <h3 className="font-semibold">AI Suggestions</h3>
            </div>
            <div className="space-y-2">
              {aiSuggestions.map((suggestion, idx) => {
                const matches = selectedLead && suggestion.condition(selectedLead);
                return (
                  <div 
                    key={idx} 
                    className={`text-sm p-2 rounded-lg ${
                      matches ? 'bg-white/20' : 'bg-white/10 opacity-50'
                    }`}
                  >
                    <p className="font-medium">{suggestion.label}</p>
                    <p className="text-xs text-white/80">{suggestion.suggestion}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="font-semibold text-slate-900 mb-3">What's Included</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <Shield size={16} className="text-green-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Professional PDF</p>
                  <p className="text-xs text-slate-500">High-quality branded quotation</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock size={16} className="text-blue-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Instant Download</p>
                  <p className="text-xs text-slate-500">Ready to send immediately</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Zap size={16} className="text-amber-500 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">AI Pricing</p>
                  <p className="text-xs text-slate-500">Customizable packages</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuotationAI;
