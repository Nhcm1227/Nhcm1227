import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { POST_SELECT, type PostRow } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { updateProfile } from "@/app/actions";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, user } = await requireUser();

  const [{ data: profile }, { data: posts }] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, major, class_year, bio").eq("id", id).maybeSingle(),
    supabase.from("posts").select(POST_SELECT).eq("author_id", id).order("created_at", { ascending: false }).limit(30).returns<PostRow[]>(),
  ]);
  if (!profile) notFound();
  const isMe = profile.id === user.id;

  return (
    <div className="space-y-4">
      <section className="card">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-700 text-2xl font-bold text-white">
            {profile.full_name.charAt(0).toUpperCase() || "?"}
          </div>
          <div>
            <h1 className="text-xl font-bold">{profile.full_name}</h1>
            <p className="text-sm text-slate-500">
              {[profile.major, profile.class_year && `Khoá ${profile.class_year}`].filter(Boolean).join(" · ") || "Sinh viên VinUni"}
            </p>
            <p className="text-sm text-slate-500">{profile.email}</p>
          </div>
        </div>
        {profile.bio && <p className="mt-3 whitespace-pre-wrap text-slate-700">{profile.bio}</p>}

        {isMe && (
          <details className="mt-4">
            <summary className="cursor-pointer text-sm text-red-700">Chỉnh sửa hồ sơ</summary>
            <form action={updateProfile} className="mt-3 space-y-2">
              <input name="full_name" defaultValue={profile.full_name} placeholder="Họ tên" className="input" required maxLength={100} />
              <div className="flex gap-2">
                <input name="major" defaultValue={profile.major ?? ""} placeholder="Ngành (VD: Computer Science)" className="input" maxLength={100} />
                <input name="class_year" defaultValue={profile.class_year ?? ""} placeholder="Khoá (VD: 2027)" className="input w-40" maxLength={20} />
              </div>
              <textarea name="bio" defaultValue={profile.bio ?? ""} rows={3} placeholder="Giới thiệu, sở thích, kỹ năng, đang tìm gì…" className="input" maxLength={1000} />
              <div className="text-right"><button className="btn">Lưu</button></div>
            </form>
          </details>
        )}
      </section>

      <h2 className="font-semibold">Bài viết</h2>
      {posts?.length === 0 && <p className="text-sm text-slate-500">Chưa có bài viết.</p>}
      {posts?.map((p) => <PostCard key={p.id} post={p} userId={user.id} />)}
    </div>
  );
}
