import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ProgramPageProps = {
  params: Promise<{ slug: string }>;
};

function getSafeHttpUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export default async function ProgramPage({ params }: ProgramPageProps) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return (
      <main className="content standalone-content">
        <div className="notice">Supabase belum dikonfigurasi. Isi variabel lingkungan agar data kelas dapat dimuat.</div>
      </main>
    );
  }

  const { data: program, error: programError } = await supabase
    .from("programs")
    .select("id, name, description, icon")
    .eq("slug", slug)
    .maybeSingle();

  if (programError) {
    console.error("Gagal memuat program studi:", programError);
    return (
      <main className="content standalone-content">
        <div className="notice error-notice">Program studi belum dapat dimuat. Periksa koneksi database.</div>
      </main>
    );
  }
  if (!program) notFound();

  const { data: meetings, error: meetingsError } = await supabase
    .from("meetings")
    .select("id, meeting_number, title, description, link")
    .eq("program_id", program.id)
    .order("meeting_number");

  if (meetingsError) {
    console.error("Gagal memuat pertemuan:", meetingsError);
    return (
      <main className="content standalone-content">
        <div className="notice error-notice">Daftar pertemuan belum dapat dimuat. Periksa koneksi database.</div>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark">K</span>
          <span className="brand-name">Kelas<span>Kampus</span></span>
        </Link>
        <div className="nav-label">MENU UTAMA</div>
        <nav aria-label="Navigasi utama">
          <Link className="nav-item" href="/">
            <span className="nav-icon">⌂</span><span className="nav-text">Beranda</span>
          </Link>
          <a className="nav-item active" href="#meetings" aria-current="page">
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
          <div className="breadcrumb"><Link href="/">Portal</Link> <span> / </span> <strong>{program.name}</strong></div>
          <div className="top-actions">
            <Link className="back-link" href="/">← Kembali ke beranda</Link>
          </div>
        </header>
        <div className="content">
          <section className="program-summary">
            <span className="program-icon">{program.icon}</span>
            <div><h2>{program.name}</h2><p>{program.description}</p></div>
          </section>
          <section id="meetings">
            <div className="section-heading">
              <div>
                <h2>Daftar Pertemuan</h2>
                <p>Pilih tautan untuk membuka kelas atau materi pembelajaran.</p>
              </div>
            </div>
            {meetings.length ? (
              <div className="meeting-list">
                {meetings.map(meeting => {
                  const link = getSafeHttpUrl(meeting.link);
                  return (
                    <article className="meeting-card" key={meeting.id}>
                      <div className="meeting-number">{String(meeting.meeting_number).padStart(2, "0")}</div>
                      <div className="meeting-info">
                        <span className="meeting-title">{meeting.title}</span>
                        <div className="meeting-meta">
                          Pertemuan {String(meeting.meeting_number).padStart(2, "0")}
                          {meeting.description ? ` · ${meeting.description}` : ""}
                        </div>
                        <span className={`meeting-status ${link ? "" : "pending"}`}>
                          {link ? "Materi tersedia" : "Materi belum ditambahkan"}
                        </span>
                      </div>
                      {link ? (
                        <a className="meeting-link" href={link} target="_blank" rel="noopener noreferrer">
                          Buka materi <span>↗</span>
                        </a>
                      ) : (
                        <span className="meeting-link disabled" aria-disabled="true">Belum tersedia</span>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">Belum ada pertemuan yang ditambahkan untuk program studi ini.</div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
