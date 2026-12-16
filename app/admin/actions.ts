"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin?error=not_configured");

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/admin?error=login_required");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Gagal memeriksa peran admin:", profileError);
    redirect("/admin?error=permission_check_failed");
  }
  if (profile?.role !== "admin") redirect("/admin?error=not_admin");
  return supabase;
}

function getText(formData: FormData, key: string, maxLength: number) {
  const value = formData.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= maxLength ? trimmed : null;
}

function getSafeLink(formData: FormData) {
  const value = formData.get("link");
  if (typeof value !== "string") return { valid: false, value: null };
  const link = value.trim();
  if (!link) return { valid: true, value: null };
  try {
    const url = new URL(link);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return { valid: true, value: url.href };
    }
  } catch {
    return { valid: false, value: null };
  }
  return { valid: false, value: null };
}

export async function loginAction(formData: FormData) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin?error=not_configured");

  const email = getText(formData, "email", 254);
  const password = formData.get("password");
  if (!email || typeof password !== "string" || !password) redirect("/admin?error=invalid_credentials");

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("Login admin gagal:", error.message);
    redirect("/admin?error=invalid_credentials");
  }
  redirect("/admin");
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Logout admin gagal:", error.message);
  }
  redirect("/admin?status=logged_out");
}

export async function addProgramAction(formData: FormData) {
  const supabase = await requireAdmin();
  const name = getText(formData, "name", 100);
  const descriptionValue = formData.get("description");
  const iconValue = formData.get("icon");
  const description = typeof descriptionValue === "string" ? descriptionValue.trim() : "";
  const icon = typeof iconValue === "string" && iconValue.trim() ? iconValue.trim() : "📚";

  if (!name || description.length > 500 || icon.length > 8) {
    redirect("/admin?error=invalid_program");
  }

  const slugBase = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "") || "program-studi";

  let slug = slugBase;
  for (let suffix = 2; suffix <= 100; suffix += 1) {
    const { data: existingProgram, error: lookupError } = await supabase
      .from("programs")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (lookupError) {
      console.error("Gagal memeriksa slug program studi:", lookupError);
      redirect("/admin?error=save_failed");
    }
    if (!existingProgram) break;
    slug = `${slugBase}-${suffix}`;
  }

  const { error } = await supabase.from("programs").insert({
    name,
    slug,
    description,
    icon
  });

  if (error) {
    console.error("Gagal menambahkan program studi:", error);
    redirect("/admin?error=save_failed");
  }

  revalidatePath("/");
  redirect("/admin?status=program_added");
}

export async function updateMeetingAction(formData: FormData) {
  const supabase = await requireAdmin();
  const id = getText(formData, "id", 64);
  const title = getText(formData, "title", 120);
  const descriptionValue = formData.get("description");
  const description = typeof descriptionValue === "string" ? descriptionValue.trim().slice(0, 500) : "";
  const meetingNumberValue = Number(formData.get("meeting_number"));
  const link = getSafeLink(formData);

  if (!id || !title || !Number.isInteger(meetingNumberValue) || meetingNumberValue < 1 || !link.valid) {
    redirect("/admin?error=invalid_meeting");
  }

  const { error } = await supabase
    .from("meetings")
    .update({
      title,
      description,
      meeting_number: meetingNumberValue,
      link: link.value
    })
    .eq("id", id);

  if (error) {
    console.error("Gagal memperbarui pertemuan:", error);
    redirect("/admin?error=save_failed");
  }

  revalidatePath("/");
  redirect("/admin?status=saved");
}

export async function addMeetingAction(formData: FormData) {
  const supabase = await requireAdmin();
  const programId = getText(formData, "program_id", 64);
  if (!programId) redirect("/admin?error=invalid_program");

  const { data: latestMeeting, error: latestError } = await supabase
    .from("meetings")
    .select("meeting_number")
    .eq("program_id", programId)
    .order("meeting_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestError) {
    console.error("Gagal menentukan nomor pertemuan:", latestError);
    redirect("/admin?error=save_failed");
  }

  const meetingNumber = (latestMeeting?.meeting_number ?? 0) + 1;
  const { error } = await supabase.from("meetings").insert({
    program_id: programId,
    meeting_number: meetingNumber,
    title: `Materi Pertemuan ${String(meetingNumber).padStart(2, "0")}`,
    description: "",
    link: null
  });

  if (error) {
    console.error("Gagal menambahkan pertemuan:", error);
    redirect("/admin?error=save_failed");
  }

  revalidatePath("/");
  redirect("/admin?status=added");
}

export async function deleteMeetingAction(formData: FormData) {
  const supabase = await requireAdmin();
  const id = getText(formData, "id", 64);
  if (!id) redirect("/admin?error=invalid_meeting");

  const { error } = await supabase.from("meetings").delete().eq("id", id);
  if (error) {
    console.error("Gagal menghapus pertemuan:", error);
    redirect("/admin?error=save_failed");
  }

  revalidatePath("/");
  redirect("/admin?status=deleted");
}
