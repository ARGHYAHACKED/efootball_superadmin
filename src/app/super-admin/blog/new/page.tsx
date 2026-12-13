"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/data";
import { PostEditor } from "@/components/blog/post-editor";

export default function NewPostPage() {
  return (
    <div className="space-y-6">
      <Link href="/super-admin/blog" className="inline-flex items-center gap-1.5 text-sm text-text-3 hover:text-text"><ArrowLeft className="size-4" />All posts</Link>
      <PageHeader title="New blog post" subtitle="Save as a draft while you write; publish when it is ready." />
      <PostEditor />
    </div>
  );
}
