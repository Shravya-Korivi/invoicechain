import { useEffect, useMemo, useState } from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { BarChart3, Landmark, ShieldCheck, DollarSign, FileText, Truck, BriefcaseBusiness, UserCircle2, LogOut, ChevronRight, CheckCircle2, CircleAlert, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const DEMO_USERS = [
  { email: 'supplier@invoicechain.local', password: 'demo123', role: 'supplier' },
  { email: 'buyer@invoicechain.local', password: 'demo123', role: 'buyer' },
  { email: 'financier1@invoicechain.local', password: 'demo123', role: 'financier' },
  { email: 'admin@invoicechain.local', password: 'demo123', role: 'admin' }
];

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const api = {
  async request(path, options = {}) {
    const token = localStorage.getItem('invoicechain-token');
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${API_BASE_URL}/api${path}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }
};

function formatCurrency(paise) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format((Number(paise || 0) / 100));
}

function formatPaise(paise) {
  return `${Number(paise || 0).toLocaleString('en-IN')} paise`;
}

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_USERS[0].email);
  const [password, setPassword] = useState(DEMO_USERS[0].password);
  const [error, setError] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    try {
      const res = await api.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      localStorage.setItem('invoicechain-token', res.token);
      localStorage.setItem('invoicechain-user', JSON.stringify(res.user));
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-panel">
        <div className="brand-block">
          <div className="brand-mark">IC</div>
          <div>
            <p className="eyebrow">Drunix-backed financing</p>
            <h1>InvoiceChain</h1>
          </div>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <div className="error-box">{error}</div>}
          <button type="submit">Sign in</button>
        </form>

        <div className="demo-list">
          <p>Demo identities</p>
          <ul>
            {DEMO_USERS.map((user) => (
              <li key={user.email}><span>{user.role}</span><code>{user.email}</code></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Sidebar({ user, onLogout }) {
  const links = [
    { to: '/dashboard', label: 'Overview', icon: BarChart3 },
    { to: '/invoices', label: 'Invoices', icon: FileText },
    { to: '/financing', label: 'Financing', icon: DollarSign },
    { to: '/audit', label: 'Audit', icon: Activity }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand-mini">IC</div>
        <div>
          <strong>InvoiceChain</strong>
          <small>{user?.org || 'Network'}</small>
        </div>
      </div>
      <nav>
        {links.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to}><Icon size={16} /> {label}</Link>
        ))}
      </nav>
      <button onClick={onLogout} className="ghost-button"><LogOut size={16}/>Logout</button>
    </aside>
  );
}

