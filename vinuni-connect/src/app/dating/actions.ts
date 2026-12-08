"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function saveDatingProfile(fd: FormData) {
  const { supabase, user } = await requireUser();
  const gender = str(fd, "gender");
  const interested_in = str(fd, "interested_in");
  if (fd.get("adult") !== "on") redirect("/dating?edit=1&error=adult");
  if (!["male", "female", "other"].includes(gender) || !["male", "female", "everyone"].includes(interested_in))
    redirect("/dating?edit=1&error=invalid");
  await supabase.from("dating_profiles").upsert({
    user_id: user.id,
    enabled: fd.get("enabled") !== "off",
    gender,
    interested_in,
    bio: str(fd, "bio").slice(0, 500),
    interests: str(fd, "interests").slice(0, 200),
    contact: str(fd, "contact").slice(0, 100),
    confirmed_adult: true,
  });
  revalidatePath("/dating");
  redirect("/dating");
}

export async function swipe(fd: FormData) {
  const { supabase } = await requireUser();
  const target = str(fd, "target");
  const like = str(fd, "like") === "1";
  const { data: matched } = await supabase.rpc("dating_swipe", { target, is_like: like });
  revalidatePath("/dating");
  redirect(matched ? `/dating?matched=${encodeURIComponent(str(fd, "name"))}` : "/dating");
}

export async function blockUser(fd: FormData) {
  const { supabase, user } = await requireUser();
  await supabase.from("blocks").insert({ blocker_id: user.id, blocked_id: str(fd, "target") });
  revalidatePath("/dating/matches");
}

export async function reportUser(fd: FormData) {
  const { supabase, user } = await requireUser();
  const target = str(fd, "target");
  const reason = str(fd, "reason").slice(0, 1000) || "Không ghi lý do";
  await supabase.from("reports").insert({ reporter_id: user.id, reported_id: target, reason });
  await supabase.from("blocks").insert({ blocker_id: user.id, blocked_id: target });
  revalidatePath("/dating/matches");
}
