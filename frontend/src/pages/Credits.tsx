import { useEffect, useState } from 'react';
import { CreditCard, ShieldCheck, Wallet, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpay(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Razorpay checkout.'));
    document.body.appendChild(script);
  });
}

export default function Credits() {
  const [settings, setSettings] = useState<any>(null);
  const [balance, setBalance] = useState(0);
  const [customer, setCustomer] = useState({ customer_name: '', customer_phone: '' });
  const [busy, setBusy] = useState('');

  useEffect(() => {
    Promise.all([api.billingSettings(), api.billingBalance()])
      .then(([s, b]) => {
        setSettings(s);
        setBalance(Number(b?.balance || 0));
      })
      .catch((e: any) => toast.error(e.message));
  }, []);

  const buyPlan = async (plan: any) => {
    if (!settings?.razorpay_configured) {
      toast.error('Razorpay is not configured yet.');
      return;
    }
    setBusy(plan.id);
    try {
      await loadRazorpay();
      const orderData = await api.createRazorpayOrder({ plan_id: plan.id, ...customer });
      const order = orderData.order;
      const razorpay = new window.Razorpay({
        key: orderData.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'CKT Agency',
        description: `${plan.label} credit top-up`,
        order_id: order.id,
        prefill: {
          name: customer.customer_name,
          contact: customer.customer_phone,
        },
        theme: { color: '#0f766e' },
        handler: async (response: any) => {
          await api.verifyRazorpayPayment({ ...response, plan_id: plan.id, ...customer });
          const fresh = await api.billingBalance(customer.customer_phone || undefined);
          setBalance(Number(fresh?.balance || 0));
          toast.success('Credits added successfully');
        },
      });
      razorpay.open();
    } catch (e: any) {
      toast.error(e.message || 'Payment could not be started.');
    } finally {
      setBusy('');
    }
  };

  if (!settings) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text3)', paddingTop: 60, justifyContent: 'center' }}>
        <span className="spinner" /> Loading credits...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="page-hero">
        <div>
          <h1 className="section-title" style={{ fontSize: 28 }}>Credits</h1>
          <p style={{ color: 'var(--text2)', maxWidth: 560, marginTop: 6 }}>
            Top up call credits securely with Razorpay. Calls are billed at Rs {settings.call_rate_inr_per_minute}/minute.
          </p>
        </div>
        <div className="balance-tile">
          <Wallet size={20} />
          <div>
            <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Available Credits</div>
            <div className="font-display" style={{ fontSize: 30, fontWeight: 800 }}>Rs {balance}</div>
          </div>
        </div>
      </div>

      <div className="card accent-card" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20, alignItems: 'center' }}>
        <div>
          <div className="badge badge-green"><ShieldCheck size={12} /> Secure Checkout</div>
          <h2 className="font-display" style={{ fontSize: 22, marginTop: 12 }}>Buy credits before running campaigns</h2>
          <p style={{ color: 'var(--text2)', marginTop: 6 }}>
            Payment secrets stay on the backend. The browser only receives the Razorpay checkout order and public key.
          </p>
        </div>
        <div style={{ display: 'grid', gap: 12 }}>
          <input
            value={customer.customer_name}
            onChange={e => setCustomer(c => ({ ...c, customer_name: e.target.value }))}
            placeholder="Customer name"
          />
          <input
            value={customer.customer_phone}
            onChange={e => setCustomer(c => ({ ...c, customer_phone: e.target.value }))}
            placeholder="+91 customer phone"
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        {settings.plans.map((plan: any) => (
          <div key={plan.id} className="card plan-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="font-display" style={{ fontWeight: 800, fontSize: 18 }}>{plan.label}</div>
              <Zap size={18} style={{ color: 'var(--accent)' }} />
            </div>
            <div style={{ marginTop: 18 }}>
              <span className="font-display" style={{ fontSize: 34, fontWeight: 800 }}>Rs {plan.amount_inr}</span>
              <div style={{ color: 'var(--text3)', fontSize: 12 }}>Adds {plan.minutes} minutes of voice calling</div>
            </div>
            <button className="btn btn-primary" disabled={busy === plan.id} onClick={() => buyPlan(plan)} style={{ width: '100%', justifyContent: 'center', marginTop: 18 }}>
              {busy === plan.id ? <span className="spinner" /> : <CreditCard size={15} />}
              Buy Credits
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
