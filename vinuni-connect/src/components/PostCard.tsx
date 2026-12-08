import Link from "next/link";
import { CATEGORIES, isCategory, timeAgo } from "@/lib/constants";
import type { PostRow } from "@/lib/posts";
import { toggleLike } from "@/app/actions";

export function PostCard({ post, userId, full }: { post: PostRow; userId: string; full?: boolean }) {
  const cat = isCategory(post.category) ? CATEGORIES[post.category] : CATEGORIES.general;
  const liked = post.likes.some((l) => l.user_id === userId);
  const commentCount = post.comments[0]?.count ?? 0;

  return (
    <article className="card">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Link href={`/profile/${post.author_id}`} className="font-medium text-slate-900 hover:underline">
          {post.author?.full_name ?? "Ẩn danh"}
        </Link>
        {post.author?.major && <span>· {post.author.major}</span>}
        <span>· {timeAgo(post.created_at)}</span>
        <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs">
          {cat.emoji} {cat.label}
        </span>
      </div>
      <Link href={`/posts/${post.id}`}>
        <h2 className="mt-2 text-lg font-semibold hover:text-red-700">{post.title}</h2>
      </Link>
      {post.content && (
        <p className={`mt-1 whitespace-pre-wrap text-slate-700 ${full ? "" : "line-clamp-4"}`}>{post.content}</p>
      )}
      <div className="mt-3 flex gap-2 border-t border-slate-100 pt-2">
        <form action={toggleLike}>
          <input type="hidden" name="post_id" value={post.id} />
          <button className={`btn-ghost ${liked ? "font-semibold text-red-700" : ""}`}>
            {liked ? "♥" : "♡"} {post.likes.length}
          </button>
        </form>
        <Link href={`/posts/${post.id}`} className="btn-ghost">💬 {commentCount} bình luận</Link>
      </div>
    </article>
  );
}
