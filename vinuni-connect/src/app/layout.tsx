import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: "VinUni Connect",
  description: "Mạng xã hội dành cho sinh viên VinUni",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-100 text-slate-900 antialiased">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-3">
            <Link href="/" className="text-lg font-bold text-red-700">VinUni Connect</Link>
            {user && (
              <>
                <Link href="/" className="nav-link">Bảng tin</Link>
                <Link href="/documents" className="nav-link">Tài liệu</Link>
                <Link href="/dating" className="nav-link">Hẹn hò</Link>
                <Link href={`/profile/${user.id}`} className="nav-link">Hồ sơ</Link>
                <form action={signOut} className="ml-auto">
                  <button className="text-sm text-slate-500 hover:text-slate-900">Đăng xuất</button>
                </form>
              </>
            )}
          </nav>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
