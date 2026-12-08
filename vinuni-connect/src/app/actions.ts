"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient, requireUser } from "@/lib/supabase/server";
import { ALLOWED_DOMAIN, isCategory } from "@/lib/constants";

export type FormState = { error?: string; message?: string };

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

// ============ AUTH ============
export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(fd, "email").toLowerCase(),
    password: str(fd, "password"),
  });
  if (error) return { error: "Email hoặc mật khẩu không đúng, hoặc email chưa được xác nhận." };
  redirect("/");
}

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const fullName = str(fd, "full_name");
  if (!email.endsWith(ALLOWED_DOMAIN)) return { error: `Chỉ chấp nhận email ${ALLOWED_DOMAIN}` };
  if (password.length < 8) return { error: "Mật khẩu cần ít nhất 8 ký tự" };
  if (!fullName) return { error: "Vui lòng nhập họ tên" };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: error.message };
  return { message: "Đã gửi email xác nhận. Kiểm tra hộp thư VinUni của bạn rồi đăng nhập." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ============ POSTS ============
export async function createPost(fd: FormData) {
  const { supabase, user } = await requireUser();
  const category = str(fd, "category");
  const title = str(fd, "title").slice(0, 200);
  const content = str(fd, "content").slice(0, 10000);
  if (!title || !isCategory(category)) return;
  await supabase.from("posts").insert({ author_id: user.id, category, title, content });
  revalidatePath("/");
}

export async function deletePost(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("posts").delete().eq("id", Number(fd.get("id")));
  revalidatePath("/");
  redirect("/");
}

export async function addComment(fd: FormData) {
  const { supabase, user } = await requireUser();
  const postId = Number(fd.get("post_id"));
  const content = str(fd, "content").slice(0, 5000);
  if (!content) return;
  await supabase.from("comments").insert({ post_id: postId, author_id: user.id, content });
  revalidatePath(`/posts/${postId}`);
}

export async function deleteComment(fd: FormData) {
  const { supabase } = await requireUser();
  await supabase.from("comments").delete().eq("id", Number(fd.get("id")));
  revalidatePath(`/posts/${Number(fd.get("post_id"))}`);
}

export async function toggleLike(fd: FormData) {
  const { supabase, user } = await requireUser();
  const postId = Number(fd.get("post_id"));
  const { data } = await supabase
    .from("likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (data) await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", user.id);
  else await supabase.from("likes").insert({ post_id: postId, user_id: user.id });
  revalidatePath("/");
  revalidatePath(`/posts/${postId}`);
}

// ============ PROFILE ============
export async function updateProfile(fd: FormData) {
  const { supabase, user } = await requireUser();
  await supabase
    .from("profiles")
    .update({
      full_name: str(fd, "full_name").slice(0, 100),
      major: str(fd, "major").slice(0, 100),
      class_year: str(fd, "class_year").slice(0, 20),
      bio: str(fd, "bio").slice(0, 1000),
    })
    .eq("id", user.id);
  revalidatePath(`/profile/${user.id}`);
}

// ============ DOCUMENTS ============
const MAX_FILE = 20 * 1024 * 1024;

export async function uploadDocument(_: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const file = fd.get("file");
  const title = str(fd, "title").slice(0, 200);
  if (!(file instanceof File) || file.size === 0) return { error: "Chọn một file" };
  if (file.size > MAX_FILE) return { error: "File tối đa 20 MB" };
  if (!title) return { error: "Nhập tiêu đề" };

  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(-100);
  const path = `${user.id}/${Date.now()}_${safeName}`;
  const { error: upErr } = await supabase.storage
    .from("documents")
    .upload(path, file, { contentType: file.type || "application/octet-stream" });
  if (upErr) return { error: `Upload lỗi: ${upErr.message}` };

  const { error } = await supabase.from("documents").insert({
    uploader_id: user.id,
    title,
    course_code: str(fd, "course_code").toUpperCase().slice(0, 20),
    description: str(fd, "description").slice(0, 1000),
    file_path: path,
    file_name: file.name.slice(0, 200),
  });
  if (error) {
    await supabase.storage.from("documents").remove([path]);
    return { error: error.message };
  }
  revalidatePath("/documents");
  return { message: "Đã chia sẻ tài liệu!" };
}

export async function deleteDocument(fd: FormData) {
  const { supabase, user } = await requireUser();
  const id = Number(fd.get("id"));
  const { data } = await supabase
    .from("documents")
    .select("file_path")
    .eq("id", id)
    .eq("uploader_id", user.id)
    .maybeSingle();
  if (!data) return;
  await supabase.from("documents").delete().eq("id", id);
  await supabase.storage.from("documents").remove([data.file_path]);
  revalidatePath("/documents");
}
