import './globals.css';
import { LanguageProvider } from '../lib/i18n';
import { AuthProvider } from '../context/AuthContext';
import { DisasterProvider } from '../context/DisasterContext';
import { ToastProvider } from '../components/ToastNotification';
import { ToastBridge } from '../components/ToastBridge';

export const metadata = {
  title: 'DisasterSOS India — Emergency Operations Center',
  description: 'AI-verified disaster emergency response platform for India — real-time monitoring, coordination, and AI-powered decision support.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="font-body min-h-screen bg-[#070e1a] text-slate-200 antialiased">
        <AuthProvider>
          <DisasterProvider>
            <LanguageProvider>
              <ToastProvider>
                <ToastBridge />
                {children}
              </ToastProvider>
            </LanguageProvider>
          </DisasterProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
