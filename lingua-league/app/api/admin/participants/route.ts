import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon || !service) return NextResponse.json({ error: "Server is not configured." }, { status: 503 });
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const authClient = createClient(url, anon, { auth: { persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return NextResponse.json({ error: "Invalid session." }, { status: 401 });
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: actor } = await admin.from("profiles").select("is_admin").eq("id", authData.user.id).maybeSingle();
  if (!actor?.is_admin) return NextResponse.json({ error: "Administrator permission required." }, { status: 403 });
  const body = await request.json().catch(() => null) as { email?: string; displayName?: string; language?: string; timezone?: string; password?: string } | null;
  if (!body?.email || !body.displayName || !body.language || !body.timezone) {
    return NextResponse.json({ error: "Provide all fields. Provide all participant fields." }, { status: 400 });
  }
  const { count } = await admin.from("profiles").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= 3) return NextResponse.json({ error: "The league is limited to three participants." }, { status: 409 });
  const { data: created, error: createError } = await admin.auth.admin.inviteUserByEmail(body.email, { data: { display_name: body.displayName, language: body.language } });
  if (createError || !created.user) return NextResponse.json({ error: createError?.message ?? "Could not create account." }, { status: 400 });
  const { error: profileError } = await admin.from("profiles").insert({ id: created.user.id, display_name: body.displayName, language: body.language, timezone: body.timezone, is_admin: false });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json({ error: profileError.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true, participantId: created.user.id }, { status: 201 });
}
