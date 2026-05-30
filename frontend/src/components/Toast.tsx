import { Toaster } from 'react-hot-toast';

export default function Toast() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: 'var(--surface2)',
          border: '1px solid var(--border2)',
          color: 'var(--text)',
          fontSize: 13,
          borderRadius: 8,
        },
        success: { iconTheme: { primary: '#4ade80', secondary: 'transparent' } },
        error: { iconTheme: { primary: '#f87171', secondary: 'transparent' } },
      }}
    />
  );
}
