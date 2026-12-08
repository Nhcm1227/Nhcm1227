import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { saveDatingProfile, swipe } from "./actions";

type Candidate = {
  user_id: string; full_name: string; major: string | null; class_year: string | null;
  gender: string; bio: string; interests: string;
};

const GENDER = { male: "Nam", female: "Nữ", other: "Khác" } as Record<string, string>;

export default async function DatingPage({
  searchParams,
}: { searchParams: Promise<{ edit?: string; matched?: string; error?: string }> }) {
  const { edit, matched, error } = await searchParams;
  const { supabase, user } = await requireUser();
  const { data: me } = await supabase.from("dating_profiles").select("*").eq("user_id", user.id).maybeSingle();

  if (!me || edit) {
    return (
      <form action={saveDatingProfile} className="card mx-auto max-w-lg space-y-3">
        <h1 className="text-xl font-bold">💘 {me ? "Cài đặt hẹn hò" : "Tham gia hẹn hò"}</h1>
        <p className="text-sm text-slate-500">
          Hồ sơ hẹn hò tách riêng với hồ sơ chính. Chỉ người cũng bật hẹn hò mới thấy bạn, và thông tin liên hệ
          chỉ hiện khi <b>cả hai cùng thích nhau</b>.
        </p>
        {error === "adult" && <p className="text-sm text-red-600">Bạn cần xác nhận đủ 18 tuổi.</p>}
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">Tôi là
            <select name="gender" defaultValue={me?.gender ?? "male"} className="input mt-1">
              <option value="male">Nam</option><option value="female">Nữ</option><option value="other">Khác</option>
            </select>
          </label>
          <label className="text-sm">Tôi muốn gặp
            <select name="interested_in" defaultValue={me?.interested_in ?? "everyone"} className="input mt-1">
              <option value="male">Nam</option><option value="female">Nữ</option><option value="everyone">Tất cả</option>
            </select>
          </label>
        </div>
        <textarea name="bio" defaultValue={me?.bio} rows={3} maxLength={500} className="input" placeholder="Giới thiệu bản thân…" />
        <input name="interests" defaultValue={me?.interests} maxLength={200} className="input" placeholder="Sở thích (VD: cà phê, gym, guitar)" />
        <input name="contact" defaultValue={me?.contact} maxLength={100} className="input" placeholder="Liên hệ khi ghép đôi (Instagram / Zalo)" />
        {me && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="enabled" value="on" defaultChecked={me.enabled} />
            <input type="hidden" name="enabled" value="off" />
            Đang hiển thị hồ sơ (bỏ chọn để tạm ẩn)
          </label>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="adult" defaultChecked={!!me} required /> Tôi xác nhận đã đủ 18 tuổi
        </label>
        <div className="flex justify-end gap-2">
          {me && <Link href="/dating" className="btn-ghost">Huỷ</Link>}
          <button className="btn">Lưu</button>
        </div>
      </form>
    );
  }

  const { data } = await supabase.rpc("dating_candidates");
  const candidates = data as Candidate[] | null;
  const c = candidates?.[0];

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold">💘 Hẹn hò</h1>
        <Link href="/dating/matches" className="btn-ghost ml-auto">Đã ghép đôi</Link>
        <Link href="/dating?edit=1" className="btn-ghost">Cài đặt</Link>
      </div>
      {matched && (
        <div className="rounded-xl bg-pink-100 p-4 text-center">
          <p className="text-lg font-bold text-pink-700">🎉 Bạn và {matched} đã thích nhau!</p>
          <Link href="/dating/matches" className="text-sm text-pink-700 underline">Xem thông tin liên hệ</Link>
        </div>
      )}
      {!me.enabled && <p className="rounded-lg bg-amber-50 p-3 text-sm">Hồ sơ của bạn đang ẩn. Bật lại trong Cài đặt.</p>}
      {me.enabled && !c && (
        <p className="card py-12 text-center text-slate-500">Bạn đã xem hết. Quay lại sau nhé! 🌙</p>
      )}
      {me.enabled && c && (
        <div className="card overflow-hidden p-0">
          <div className="flex h-56 items-center justify-center bg-gradient-to-br from-pink-400 to-red-600 text-7xl font-bold text-white">
            {c.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="space-y-2 p-4">
            <h2 className="text-2xl font-bold">{c.full_name}</h2>
            <p className="text-sm text-slate-500">
              {[GENDER[c.gender], c.major, c.class_year && `Khoá ${c.class_year}`].filter(Boolean).join(" · ")}
            </p>
            {c.bio && <p className="whitespace-pre-wrap">{c.bio}</p>}
            {c.interests && (
              <div className="flex flex-wrap gap-1">
                {c.interests.split(",").map((t) => t.trim()).filter(Boolean).map((t) => (
                  <span key={t} className="rounded-full bg-pink-50 px-2 py-0.5 text-xs text-pink-700">{t}</span>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 border-t border-slate-100">
            {[["0", "✕ Bỏ qua", "text-slate-500"], ["1", "♥ Thích", "text-pink-600 font-semibold"]].map(([v, label, cls]) => (
              <form key={v} action={swipe}>
                <input type="hidden" name="target" value={c.user_id} />
                <input type="hidden" name="name" value={c.full_name} />
                <input type="hidden" name="like" value={v} />
                <button className={`w-full py-3 hover:bg-slate-50 ${cls}`}>{label}</button>
              </form>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
