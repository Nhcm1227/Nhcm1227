"use client";

import { useActionState } from "react";
import { uploadDocument, type FormState } from "@/app/actions";

export function UploadForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(uploadDocument, {});
  return (
    <form action={action} className="card space-y-2">
      <h2 className="font-semibold">Chia sẻ tài liệu</h2>
      <div className="flex gap-2">
        <input name="course_code" placeholder="Mã môn (VD: COMP1010)" className="input w-48" maxLength={20} />
        <input name="title" placeholder="Tiêu đề tài liệu" className="input" required maxLength={200} />
      </div>
      <textarea name="description" rows={2} placeholder="Mô tả (kỳ học, giảng viên, nội dung…)" className="input" maxLength={1000} />
      <input name="file" type="file" required className="block text-sm" />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.message && <p className="text-sm text-green-700">{state.message}</p>}
      <div className="text-right">
        <button className="btn" disabled={pending}>{pending ? "Đang tải lên…" : "Tải lên"}</button>
      </div>
    </form>
  );
}
