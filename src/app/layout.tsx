import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { CommandPaletteProvider } from '@/context/CommandPaletteContext';
import Navbar from '@/components/Navbar';
import CommandPalette from '@/components/CommandPalette';
import { Toaster } from 'react-hot-toast';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'InkFlow AI | Futuristic Blogging Platform',
  description: 'An innovative cyberpunk blogging platform with social features, nested threaded comments, and a rich markdown typing experience.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-full flex flex-col bg-cyber-bg text-gray-100 antialiased`}>
        <ThemeProvider>
          <AuthProvider>
            <CommandPaletteProvider>
              
              {/* Event-driven notifications layer */}
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: 'rgba(9, 9, 14, 0.9)',
                    color: '#fff',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    backdropFilter: 'blur(8px)',
                  },
                }}
              />
              
              {/* Shell Header */}
              <Navbar />

              {/* Central canvas grid */}
              <div className="cyber-grid min-h-screen flex flex-col flex-1 relative">
                {/* Visual scanline effect */}
                <div className="scanline" />
                <main className="flex-1 w-full mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 relative z-10">
                  {children}
                </main>
              </div>

              {/* Hidden Global Dialog Command Palette (Ctrl+K) */}
              <CommandPalette />

            </CommandPaletteProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
