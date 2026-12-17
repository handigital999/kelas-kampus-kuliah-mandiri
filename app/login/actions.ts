"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function studentLoginAction(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?error=not_configured");

  const emailValue = formData.get("email");
  const password = formData.get("password");
  const email = typeof emailValue === "string" ? emailValue.trim().toLowerCase() : "";
  if (!email || typeof password !== "string" || !password) {
    redirect("/login?error=invalid_credentials");
  }

  const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
  if (loginError) {
    console.error("Login mahasiswa gagal:", loginError.message);
    redirect("/login?error=invalid_credentials");
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    if (authError) console.error("Gagal memeriksa sesi mahasiswa:", authError.message);
    await supabase.auth.signOut();
    redirect("/login?error=permission_check_failed");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Gagal memeriksa akses mahasiswa:", profileError);
    await supabase.auth.signOut();
    redirect("/login?error=permission_check_failed");
  }
  if (profile?.role !== "student") {
    await supabase.auth.signOut();
    redirect("/login?error=student_access_denied");
  }
  if (!profile.is_active) {
    await supabase.auth.signOut();
    redirect("/login?error=account_disabled");
  }

  redirect("/");
}

export async function studentLogoutAction() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Logout mahasiswa gagal:", error.message);
  }
  redirect("/login?status=logged_out");
}
