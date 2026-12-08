import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { POST_SELECT, type PostRow } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { timeAgo } from "@/lib/constants";
import { addComment, deleteComment, deletePost } from "@/app/actions";

type CommentRow = {
  id: number;
  content: string;
  created_at: string;
  author_id: string;
  author: { full_name: string } | null;
};

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const { supabase, user } = await requireUser();

  const [{ data: post }, { data: comments }] = await Promise.all([
    supabase.from("posts").select(POST_SELECT).eq("id", id).returns<PostRow[]>().maybeSingle(),
    supabase
      .from("comments")
      .select("id, content, created_at, author_id, author:profiles(full_name)")
      .eq("post_id", id)
      .order("created_at")
      .returns<CommentRow[]>(),
  ]);
  if (!post) notFound();

  return (
    <div className="space-y-4">
      <Link href="/" className="text-sm text-slate-500 hover:underline">← Bảng tin</Link>
      <PostCard post={post} userId={user.id} full />
      {post.author_id === user.id && (
        <form action={deletePost} className="text-right">
          <input type="hidden" name="id" value={post.id} />
          <button className="text-sm text-red-600 hover:underline">Xoá bài viết</button>
        </form>
      )}

      <section className="card space-y-3">
        <h3 className="font-semibold">Bình luận</h3>
        {comments?.map((cm) => (
          <div key={cm.id} className="rounded-lg bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-sm">
              <Link href={`/profile/${cm.author_id}`} className="font-medium hover:underline">
                {cm.author?.full_name ?? "Ẩn danh"}
              </Link>
              <span className="text-slate-500">{timeAgo(cm.created_at)}</span>
              {cm.author_id === user.id && (
                <form action={deleteComment} className="ml-auto">
                  <input type="hidden" name="id" value={cm.id} />
                  <input type="hidden" name="post_id" value={post.id} />
                  <button className="text-xs text-slate-400 hover:text-red-600">Xoá</button>
                </form>
              )}
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm">{cm.content}</p>
          </div>
        ))}
        {comments?.length === 0 && <p className="text-sm text-slate-500">Chưa có bình luận.</p>}
        <form action={addComment} className="flex gap-2">
          <input type="hidden" name="post_id" value={post.id} />
          <input name="content" placeholder="Viết bình luận / trả lời…" className="input" required maxLength={5000} />
          <button className="btn">Gửi</button>
        </form>
      </section>
    </div>
  );
}
