import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/constants";
import { blockUser, reportUser } from "../actions";

type Match = {
  user_id: string; full_name: string; major: string | null; class_year: string | null;
  bio: string; contact: string; email: string; matched_at: string;
};

export default async function MatchesPage() {
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("dating_matches");
  const matches = data as Match[] | null;

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="flex items-center">
        <h1 className="text-xl font-bold">💞 Đã ghép đôi</h1>
        <Link href="/dating" className="btn-ghost ml-auto">← Quay lại</Link>
      </div>
      {!matches?.length && <p className="card py-10 text-center text-slate-500">Chưa có ai. Tiếp tục khám phá nhé!</p>}
      {matches?.map((m) => (
        <div key={m.user_id} className="card space-y-2">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-pink-500 text-xl font-bold text-white">
              {m.full_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="font-semibold">{m.full_name}</p>
              <p className="text-xs text-slate-500">{[m.major, m.class_year].filter(Boolean).join(" · ")} · ghép {timeAgo(m.matched_at)}</p>
            </div>
          </div>
          {m.bio && <p className="text-sm">{m.bio}</p>}
          <p className="rounded-lg bg-pink-50 p-2 text-sm">
            📬 {m.contact || "Chưa để liên hệ"} · <a href={`mailto:${m.email}`} className="underline">{m.email}</a>
          </p>
          <details className="text-sm">
            <summary className="cursor-pointer text-slate-400">Chặn / báo cáo</summary>
            <div className="mt-2 space-y-2">
              <form action={blockUser}>
                <input type="hidden" name="target" value={m.user_id} />
                <button className="btn-ghost text-red-600">Huỷ ghép & chặn</button>
              </form>
              <form action={reportUser} className="flex gap-2">
                <input type="hidden" name="target" value={m.user_id} />
                <input name="reason" className="input" placeholder="Lý do báo cáo" maxLength={1000} required />
                <button className="btn">Báo cáo</button>
              </form>
            </div>
          </details>
        </div>
      ))}
    </div>
  );
}
