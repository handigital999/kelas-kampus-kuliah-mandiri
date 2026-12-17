import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireStudent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?error=not_configured");

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) console.error("Gagal memeriksa sesi mahasiswa:", authError.message);
  if (!user) redirect("/login?error=login_required");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Gagal memeriksa akses mahasiswa:", profileError);
    redirect("/login?error=permission_check_failed");
  }
  if (profile?.role !== "student" || !profile.is_active) {
    redirect("/login?error=student_access_denied");
  }

  return { supabase, user };
}
