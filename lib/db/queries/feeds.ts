import { db } from "..";
import { feedFollows, feeds, users } from "../../../src/schema";
import { and, eq, sql } from "drizzle-orm";
export async function createFeed(name: string, url: string, userId: string) {
  const [result] = await db
    .insert(feeds)
    .values({ name, url, userId })
    .returning();

  return result;
}



export async function getFeeds() {
  const results = await db
    .select({
      feedName: feeds.name,
      feedUrl: feeds.url,
      userName: users.name,
    })
    .from(feeds)
    .innerJoin(users, eq(feeds.userId, users.id));

  return results;
}
export async function getFeedByUrl(url: string) {
    const [result] = await db
      .select()
      .from(feeds)
      .where(eq(feeds.url, url))
      .limit(1);
  
    return result;
  }
  export async function deleteFeedFollowByUserAndUrl(userId: string, feedUrl: string) {
   
    const feed = await db
      .select({ id: feeds.id })
      .from(feeds)
      .where(eq(feeds.url, feedUrl))
      .limit(1);

    if (feed.length === 0) {
   
      return null;
    }

    const feedId = feed[0].id;

    const [result] = await db
      .delete(feedFollows)
      .where(and(eq(feedFollows.userId, userId), eq(feedFollows.feedId, feedId)))
      .returning();

    return result;
  }
  export async function markFeedFetched(feedId: string): Promise<void> {
    const now = new Date();
    await db
      .update(feeds)
      .set({ lastFetchedAt: now, updatedAt: now })
      .where(eq(feeds.id, feedId));
  }
  
  // يرجّع feed واحد: الأقدم last_fetched_at (و NULL أولاً)
  export async function getNextFeedToFetch() {
    const [result] = await db
      .select()
      .from(feeds)
      .orderBy(sql`${feeds.lastFetchedAt} NULLS FIRST`, feeds.createdAt)
      .limit(1);
  
    return result;
  }