function DashboardShell({ user, children }) {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('invoicechain-token');
    if (!token) navigate('/');
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem('invoicechain-token');
    localStorage.removeItem('invoicechain-user');
    navigate('/');
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="main-panel">
        <header className="topbar">
          <div>
            <p className="eyebrow">Network operator</p>
            <h2>Invoice financing control centre</h2>
          </div>
          <div className="user-pill">
            <UserCircle2 size={18} />
            <span>{user?.name}</span>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="stat-card">
      <div className="icon-wrap"><Icon size={18} /></div>
      <div>
        <small>{title}</small>
        <h3>{value}</h3>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function OverviewPage() {
  const [summary, setSummary] = useState(null);
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    async function load() {
      const [s, inv] = await Promise.all([
        api.request('/dashboard/summary'),
        api.request('/invoices')
      ]);
      setSummary(s);
      setInvoices(inv);
    }
    load().catch(() => {});
  }, []);

  const chartData = useMemo(() => {
    const statusMap = { ISSUED: 0, ACCEPTED: 0, OFFERED: 0, FINANCED: 0, SETTLED: 0, DISPUTED: 0 };
    for (const invoice of invoices) {
      statusMap[invoice.status] = (statusMap[invoice.status] || 0) + 1;
    }
    return Object.entries(statusMap).map(([name, value]) => ({ name, value }));
  }, [invoices]);

  if (!summary) return <div className="page-card">Loading dashboard…</div>;

  return (
    <div className="content-stack">
      <div className="stats-grid">
        <StatCard title="Total invoices" value={summary.totalInvoices} subtitle="On-chain records" icon={FileText} />
        <StatCard title="Accepted" value={summary.accepted || 0} subtitle="Buyer verified" icon={ShieldCheck} />
        <StatCard title="Financed" value={summary.financed || 0} subtitle="Advance issued" icon={DollarSign} />
        <StatCard title="Settled" value={summary.settled || 0} subtitle="Completed" icon={CheckCircle2} />
      </div>

      <div className="panel-grid">
        <div className="page-card chart-card">
          <div className="section-heading">
            <h3>Invoice lifecycle</h3>
          </div>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#2b6eea" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="page-card">
          <div className="section-heading">
            <h3>Network metrics</h3>
          </div>
          <ul className="metric-list">
            <li><span>Total value</span><strong>{formatCurrency(summary.totalValuePaise)}</strong></li>
            <li><span>Financing volume</span><strong>{formatCurrency(summary.financedVolumePaise)}</strong></li>
            <li><span>Duplicate attempts rejected</span><strong>{summary.duplicateAttemptsRejected || 0}</strong></li>
            <li><span>Disputed</span><strong>{summary.disputed || 0}</strong></li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function InvoicesPage({ user }) {
  const [invoices, setInvoices] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [disputeReason, setDisputeReason] = useState({});
  const [form, setForm] = useState({
    buyerId: 'buyer-1',
    buyerGSTIN: '27CCCCA0000C3Z3',
    invoiceNumber: '',
    invoiceDate: '2026-12-01',
    dueDate: '2027-01-31',
    currency: 'INR',
    invoiceAmount: '250000',
    taxAmount: '45000',
    gstIRN: '',
    documentReference: 'docs/invoice.pdf'
  });

  async function load() {
    setInvoices(await api.request('/invoices'));
  }

  useEffect(() => {
    load().catch(() => setInvoices([]));
  }, []);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function registerInvoice(event) {
    event.preventDefault();
    setError('');
    try {
      await api.request('/invoices', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          supplierId: user.id,
          supplierGSTIN: user.gstin
        })
      });
      setShowForm(false);
      setForm((current) => ({ ...current, invoiceNumber: '', gstIRN: '' }));
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function acceptInvoice(invoiceId) {
    setError('');
    try {
      await api.request(`/invoices/${invoiceId}/accept`, { method: 'POST', body: '{}' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function disputeInvoice(invoiceId) {
    setError('');
    try {
      await api.request(`/invoices/${invoiceId}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason[invoiceId] || 'Buyer flagged a dispute.' })
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="content-stack">
      {error && <div className="error-box">{error}</div>}
      {showForm && (
        <form className="page-card action-form" onSubmit={registerInvoice}>
          <div className="section-heading"><h3>Register invoice</h3></div>
          <div className="form-grid">
            <label>Invoice number<input name="invoiceNumber" value={form.invoiceNumber} onChange={updateField} required /></label>
            <label>GST IRN<input name="gstIRN" value={form.gstIRN} onChange={updateField} /></label>
            <label>Invoice date<input type="date" name="invoiceDate" value={form.invoiceDate} onChange={updateField} required /></label>
            <label>Due date<input type="date" name="dueDate" value={form.dueDate} onChange={updateField} required /></label>
            <label>Amount (INR)<input type="number" name="invoiceAmount" value={form.invoiceAmount} onChange={updateField} required /></label>
            <label>Tax (INR)<input type="number" name="taxAmount" value={form.taxAmount} onChange={updateField} required /></label>
          </div>
          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="primary-button small">Register on UMI</button>
          </div>
        </form>
      )}
    <div className="page-card">
      <div className="section-heading">
        <h3>Invoice ledger</h3>
        {(user.role === 'supplier' || user.role === 'admin') && (
          <button className="primary-button small" onClick={() => setShowForm(true)}>Register invoice</button>
        )}
      </div>
      <table className="data-table">
        <thead>
          <tr>
            <th>Invoice</th>
            <th>Supplier</th>
            <th>Buyer</th>
            <th>Status</th>
            <th>Amount</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td>{invoice.invoiceNumber}</td>
              <td>{invoice.supplierGSTIN}</td>
              <td>{invoice.buyerGSTIN}</td>
              <td><span className={`status-badge ${invoice.status.toLowerCase()}`}>{invoice.status}</span></td>
              <td>{formatCurrency(invoice.invoiceAmountPaise)}</td>
              <td>
                {(user.role === 'buyer' || user.role === 'admin') && invoice.status === 'ISSUED' && (
                  <div className="table-actions">
                    <button className="secondary-button small" onClick={() => acceptInvoice(invoice.id)}>Accept</button>
                    <button className="danger-button small" onClick={() => disputeInvoice(invoice.id)}>Dispute</button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </div>
  );
}

function FinancingPage({ user }) {
  const [bids, setBids] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [error, setError] = useState('');
  const [bidForm, setBidForm] = useState({ invoiceId: '', annualRateBps: '1000', feesPaise: '5000', advancePaise: '22000000' });

  async function load() {
    const [bidRows, invoiceRows] = await Promise.all([
      api.request('/financiers/bids'),
      api.request('/invoices')
    ]);
    setBids(bidRows);
    setInvoices(invoiceRows);
  }

  useEffect(() => {
    load().catch(() => setError('Unable to load financing data.'));
  }, []);

  async function placeBid(event) {
    event.preventDefault();
    setError('');
    try {
      await api.request(`/invoices/${bidForm.invoiceId}/offer`, {
        method: 'POST',
        body: JSON.stringify({
          annualRateBps: Number(bidForm.annualRateBps),
          feesPaise: Number(bidForm.feesPaise),
          advancePaise: Number(bidForm.advancePaise),
          bidExpiry: '2027-01-31T00:00:00.000Z'
        })
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function financeInvoice(bid) {
    setError('');
    try {
      await api.request(`/invoices/${bid.invoiceId}/finance`, {
        method: 'POST',
        body: JSON.stringify({
          bidId: bid.id,
          financierId: bid.financierId,
          financingAmountPaise: bid.privateTerms.advancePaise
        })
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function settleInvoice(bid) {
    setError('');
    try {
      const payment = await api.request(`/invoices/${bid.invoiceId}/payment/initiate`, {
        method: 'POST',
        body: JSON.stringify({
          paymentReference: `WCBDC-PAY-${Date.now()}`,
          amountPaise: bid.privateTerms.advancePaise
        })
      });
      await api.request(`/invoices/${bid.invoiceId}/payment/confirm`, {
        method: 'POST',
        body: JSON.stringify({
          paymentReference: payment.paymentReference,
          success: true,
          message: 'Payment confirmed through UMI DvP.'
        })
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="content-stack">
      {error && <div className="error-box">{error}</div>}
      {(user.role === 'financier' || user.role === 'admin') && (
        <form className="page-card action-form" onSubmit={placeBid}>
          <div className="section-heading"><h3>Place confidential bid</h3></div>
          <div className="form-grid">
            <label>Invoice
              <select value={bidForm.invoiceId} onChange={(event) => setBidForm((current) => ({ ...current, invoiceId: event.target.value }))} required>
                <option value="">Select accepted invoice</option>
                {invoices.filter((invoice) => ['ACCEPTED', 'OFFERED'].includes(invoice.status)).map((invoice) => (
                  <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber}</option>
                ))}
              </select>
            </label>
            <label>Annual rate (bps)<input type="number" value={bidForm.annualRateBps} onChange={(event) => setBidForm((current) => ({ ...current, annualRateBps: event.target.value }))} /></label>
            <label>Fees (paise)<input type="number" value={bidForm.feesPaise} onChange={(event) => setBidForm((current) => ({ ...current, feesPaise: event.target.value }))} /></label>
            <label>Advance (paise)<input type="number" value={bidForm.advancePaise} onChange={(event) => setBidForm((current) => ({ ...current, advancePaise: event.target.value }))} /></label>
          </div>
          <div className="form-actions"><button type="submit" className="primary-button small">Place bid</button></div>
        </form>
      )}
      <div className="page-card">
      <div className="section-heading">
        <h3>Confidential bid ledger</h3>
      </div>
      <table className="data-table">
        <thead>
          <tr>
            <th>Bid</th>
            <th>Invoice</th>
            <th>Financier</th>
            <th>Status</th>
            <th>Private terms</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {bids.map((bid) => (
            <tr key={bid.id}>
              <td>{bid.id}</td>
              <td>{bid.invoiceNumber || bid.invoiceId}</td>
              <td>{bid.financierId}</td>
              <td><span className="status-badge open">{bid.status}</span></td>
              <td>{bid.privateTerms?.redacted ? 'Hidden' : JSON.stringify(bid.privateTerms)}</td>
              <td>
                {!bid.privateTerms?.redacted && (
                  <div className="table-actions">
                    {bid.status === 'OPEN' && (
                      <button className="secondary-button small" onClick={() => financeInvoice(bid)}>Finance</button>
                    )}
                    {bid.status === 'ACCEPTED' && (
                      <button className="primary-button small" onClick={() => settleInvoice(bid)}>Settle DvP</button>
                    )}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </div>
  );
}

function AuditPage() {
  const [events, setEvents] = useState([]);
  useEffect(() => {
    api.request('/dashboard/recent-transactions').then(setEvents).catch(() => setEvents([]));
  }, []);

  return (
    <div className="page-card">
      <div className="section-heading">
        <h3>Audit trail</h3>
      </div>
      <ul className="event-list">
        {events.map((event) => (
          <li key={event.id}>
            <div className="event-dot"></div>
            <div>
              <strong>{event.type}</strong>
              <p>{event.message}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AppShell() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('invoicechain-user') || 'null'));

  useEffect(() => {
    const saved = localStorage.getItem('invoicechain-user');
    if (saved) setUser(JSON.parse(saved));
  }, []);

  if (!user) return <Navigate to="/" replace />;

  return (
    <DashboardShell user={user}>
      <Routes>
        <Route path="/dashboard" element={<OverviewPage />} />
        <Route path="/invoices" element={<InvoicesPage user={user} />} />
        <Route path="/financing" element={<FinancingPage user={user} />} />
        <Route path="/audit" element={<AuditPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </DashboardShell>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/*" element={<AppShell />} />
    </Routes>
  );
}
