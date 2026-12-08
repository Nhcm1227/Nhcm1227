export const CATEGORIES = {
  general: { label: "Chia sẻ", emoji: "💬" },
  question: { label: "Hỏi đáp", emoji: "❓" },
  study: { label: "Tìm bạn học", emoji: "📚" },
  exam: { label: "Tìm bạn ôn thi", emoji: "📝" },
  project: { label: "Tìm bạn làm dự án", emoji: "🛠️" },
  startup: { label: "Tìm co-founder", emoji: "🚀" },
} as const;

export type Category = keyof typeof CATEGORIES;

export function isCategory(v: unknown): v is Category {
  return typeof v === "string" && v in CATEGORIES;
}

export const ALLOWED_DOMAIN = "@vinuni.edu.vn";

export function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  if (s < 604800) return `${Math.floor(s / 86400)} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
}
