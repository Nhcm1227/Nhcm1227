"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type FormState } from "../actions";
import { LogoMark } from "@/components/Logo";

export default function LoginPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [inState, inAction, inPending] = useActionState<FormState, FormData>(signIn, {});
  const [upState, upAction, upPending] = useActionState<FormState, FormData>(signUp, {});
  const state = mode === "in" ? inState : upState;
  const pending = mode === "in" ? inPending : upPending;

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <div className="mb-2 flex justify-center"><span className="rounded-2xl bg-brand p-3"><LogoMark size={40} /></span></div>
      <h1 className="text-center text-2xl font-bold text-brand">VinUni Connect</h1>
      <p className="mt-1 text-center text-sm text-slate-500">
        Hỏi đáp, chia sẻ tài liệu, tìm bạn học, bạn dự án, co-founder.
      </p>

      <div className="card mt-6">
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          {(["in", "up"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md py-1.5 text-sm ${mode === m ? "bg-white font-medium shadow-sm" : "text-slate-500"}`}
            >
              {m === "in" ? "Đăng nhập" : "Đăng ký"}
            </button>
          ))}
        </div>

        <form action={mode === "in" ? inAction : upAction} className="space-y-3">
          {mode === "up" && <input name="full_name" placeholder="Họ và tên" className="input" required />}
          <input name="email" type="email" placeholder="ten@vinuni.edu.vn" className="input" required />
          <input name="password" type="password" placeholder="Mật khẩu" className="input" required minLength={mode === "up" ? 8 : undefined} />
          {state.error && <p className="text-sm text-red-600">{state.error}</p>}
          {state.message && <p className="text-sm text-green-700">{state.message}</p>}
          <button className="btn w-full" disabled={pending}>
            {pending ? "Đang xử lý…" : mode === "in" ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </form>
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">Chỉ dành cho email @vinuni.edu.vn</p>
    </div>
  );
}
