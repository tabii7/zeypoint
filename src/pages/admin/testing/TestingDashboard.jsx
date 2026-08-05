import React, { useEffect, useState, useMemo } from 'react';
import { api } from '@/api/apiClient';
import AdminPageHeader from '@/components/zeypoint/AdminPageHeader';
import TestingNav from '@/components/zeypoint/TestingNav';
import { TEST_STATUS, SEVERITY, DEFECT_STATUS } from '@/lib/testingUtils';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { CheckCircle2, XCircle, AlertTriangle, Bug, PlayCircle, PauseCircle, RefreshCw, Rocket } from 'lucide-react';

const CHART = ['#6366f1', '#10b981', '#ef4444', '#f59e0b', '#6b7280', '#8b5cf6', '#0ea5e9', '#ec4899'];

export default function TestingDashboard() {
  const [cases, setCases] = useState([]);
  const [defects, setDefects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.entities.TestCase.list('-created_date', 500).catch(() => []),
      api.entities.Defect.list('-created_date', 500).catch(() => []),
    ]).then(([c, d]) => { setCases(c || []); setDefects(d || []); setLoading(false); });
  }, []);

  const stats = useMemo(() => {
    const by = (arr, key) => arr.reduce((m, x) => { const k = x[key] || 'Unknown'; m[k] = (m[k] || 0) + 1; return m; }, {});
    const statusCount = by(cases, 'status');
    const openDefects = defects.filter(d => !['Closed', 'Rejected', 'Duplicate', 'Deferred'].includes(d.status));
    const passed = statusCount['Passed'] || 0;
    const failed = statusCount['Failed'] || 0;
    const executed = cases.filter(c => !['Not Started', 'Skipped'].includes(c.status)).length;
    const passRate = executed ? Math.round((passed / executed) * 100) : 0;
    return {
      total: cases.length,
      notStarted: statusCount['Not Started'] || 0,
      inProgress: statusCount['In Progress'] || 0,
      passed, failed,
      blocked: statusCount['Blocked'] || 0,
      retest: (statusCount['Retest Required'] || 0) + (statusCount['Failed After Retest'] || 0),
      openDefects: openDefects.length,
      critical: openDefects.filter(d => d.severity === 'Critical').length,
      high: openDefects.filter(d => d.severity === 'High').length,
      passRate, failRate: executed ? 100 - passRate : 0,
      byModule: by(cases, 'module'),
      bySeverity: by(defects, 'severity'),
      byStatus: by(defects, 'status'),
      byRole: by(cases, 'user_role'),
      byPlatform: by(cases, 'platform'),
    };
  }, [cases, defects]);

  const cards = [
    { label: 'Total Test Cases', value: stats.total, icon: ListIcon, tone: 'indigo' },
    { label: 'Not Started', value: stats.notStarted, icon: PauseCircle, tone: 'gray' },
    { label: 'In Progress', value: stats.inProgress, icon: PlayCircle, tone: 'blue' },
    { label: 'Passed', value: stats.passed, icon: CheckCircle2, tone: 'green' },
    { label: 'Failed', value: stats.failed, icon: XCircle, tone: 'red' },
    { label: 'Blocked', value: stats.blocked, icon: AlertTriangle, tone: 'amber' },
    { label: 'Retest Required', value: stats.retest, icon: RefreshCw, tone: 'orange' },
    { label: 'Open Defects', value: stats.openDefects, icon: Bug, tone: 'purple' },
    { label: 'Critical Defects', value: stats.critical, icon: AlertTriangle, tone: 'red' },
    { label: 'High-Priority Defects', value: stats.high, icon: AlertTriangle, tone: 'orange' },
  ];

  const pieData = [
    { name: 'Passed', value: stats.passed },
    { name: 'Failed', value: stats.failed },
    { name: 'Not Started', value: stats.notStarted },
    { name: 'In Progress', value: stats.inProgress },
    { name: 'Blocked', value: stats.blocked },
  ].filter(d => d.value > 0);

  const moduleData = Object.entries(stats.byModule).map(([k, v]) => ({ name: k, cases: v }));
  const severityData = Object.entries(stats.bySeverity).map(([k, v]) => ({ name: k, count: v }));
  const roleData = Object.entries(stats.byRole).map(([k, v]) => ({ name: k, count: v }));

  return (
    <>
      <AdminPageHeader title="Functional Testing Center" subtitle="Expected vs Actual — a test passes only when the actual result matches the expected result." />
      <TestingNav />
      <div className="p-4 space-y-5">
        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" /></div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {cards.map(c => <StatCard key={c.label} {...c} />)}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard title="Pass / Fail Rate">
                <div className="flex items-center gap-4">
                  <ResponsiveContainer width="50%" height={180}>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} label>
                        {pieData.map((_, i) => <Cell key={i} fill={CHART[i % CHART.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-green-500" /> Pass Rate: <b>{stats.passRate}%</b></div>
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-red-500" /> Fail Rate: <b>{stats.failRate}%</b></div>
                    <div className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-indigo-500" /> Executed: <b>{stats.passed + stats.failed}</b></div>
                  </div>
                </div>
              </ChartCard>

              <ChartCard title="Tests by Module">
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={moduleData} layout="vertical" margin={{ left: 20 }}>
                    <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
                    <Tooltip /><Bar dataKey="cases" fill="#6366f1" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Defects by Severity">
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={severityData}>
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} />
                    <Tooltip /><Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Testing by User Role">
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={roleData}>
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={50} />
                    <YAxis allowDecimals={false} />
                    <Tooltip /><Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="text-sm font-bold text-gray-800 mb-3">Defects by Status</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(stats.byStatus).map(([k, v]) => (
                  <span key={k} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${DEFECT_STATUS[k] || 'bg-gray-100'}`}>{k}: {v}</span>
                ))}
                {Object.keys(stats.byStatus).length === 0 && <span className="text-xs text-gray-400">No defects recorded.</span>}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function StatCard({ label, value, icon: Icon, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600', gray: 'bg-gray-100 text-gray-600',
    blue: 'bg-blue-50 text-blue-600', green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-600',
    orange: 'bg-orange-50 text-orange-600', purple: 'bg-purple-50 text-purple-600',
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-gray-500">{label}</span>
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${tones[tone]}`}><Icon className="w-4 h-4" /></div>
      </div>
      <p className="text-2xl font-extrabold text-gray-900 mt-1">{value}</p>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="text-sm font-bold text-gray-800 mb-3">{title}</h3>
      {children}
    </div>
  );
}

function ListIcon(props) { return <PlayCircle {...props} />; }