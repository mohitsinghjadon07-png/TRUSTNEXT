import "./globals.css";

export const metadata = {
  title: "TrustNext — Threat Intelligence",
  description: "Suspicious login detection and security event intelligence."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}