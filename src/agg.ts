import { fetchFeed } from "./rss";
import { getNextFeedToFetch, markFeedFetched } from "../lib/db/queries/feeds";
import { createPost } from "../lib/db/queries/posts";

function parsePublishedAt(pubDate: string | undefined): Date | null {
  if (!pubDate) return null;

  
  const d1 = new Date(pubDate);
  if (!Number.isNaN(d1.getTime())) return d1;


  const asNum = Number(pubDate);
  if (!Number.isNaN(asNum)) {
    const d2 = new Date(asNum);
    if (!Number.isNaN(d2.getTime())) return d2;
  }

  return null;
}

export async function scrapeFeeds(): Promise<void> {
  const feed = await getNextFeedToFetch();
  if (!feed) {
    console.log("No feeds found. Add a feed first with addfeed.");
    return;
  }

  console.log(`Fetching: ${feed.name} - ${feed.url}`);

  const rss = await fetchFeed(feed.url);

  
  for (const item of rss.channel.item) {
  
    if (!item.link || item.link.trim().length === 0) continue;

    try {
      await createPost({
        title: item.title ?? null,
        url: item.link,
        description: item.description ?? null,
        publishedAt: parsePublishedAt(item.pubDate),
        feedId: feed.id,
      });
    } catch (err) {
   
      continue;
    }
  }

  await markFeedFetched(feed.id);
}