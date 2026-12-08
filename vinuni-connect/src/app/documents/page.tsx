import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/constants";
import { UploadForm } from "@/components/UploadForm";
import { deleteDocument } from "../actions";

type DocRow = {
  id: number;
  title: string;
  course_code: string;
  description: string | null;
  file_path: string;
  file_name: string;
  created_at: string;
  uploader_id: string;
  uploader: { full_name: string } | null;
};

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { supabase, user } = await requireUser();

  let query = supabase
    .from("documents")
    .select("id, title, course_code, description, file_path, file_name, created_at, uploader_id, uploader:profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (q) {
    const s = q.replace(/[%,()]/g, "");
    query = query.or(`title.ilike.%${s}%,course_code.ilike.%${s}%,description.ilike.%${s}%`);
  }
  const { data: docs } = await query.returns<DocRow[]>();

  // Bucket là private → tạo link tải có hạn 1 giờ
  const urls = new Map<string, string>();
  if (docs?.length) {
    const { data } = await supabase.storage.from("documents").createSignedUrls(docs.map((d) => d.file_path), 3600, { download: true });
    data?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
  }

  return (
    <div className="space-y-4">
      <UploadForm />
      <form className="flex gap-2">
        <input name="q" defaultValue={q} placeholder="Tìm theo mã môn, tiêu đề…" className="input" />
        <button className="btn-ghost border border-slate-300 bg-white">Tìm</button>
      </form>
      {docs?.length === 0 && <p className="py-10 text-center text-slate-500">Chưa có tài liệu nào.</p>}
      {docs?.map((d) => (
        <div key={d.id} className="card flex items-start gap-3">
          <div className="text-2xl">📄</div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {d.course_code && <span className="rounded bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">{d.course_code}</span>}
              <span className="font-semibold">{d.title}</span>
            </div>
            {d.description && <p className="mt-1 text-sm text-slate-600">{d.description}</p>}
            <p className="mt-1 text-xs text-slate-500">
              <Link href={`/profile/${d.uploader_id}`} className="hover:underline">{d.uploader?.full_name}</Link>
              {" · "}{timeAgo(d.created_at)}{" · "}{d.file_name}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {urls.get(d.file_path) && <a href={urls.get(d.file_path)} className="btn">Tải về</a>}
            {d.uploader_id === user.id && (
              <form action={deleteDocument}>
                <input type="hidden" name="id" value={d.id} />
                <button className="text-xs text-slate-400 hover:text-red-600">Xoá</button>
              </form>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
