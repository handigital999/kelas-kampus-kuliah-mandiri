import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return (
      <main className="content standalone-content">
        <div className="notice">
          Supabase belum dikonfigurasi. Salin `.env.example` menjadi `.env.local`, lalu isi URL dan anon key dari pengaturan proyek Supabase.
        </div>
      </main>
    );
  }

  const [programResult, meetingResult] = await Promise.all([
    supabase.from("programs").select("id, slug, name, description, icon").order("name"),
    supabase.from("meetings").select("id", { count: "exact", head: true })
  ]);

  if (programResult.error || meetingResult.error) {
    console.error("Gagal memuat portal perkuliahan:", programResult.error ?? meetingResult.error);
    return (
      <main className="content standalone-content">
        <div className="notice error-notice">
          Data perkuliahan belum dapat dimuat. Periksa konfigurasi Supabase dan kebijakan akses database.
        </div>
      </main>
    );
  }

  const programs = programResult.data;
  const meetingCount = meetingResult.count ?? 0;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark">K</span>
          <span className="brand-name">Kelas<span>Kampus</span></span>
        </Link>
        <div className="nav-label">MENU UTAMA</div>
        <nav aria-label="Navigasi utama">
          <Link className="nav-item active" href="/" aria-current="page">
            <span className="nav-icon">⌂</span><span className="nav-text">Beranda</span>
          </Link>
          <a className="nav-item" href="#programs">
            <span className="nav-icon">▦</span><span className="nav-text">Program Studi</span>
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <strong>Butuh bantuan?</strong>
            <p>Hubungi admin akademik kampus untuk bantuan akses perkuliahan.</p>
          </div>
          <div className="profile">
            <div className="avatar">M</div>
            <div className="profile-copy">
              <div className="profile-name">Mahasiswa</div>
              <div className="profile-role">Portal perkuliahan</div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">Portal <span> / </span> <strong>Beranda</strong></div>
          <div className="top-actions">
            <div className="today">{new Intl.DateTimeFormat("id-ID", {
              weekday: "long", day: "numeric", month: "long", year: "numeric"
            }).format(new Date())}</div>
            <div className="top-avatar" aria-label="Profil mahasiswa">M</div>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">PORTAL PERKULIAHAN</div>
              <h1>Selamat datang, Mahasiswa! <span aria-hidden="true">👋</span></h1>
              <p className="subheading">Semua materi dan tautan kelasmu, dalam satu tempat.</p>
            </div>
          </div>

          <section className="welcome-banner" aria-label="Sambutan mahasiswa">
            <div className="welcome-copy">
              <div className="eyebrow">SEMANGAT BELAJAR</div>
              <h2>Mulai langkah belajarmu hari ini.</h2>
              <p>Pilih program studimu untuk menemukan materi dan ruang kelas setiap pertemuan.</p>
              <a className="banner-link" href="#programs">Jelajahi program studi <span>→</span></a>
            </div>
            <div className="banner-illustration" aria-hidden="true"><span>▤</span></div>
          </section>

          <section id="programs">
            <div className="section-heading">
              <div>
                <h2>Pilih Program Studi</h2>
                <p>Pilih program untuk melihat jadwal dan materi kuliah.</p>
              </div>
            </div>
            {programs.length ? (
              <div className="program-grid">
                {programs.map(program => (
                  <Link className="program-card" href={`/program/${program.slug}`} key={program.id}>
                    <span className="program-top">
                      <span className="program-icon">{program.icon}</span>
                      <span className="arrow">↗</span>
                    </span>
                    <strong>{program.name}</strong>
                    <small>{program.description}</small>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty-state">Belum ada program studi yang tersedia.</div>
            )}
          </section>

          <div className="stats-row">
            <div className="stat-card">
              <span className="stat-icon">🎓</span>
              <div><span className="stat-value">{programs.length}</span><span className="stat-label">Program Studi</span></div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">📚</span>
              <div><span className="stat-value">{meetingCount}</span><span className="stat-label">Total Pertemuan</span></div>
            </div>
            <div className="stat-card">
              <span className="stat-icon">🔗</span>
              <div><span className="stat-value">Online</span><span className="stat-label">Akses Materi</span></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
