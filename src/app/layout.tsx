// ============================================
// SOBREVIVENTES - Layout Principal
// ============================================

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sobreviventes - Jogo de Cartas",
  description: "O jogo de cartas onde só o último time sobrevive! Use estratégias, ataque seus inimigos e seja o último a permanecer de pé.",
  keywords: ["jogo", "cartas", "multiplayer", "online", "sobreviventes"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-gray-900">
        {children}
      </body>
    </html>
  );
}
