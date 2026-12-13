"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useApi } from "@/lib/hooks";
import { PageHeader } from "@/components/ui/data";
import { ErrorState } from "@/components/ui/feedback";
import { Skeleton } from "@/components/ui/primitives";
import { PostEditor, type SavedPost } from "@/components/blog/post-editor";

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const post = useApi<SavedPost>(`/blog/admin/posts/${id}`);
  return (
    <div className="space-y-6">
      <Link href="/super-admin/blog" className="inline-flex items-center gap-1.5 text-sm text-text-3 hover:text-text"><ArrowLeft className="size-4" />All posts</Link>
      <PageHeader title="Edit post" subtitle={post.data?.title} />
      {post.error && !post.data ? <ErrorState error={post.error} onRetry={post.reload} /> : !post.data ? <Skeleton className="h-[600px]" /> : <PostEditor key={post.data._id} initial={post.data} />}
    </div>
  );
}
