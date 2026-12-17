import Link from "next/link";
import {
  addMeetingAction,
  addProgramAction,
  createStudentAction,
  deleteMeetingAction,
  loginAction,
  logoutAction,
  setStudentActiveAction,
  updateMeetingAction
} from "@/app/admin/actions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type AdminPageProps = {
  searchParams: Promise<{ error?: string; status?: string }>;
};

const errorMessages: Record<string, string> = {
  invalid_credentials: "Email atau kata sandi tidak sesuai.",
  login_required: "Silakan masuk terlebih dahulu.",
  not_admin: "Akun ini belum diberi akses admin.",
  permission_check_failed: "Peran admin tidak dapat diverifikasi. Periksa profil dan kebijakan database.",
  admin_api_not_configured: "Pengelolaan akun mahasiswa belum aktif. Isi SUPABASE_SERVICE_ROLE_KEY di server.",
  invalid_student: "Periksa kembali email, kata sandi (minimal 8 karakter), atau akun mahasiswa.",
  student_save_failed: "Perubahan akun mahasiswa gagal disimpan. Periksa konfigurasi Supabase.",
  invalid_meeting: "Periksa kembali nomor pertemuan, judul, dan URL materi.",
  invalid_program: "Periksa kembali nama, keterangan, dan ikon program studi.",
  save_failed: "Perubahan gagal disimpan. Periksa kembali data dan koneksi database.",
  not_configured: "Supabase belum dikonfigurasi. Isi variabel lingkungan aplikasi terlebih dahulu."
};

