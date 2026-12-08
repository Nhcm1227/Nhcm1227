import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";
import { LogoMark } from "@/components/Logo";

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
        <header className="sticky top-0 z-10 border-b-[3px] border-accent bg-brand text-white">
          <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold"><LogoMark />VinUni Connect</Link>
            {user && (
              <>
                <Link href="/" className="text-sm text-white/80 hover:text-white">Bảng tin</Link>
                <Link href="/documents" className="text-sm text-white/80 hover:text-white">Tài liệu</Link>
                <Link href="/dating" className="text-sm text-white/80 hover:text-white">Hẹn hò</Link>
                <Link href={`/profile/${user.id}`} className="text-sm text-white/80 hover:text-white">Hồ sơ</Link>
                <form action={signOut} className="ml-auto">
                  <button className="text-sm text-white/70 hover:text-white">Đăng xuất</button>
                </form>
              </>
            )}
          </nav>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
        <footer className="pb-8 text-center text-xs text-slate-400">
          Dự án cộng đồng sinh viên, không phải kênh chính thức của VinUni.
        </footer>
      </body>
    </html>
  );
}
