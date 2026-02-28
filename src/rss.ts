import { XMLParser } from "fast-xml-parser";

export type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

export type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  // 1) Fetch XML
  const res = await fetch(feedURL, {
    headers: {
      "User-Agent": "gator",
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch feed: ${res.status} ${res.statusText}`);
  }

  const xml = await res.text();

  // 2) Parse XML -> JS object
  const parser = new XMLParser({
    ignoreAttributes: false,
  });

  const parsed = parser.parse(xml) as any;

  // 3) Extract channel
  const channel = parsed?.rss?.channel ?? parsed?.channel;
  if (!channel || typeof channel !== "object") {
    throw new Error("Invalid RSS feed: missing channel");
  }

  // 4) Extract metadata
  const title = channel.title;
  const link = channel.link;
  const description = channel.description;

  if (!isNonEmptyString(title) || !isNonEmptyString(link) || !isNonEmptyString(description)) {
    throw new Error("Invalid RSS feed: missing channel metadata (title/link/description)");
  }

  // 5) Extract items (object أو array أو مش موجود)
  let rawItems: any[] = [];
  if (channel.item) {
    rawItems = Array.isArray(channel.item) ? channel.item : [channel.item];
  }

  const items: RSSItem[] = [];

  for (const it of rawItems) {
    const itTitle = it?.title;
    const itLink = it?.link;
    const itDesc = it?.description;
    const itPub = it?.pubDate;

    // Skip invalid items
    if (
      !isNonEmptyString(itTitle) ||
      !isNonEmptyString(itLink) ||
      !isNonEmptyString(itDesc) ||
      !isNonEmptyString(itPub)
    ) {
      continue;
    }

    items.push({
      title: itTitle,
      link: itLink,
      description: itDesc,
      pubDate: itPub,
    });
  }

  // 6) Assemble output
  return {
    channel: {
      title,
      link,
      description,
      item: items,
    },
  };
}