const statusMessages: Record<string, string> = {
  logged_out: "Kamu telah keluar.",
  saved: "Perubahan materi tersimpan.",
  added: "Pertemuan baru berhasil ditambahkan.",
  program_added: "Program studi baru berhasil ditambahkan.",
  deleted: "Pertemuan berhasil dihapus.",
  student_added: "Akun mahasiswa berhasil dibuat.",
  student_updated: "Status akun mahasiswa berhasil diperbarui."
};

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <Brand />
          <div className="eyebrow">AREA PENGELOLAAN</div>
          <h1>Login Admin</h1>
          <p className="notice">Supabase belum dikonfigurasi. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` untuk mengaktifkan login admin.</p>
        </section>
      </main>
    );
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) console.error("Gagal memeriksa sesi admin:", authError.message);

  if (!user) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <Brand />
          <Link className="back-link" href="/">← Kembali ke portal mahasiswa</Link>
          <div className="eyebrow">AREA PENGELOLAAN</div>
          <h1>Login Admin</h1>
          <p className="login-intro">Masuk dengan akun admin kampus untuk mengelola materi kuliah.</p>
          {params.error && <p className="form-error" role="alert">{errorMessages[params.error] ?? "Login tidak berhasil."}</p>}
          {params.status && <p className="notice">{statusMessages[params.status] ?? "Sesi admin berakhir."}</p>}
          <form action={loginAction} className="login-form">
            <label className="field">
              <span>Email admin</span>
              <input name="email" type="email" autoComplete="username" required />
            </label>
            <label className="field">
              <span>Kata sandi</span>
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            <button className="primary-button" type="submit">Masuk ke Admin</button>
          </form>
        </section>
      </main>
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Gagal membaca profil admin:", profileError);
    return (
      <main className="login-shell">
        <section className="login-card">
          <Brand />
          <h1>Akses admin belum aktif</h1>
          <p className="notice error-notice">Peran akun tidak dapat diverifikasi. Periksa konfigurasi database Supabase.</p>
          <form action={logoutAction}><button className="secondary-button" type="submit">Keluar</button></form>
        </section>
      </main>
    );
  }

  if (profile?.role !== "admin") {
    return (
      <main className="login-shell">
        <section className="login-card">
          <Brand />
          <h1>Akses admin belum aktif</h1>
          <p className="notice error-notice">Akun {user.email} belum diberi peran admin. Hubungi pengelola kampus.</p>
          <form action={logoutAction}><button className="secondary-button" type="submit">Keluar</button></form>
        </section>
      </main>
    );
  }

  let studentAccounts: { id: string; email: string; isActive: boolean }[] | null = null;
  let studentAccountsError: "not_configured" | "load_failed" | null = null;
  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    studentAccountsError = "not_configured";
  } else {
    const { data: studentProfiles, error: studentProfilesError } = await adminClient
      .from("profiles")
      .select("id, is_active")
      .eq("role", "student");

    if (studentProfilesError) {
      console.error("Gagal memuat profil mahasiswa:", studentProfilesError);
      studentAccountsError = "load_failed";
    } else {
      const profilesById = new Map(studentProfiles.map(student => [student.id, student.is_active]));
      const authUsers = [];
      let page = 1;
      while (true) {
        const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) {
          console.error("Gagal memuat akun mahasiswa:", error.message);
          studentAccountsError = "load_failed";
          break;
        }
        authUsers.push(...data.users);
        if (data.users.length < 1000) break;
        page += 1;
      }

      if (!studentAccountsError) {
        studentAccounts = authUsers
          .filter(user => profilesById.has(user.id))
          .map(user => ({
            id: user.id,
            email: user.email ?? "(email tidak tersedia)",
            isActive: profilesById.get(user.id) ?? false
          }))
          .sort((a, b) => a.email.localeCompare(b.email));
      }
    }
  }

  const [{ data: programs, error: programsError }, { data: meetings, error: meetingsError }] = await Promise.all([
    supabase.from("programs").select("id, name, icon").order("name"),
    supabase.from("meetings").select("id, program_id, meeting_number, title, description, link").order("program_id").order("meeting_number")
  ]);

  if (programsError || meetingsError) {
    console.error("Gagal memuat halaman admin:", programsError ?? meetingsError);
  }

  const meetingsByProgram = new Map<string, NonNullable<typeof meetings>>();
  for (const meeting of meetings ?? []) {
    const programMeetings = meetingsByProgram.get(meeting.program_id) ?? [];
    programMeetings.push(meeting);
    meetingsByProgram.set(meeting.program_id, programMeetings);
  }

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <Link className="brand" href="/">
          <span className="brand-mark">K</span>
          <span className="brand-name">Kelas <span>Kampus</span> kerjasama kuliah mandiri</span>
        </Link>
        <div className="admin-top-actions">
          <span className="admin-tag">PENGELOLAAN KELAS</span>
          <span className="session-user">{user.email}</span>
          <form action={logoutAction}><button className="secondary-button" type="submit">Keluar</button></form>
        </div>
      </header>
      <section className="admin-heading">
        <div className="eyebrow">AREA ADMIN</div>
        <h1>Kelola Materi Perkuliahan</h1>
        <p>Atur tautan dan informasi pertemuan untuk setiap program studi.</p>
      </section>

      {params.error && <p className="notice error-notice">{errorMessages[params.error] ?? "Perubahan tidak berhasil."}</p>}
      {params.status && <p className="notice">{statusMessages[params.status] ?? "Perubahan berhasil."}</p>}
      {(programsError || meetingsError) && (
        <p className="notice error-notice">Data admin gagal dimuat. Periksa koneksi dan kebijakan database.</p>
      )}

      <section className="admin-program admin-add-program">
        <div className="admin-program-heading">
          <div>
            <h2>Kelola Akun Mahasiswa</h2>
            <p>Buat akun login dan aktifkan atau nonaktifkan akses mahasiswa.</p>
          </div>
        </div>
        <form action={createStudentAction} className="add-student-form">
          <label className="field">
            <span>Email mahasiswa</span>
            <input name="email" type="email" maxLength={254} autoComplete="off" required />
          </label>
          <label className="field">
            <span>Kata sandi awal (minimal 8 karakter)</span>
            <input name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
          </label>
          <button className="primary-button" type="submit">＋ Buat Akun</button>
        </form>
        {studentAccountsError === "not_configured" && (
          <p className="notice error-notice">Atur SUPABASE_SERVICE_ROLE_KEY di environment server agar admin dapat mengelola akun.</p>
        )}
        {studentAccountsError === "load_failed" && (
          <p className="notice error-notice">Daftar akun mahasiswa gagal dimuat. Periksa koneksi dan konfigurasi Supabase.</p>
        )}
        {studentAccounts && (
          <div className="student-account-list">
            {studentAccounts.length ? studentAccounts.map(account => (
              <article className="student-account" key={account.id}>
                <div>
                  <strong>{account.email}</strong>
                  <span className={`account-status ${account.isActive ? "active" : "inactive"}`}>
                    {account.isActive ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
                <form action={setStudentActiveAction}>
                  <input type="hidden" name="id" value={account.id} />
                  <input type="hidden" name="active" value={String(!account.isActive)} />
                  <button className={account.isActive ? "danger-button" : "secondary-button"} type="submit">
                    {account.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </form>
              </article>
            )) : <div className="admin-empty">Belum ada akun mahasiswa.</div>}
          </div>
        )}
      </section>

      <section className="admin-program admin-add-program">
        <div className="admin-program-heading">
          <div>
            <h2>Tambah Program Studi</h2>
            <p>Program yang ditambahkan akan langsung tampil di portal mahasiswa.</p>
          </div>
        </div>
        <form action={addProgramAction} className="add-program-form">
          <label className="field">
            <span>Nama program studi</span>
            <input name="name" maxLength={100} placeholder="Contoh: Teknik Sipil" required />
          </label>
          <label className="field">
            <span>Keterangan</span>
            <input name="description" maxLength={500} placeholder="Deskripsi singkat program studi" />
          </label>
          <label className="field icon-field">
            <span>Ikon</span>
            <input name="icon" maxLength={8} defaultValue="📚" aria-label="Ikon program studi" />
          </label>
          <button className="primary-button" type="submit">＋ Tambah Program</button>
        </form>
      </section>

      {programs?.length ? programs.map(program => {
        const programMeetings = meetingsByProgram.get(program.id) ?? [];
        return (
          <section className="admin-program" key={program.id}>
            <div className="admin-program-heading">
              <span className="program-icon">{program.icon}</span>
              <h2>{program.name}</h2>
            </div>
            {programMeetings.map(meeting => (
              <article className="admin-meeting" key={meeting.id}>
                <h3 className="admin-meeting-title">Pertemuan {String(meeting.meeting_number).padStart(2, "0")} · {meeting.title}</h3>
                <form action={updateMeetingAction} className="admin-meeting-form">
                  <input type="hidden" name="id" value={meeting.id} />
                  <label className="field">
                    <span>Nomor</span>
                    <input name="meeting_number" type="number" min="1" max="999" value={meeting.meeting_number} required />
                  </label>
                  <label className="field">
                    <span>Judul materi</span>
                    <input name="title" maxLength={120} defaultValue={meeting.title} required />
                  </label>
                  <label className="field link-field">
                    <span>Tautan pembelajaran</span>
                    <input name="link" type="url" placeholder="https://..." defaultValue={meeting.link ?? ""} />
                  </label>
                  <button className="primary-button" type="submit">Simpan</button>
                  <label className="field description-field">
                    <span>Keterangan</span>
                    <input name="description" maxLength={500} defaultValue={meeting.description} />
                  </label>
                </form>
                <form action={deleteMeetingAction} className="delete-form">
                  <input type="hidden" name="id" value={meeting.id} />
                  <button className="danger-button" type="submit">Hapus Pertemuan</button>
                </form>
              </article>
            ))}
            {!programMeetings.length && <div className="admin-empty">Belum ada pertemuan di program studi ini.</div>}
            <form action={addMeetingAction} className="add-meeting-form">
              <input type="hidden" name="program_id" value={program.id} />
              <button className="secondary-button" type="submit">＋ Tambah Pertemuan</button>
            </form>
          </section>
        );
      }) : (
        <div className="admin-empty">Belum ada program studi. Tambahkan program menggunakan formulir di atas.</div>
      )}
    </main>
  );
}

function Brand() {
  return (
    <Link className="brand" href="/">
      <span className="brand-mark">K</span>
      <span className="brand-name">Kelas <span>Kampus</span> kerjasama kuliah mandiri</span>
    </Link>
  );
}
