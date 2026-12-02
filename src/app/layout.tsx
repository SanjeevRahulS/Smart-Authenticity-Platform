import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { MESSAGES } from "@/lib/messages";
import "./globals.css";

export const metadata: Metadata = {
  title: MESSAGES.common.appName,
  description: MESSAGES.home.subtitle,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
