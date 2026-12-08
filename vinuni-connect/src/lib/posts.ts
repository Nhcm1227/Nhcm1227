export const POST_SELECT =
  "id, category, title, content, created_at, author_id, author:profiles(full_name, major), likes(user_id), comments(count)";

export type PostRow = {
  id: number;
  category: string;
  title: string;
  content: string;
  created_at: string;
  author_id: string;
  author: { full_name: string; major: string | null } | null;
  likes: { user_id: string }[];
  comments: { count: number }[];
};
