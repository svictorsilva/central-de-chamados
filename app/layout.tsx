import type { Metadata } from "next";
import "@fontsource-variable/public-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Central de Chamados",
    template: "%s · Central de Chamados",
  },
  description: "Help desk para equipes de TI: abertura, fila de atendimento e controle de SLA.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
