import "leaflet/dist/leaflet.css";
import "./globals.css";
import AppShell from "../components/AppShell";

export const metadata = {
  title: "RetailIQ | Retail Intelligence",
  description: "Retail performance and geographic analytics workspace",
};

export default function RootLayout({ children }) {
  return <html lang="en"><body><AppShell>{children}</AppShell></body></html>;
}
