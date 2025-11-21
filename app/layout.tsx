import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Monkey & Cat Conversation",
  description: "Generate a whimsical video of a monkey greeting a cat that replies with a meow."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
