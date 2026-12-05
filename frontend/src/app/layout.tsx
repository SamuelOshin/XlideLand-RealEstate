import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { NextAuthProvider } from "@/components/providers/NextAuthProvider";
import { NavigationLoadingProvider } from "@/contexts/NavigationLoadingContext";
import { Toaster } from "sonner";
import ConditionalLayout from "@/components/layout/ConditionalLayout";
import LoadingBar from "@/components/ui/LoadingBar";
import InstantLoadingBar from "@/components/ui/InstantLoadingBar";
import LiveChat from "@/components/chat/LiveChat";
import { ReactQueryProvider } from "@/components/providers/ReactQueryProvider";
import ChatProvider from "@/components/providers/ChatProvider";

// Import auth debug utilities in development
if (process.env.NODE_ENV === 'development') {
  import('@/lib/auth-debug')
}

// Fallback font variables for builds without Google Fonts access
const inter = {
  variable: "--font-inter",
};

const playfair = {
  variable: "--font-playfair",
};

export const metadata: Metadata = {
  title: {
    default: "XlideLand | Property in Lagos & Abuja",
    template: "%s | XlideLand",
  },
  description: "Explore property listings and speak with XlideLand, a boutique real-estate agency serving Lagos and Abuja.",
  keywords: "real estate, Lagos properties, Abuja properties, Nigeria property listings",
  authors: [{ name: "XlideLand Team" }],
  openGraph: {
    title: "XlideLand | Property in Lagos & Abuja",
    description: "Explore property listings and speak with XlideLand, a boutique real-estate agency serving Lagos and Abuja.",
    type: "website",
    locale: "en_NG",
    images: [
      {
        url: "/img/xlidelogo.png",
        width: 400,
        height: 120,
        alt: "XlideLand Logo",
      },
    ],
  },
  icons: {
    icon: "/img/xlidelogo.png",
    shortcut: "/img/xlidelogo.png",
    apple: "/img/xlidelogo.png",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${playfair.variable} antialiased`}
      >
        <NavigationLoadingProvider>
          <LoadingBar />
          <InstantLoadingBar />
          <NextAuthProvider>
            <ReactQueryProvider>
              <AuthProvider>
                <ChatProvider>
                  <ConditionalLayout>
                    {children}
                  </ConditionalLayout>
                  <Toaster 
                    position="top-right" 
                    toastOptions={{
                      style: {
                        background: 'white',
                        border: '1px solid #d1fae5',
                        color: '#065f46',
                      },
                    }}
                  />
             
                  {/* Live Chat Widget */}
                  <LiveChat 
                    enabled={true}
                    position="bottom-right"
                    primaryColor="#10b981"
                    greetingMessage="Hi! 👋 Welcome to XlideLand. How can we help you find your perfect property today?"
                  />
                </ChatProvider>
              </AuthProvider>
            </ReactQueryProvider>
          </NextAuthProvider>
        </NavigationLoadingProvider>
      </body>
    </html>
  );
}
