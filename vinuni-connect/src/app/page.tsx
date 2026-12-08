import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { CATEGORIES, isCategory } from "@/lib/constants";
import { POST_SELECT, type PostRow } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { createPost } from "./actions";

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ c?: string; q?: string }> }) {
  const { c, q } = await searchParams;
  const { supabase, user } = await requireUser();

  let query = supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(50);
  if (isCategory(c)) query = query.eq("category", c);
  if (q) query = query.or(`title.ilike.%${q.replace(/[%,()]/g, "")}%,content.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data: posts, error } = await query.returns<PostRow[]>();

  return (
    <div className="space-y-4">
      <form action={createPost} className="card space-y-2">
        <div className="flex gap-2">
          <select name="category" defaultValue={isCategory(c) ? c : "general"} className="input w-auto">
            {Object.entries(CATEGORIES).map(([k, v]) => (
              <option key={k} value={k}>{v.emoji} {v.label}</option>
            ))}
          </select>
          <input name="title" placeholder="Bạn muốn chia sẻ / hỏi gì?" className="input" required maxLength={200} />
        </div>
        <textarea name="content" rows={3} placeholder="Chi tiết (môn học, thời gian, kỹ năng cần tìm…)" className="input" maxLength={10000} />
        <div className="text-right"><button className="btn">Đăng</button></div>
      </form>

      <form className="flex gap-2">
        {isCategory(c) && <input type="hidden" name="c" value={c} />}
        <input name="q" defaultValue={q} placeholder="Tìm bài viết…" className="input" />
        <button className="btn-ghost border border-slate-300 bg-white">Tìm</button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href="/" className={`chip ${!isCategory(c) ? "chip-active" : ""}`}>Tất cả</Link>
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <Link key={k} href={`/?c=${k}`} className={`chip ${c === k ? "chip-active" : ""}`}>
            {v.emoji} {v.label}
          </Link>
        ))}
      </div>

      {error && <p className="text-red-600">Lỗi tải bài viết: {error.message}</p>}
      {posts?.length === 0 && <p className="py-10 text-center text-slate-500">Chưa có bài viết nào. Hãy là người đầu tiên!</p>}
      {posts?.map((p) => <PostCard key={p.id} post={p} userId={user.id} />)}
    </div>
  );
}
