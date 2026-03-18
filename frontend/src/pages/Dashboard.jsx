import { useState, useEffect } from 'react';
import { dashboardAPI } from '../services/api';
import { Users, MessageSquare, Reply, Trophy, DollarSign, TrendingUp, Loader2 } from 'lucide-react';

const StatsCard = ({ title, value, icon: Icon, color, trend }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="text-3xl font-bold text-slate-900 mt-2">{value}</p>
        {trend && (
          <p className={`text-sm mt-2 ${trend > 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            <TrendingUp size={14} className="inline mr-1" />
            {trend > 0 ? '+' : ''}{trend}% from last month
          </p>
        )}
      </div>
      <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={28} className="text-white" />
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await dashboardAPI.getStats();
      setStats(res.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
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
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Overview of your lead generation performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Leads"
          value={stats?.totalLeads || 0}
          icon={Users}
          color="bg-blue-500"
        />
        <StatsCard
          title="Messages Sent"
          value={stats?.messagesSent || 0}
          icon={MessageSquare}
          color="bg-emerald-500"
        />
        <StatsCard
          title="Replies Received"
          value={stats?.repliesReceived || 0}
          icon={Reply}
          color="bg-amber-500"
        />
        <StatsCard
          title="Deals Won"
          value={stats?.dealsWon || 0}
          icon={Trophy}
          color="bg-purple-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Revenue Overview</h3>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-green-100 flex items-center justify-center">
              <DollarSign size={32} className="text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Revenue</p>
              <p className="text-3xl font-bold text-slate-900">
                ₹{(stats?.revenue || 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Leads by Category</h3>
          <div className="space-y-3">
            {stats?.leadsByCategory?.length > 0 ? (
              stats.leadsByCategory.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-slate-600 capitalize">{item._id || 'Unknown'}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${(item.count / stats.totalLeads) * 100}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium text-slate-900">{item.count}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-slate-500 text-sm">No leads yet</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Leads by City</h3>
          <div className="space-y-3">
            {stats?.leadsByCity?.length > 0 ? (
              stats.leadsByCity.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-slate-600">{item._id || 'Unknown'}</span>
                  <span className="text-sm font-medium text-slate-900">{item.count}</span>
                </div>
              ))
            ) : (
              <p className="text-slate-500 text-sm">No leads yet</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Conversion Funnel</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600">Leads Collected</span>
                <span className="font-medium text-slate-900">{stats?.totalLeads || 0}</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full w-full" />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600">Messages Sent</span>
                <span className="font-medium text-slate-900">{stats?.messagesSent || 0}</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${stats?.totalLeads ? (stats.messagesSent / stats.totalLeads) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600">Replies Received</span>
                <span className="font-medium text-slate-900">{stats?.repliesReceived || 0}</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${stats?.messagesSent ? (stats.repliesReceived / stats.messagesSent) * 100 : 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600">Deals Closed</span>
                <span className="font-medium text-slate-900">{stats?.dealsWon || 0}</span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-purple-500 rounded-full"
                  style={{ width: `${stats?.repliesReceived ? (stats.dealsWon / stats.repliesReceived) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
