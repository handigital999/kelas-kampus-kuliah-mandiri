import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Web Kelas Kampus Kuliah Mandiri",
  description: "Web kelas kampus untuk mengakses materi dan pertemuan perkuliahan secara mandiri."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
