import { PostTableOfContents } from "@/components/blog/PostTableOfContents";
import type { BlogPostMeta } from "@/lib/blog";
import styles from "./PostSidebar.module.css";

export function PostSidebar({ post }: { post: Pick<BlogPostMeta, "toc"> }) {
    return (
        <aside className={styles.sidebar}>
            <div className="space-y-5 md:max-h-[calc(100svh-7rem)] md:overflow-y-auto md:pr-1">
                <PostTableOfContents items={post.toc} />
            </div>
        </aside>
    );
}
