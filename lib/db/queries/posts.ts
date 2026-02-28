import { db } from "..";
import { posts, feeds, feedFollows } from "../../../src/schema";
import { desc, eq } from "drizzle-orm";

export async function createPost(input: {
  title?: string | null;
  url: string;
  description?: string | null;
  publishedAt?: Date | null;
  feedId: string;
}) {
  const [result] = await db
    .insert(posts)
    .values({
      title: input.title ?? null,
      url: input.url,
      description: input.description ?? null,
      publishedAt: input.publishedAt ?? null,
      feedId: input.feedId,
    })
    .returning();

  return result;
}


export async function getPostsForUser(userId: string, limit: number) {
  return await db
    .select({
      id: posts.id,
      title: posts.title,
      url: posts.url,
      description: posts.description,
      publishedAt: posts.publishedAt,
      feedName: feeds.name,
      feedUrl: feeds.url,
    })
    .from(posts)
    .innerJoin(feeds, eq(posts.feedId, feeds.id))
    .innerJoin(feedFollows, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.userId, userId))
    .orderBy(desc(posts.publishedAt), desc(posts.createdAt))
    .limit(limit);
}