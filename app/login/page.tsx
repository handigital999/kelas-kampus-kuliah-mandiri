import Link from "next/link";
import { studentLoginAction } from "@/app/login/actions";

export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ error?: string; status?: string }>;
};

const errorMessages: Record<string, string> = {
  account_disabled: "Akun mahasiswa ini sedang dinonaktifkan. Hubungi admin kampus.",
  invalid_credentials: "Email atau kata sandi tidak sesuai.",
  login_required: "Masuk dengan akun mahasiswa untuk mengakses portal.",
  not_configured: "Login belum tersedia. Periksa konfigurasi Supabase aplikasi.",
  permission_check_failed: "Akses akun tidak dapat diverifikasi. Coba lagi atau hubungi admin.",
  student_access_denied: "Akun ini tidak memiliki akses mahasiswa. Hubungi admin kampus."
};

export default async function StudentLoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <main className="login-shell">
      <section className="login-card">
        <Link className="brand" href="/">
          <span className="brand-mark">K</span>
          <span className="brand-name">Kelas <span>Kampus Kerjasama Kuliah Mandiri</span></span>
        </Link>
        <div className="eyebrow">PORTAL MAHASISWA</div>
        <h1>Masuk ke portal</h1>
        <p className="login-intro">Gunakan email dan kata sandi yang diberikan admin kampus.</p>
        {params.error && <p className="form-error" role="alert">{errorMessages[params.error] ?? "Login tidak berhasil."}</p>}
        {params.status === "logged_out" && <p className="notice">Kamu telah keluar.</p>}
        <form action={studentLoginAction} className="login-form">
          <label className="field">
            <span>Email mahasiswa</span>
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label className="field">
            <span>Kata sandi</span>
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button className="primary-button" type="submit">Masuk ke Portal</button>
        </form>
        <Link className="back-link" href="/admin">Masuk sebagai admin</Link>
      </section>
    </main>
  );
}
