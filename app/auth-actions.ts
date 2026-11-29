"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/login?error=Enter%20your%20email%20and%20password");

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=Unable%20to%20sign%20in.%20Check%20your%20details%20and%20try%20again");
  redirect("/dashboard");
}

export async function signUpAction(formData: FormData) {
  const displayName = String(formData.get("displayName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const requestedRole = String(formData.get("accountType") ?? "CLIENT");
  if (!displayName || !email || password.length < 8) {
    redirect("/register?error=Enter%20your%20name%20and%20email%2C%20and%20use%20a%20password%20of%20at%20least%208%20characters");
  }
  if (!["CLIENT", "MENTOR_ADMIN"].includes(requestedRole)) redirect("/register?error=Invalid%20account%20type");

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName, requested_role: requestedRole }
    }
  });
  if (error) {
    const message = encodeURIComponent(error.message || "Unable to create your account");
    redirect(`/register?error=${message}`);
  }
  if (data.session) redirect("/dashboard");

  // Supabase returns no session when email confirmation is still enabled.
  // Do not imply that instant signup worked in that configuration.
  redirect("/register?error=Instant%20signup%20is%20not%20enabled%20yet.%20Please%20contact%20support.");
}

export async function signOutAction() {
  const supabase = createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
