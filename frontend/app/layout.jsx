import './globals.css';
import { LanguageProvider } from '../lib/i18n';
import Navbar from '../components/Navbar';

export const metadata = {
  title: 'DisasterSOS India',
  description: 'AI-verified disaster emergency response for India — report, verify, respond.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-body min-h-screen bg-ink text-mist">
        <LanguageProvider>
          <Navbar />
          <main>{children}</main>
        </LanguageProvider>
      </body>
    </html>
  );
}
