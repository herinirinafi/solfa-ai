import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SOLFA AI — Transcrire votre mélodie",
  description: "Transformez une mélodie chantée en notation Tonic Sol-fa.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
