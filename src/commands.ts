import { setUser } from "./config";
import { createUser, getUserByName ,deleteAllUsers,getUsers } from "../lib/db/queries/users";
import type { Feed, User } from "../../gator/src/schema";
import { readConfig } from "./config";
import { fetchFeed } from "./rss";
import { createFeed, deleteFeedFollowByUserAndUrl, getFeedByUrl, getFeeds } from "../lib/db/queries/feeds";
import { createFeedFollow, getFeedFollowsForUser } from "../lib/db/queries/feedFollows";
import { scrapeFeeds } from "./agg";
import { getPostsForUser } from "../lib/db/queries/posts";

export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

export type CommandsRegistry = Record<string, CommandHandler>;

export async function handlerLogin(
    cmdName: string,
    ...args: string[]
  ): Promise<void> {
    if (args.length < 1) {
      throw new Error("login requires a username");
    }
  
    const username = args[0];
  
    const user = await getUserByName(username);
  
    if (!user) {
      throw new Error("User does not exist");
    }
  
    setUser(username);
  
    console.log(`Logged in as: ${username}`);
  }

export function registerCommand(
    registry: CommandsRegistry,
    cmdName: string,
    handler: CommandHandler
  ): void {
    registry[cmdName] = handler;
  }

export async function runCommand(
    registry: CommandsRegistry,
    cmdName: string,
    ...args: string[]
  ): Promise<void> {
    const handler = registry[cmdName];
    if (!handler) {
      throw new Error(`Unknown command: ${cmdName}`);
    }
  
    await handler(cmdName, ...args); 
  }
export async function handlerRegister(
    cmdName: string,
    ...args: string[]
  ): Promise<void> {
    if (args.length < 1) {
      throw new Error("register requires a username");
    }
  
    const name = args[0];
  
    const existing = await getUserByName(name);
    if (existing) {
      throw new Error("User already exists");
    }
  
    const user = await createUser(name); 
  
    setUser(name);
  
    console.log(`User created: ${name}`);
    console.log(user);
  }
  export async function handlerReset(
    cmdName: string,
    ...args: string[]
  ): Promise<void> {
    await deleteAllUsers();
    console.log("Database reset successful.");
  }
  export async function handlerUsers(
    cmdName: string,
    ...args: string[]
  ): Promise<void> {
    const users = await getUsers();
    const config = readConfig();
  
    for (const user of users) {
      if (user.name === config.currentUserName) {
        console.log(`* ${user.name} (current)`);
      } else {
        console.log(`* ${user.name}`);
      }
    }
  }

 

export function printFeed(feed: Feed, user: User) {
  console.log(`Feed created:`);
  console.log(`* ID: ${feed.id}`);
  console.log(`* Name: ${feed.name}`);
  console.log(`* URL: ${feed.url}`);
  console.log(`* User: ${user.name}`);
  console.log(`* Created: ${feed.createdAt}`);
  console.log(`* Updated: ${feed.updatedAt}`);
}
export async function handlerAddFeed(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  if (args.length < 2) {
    throw new Error("addfeed requires a name and a url");
  }

  const feedName = args[0];
  const feedUrl = args[1];

  const feed = await createFeed(feedName, feedUrl, user.id);

  // إذا عندك enhancement تبع follow تلقائي
  const follow = await createFeedFollow(user.id, feed.id);
  if (!follow) throw new Error("Failed to create feed follow");

  console.log(`* ${follow.feedName}`);
  console.log(`* ${follow.userName}`);
}
export async function handlerFeeds(cmdName: string, ...args: string[]): Promise<void> {
  const all = await getFeeds();

  for (const row of all) {
    console.log(`* ${row.feedName}`);
    console.log(`  - ${row.feedUrl}`);
    console.log(`  - ${row.userName}`);
  }
}
type FollowRow = {
  userName: string;
  feedName: string;
};

function printFeedFollow(row: FollowRow) {

  console.log(`* ${row.feedName}`);
  console.log(`* ${row.userName}`);
}

export async function handlerFollow(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  if (args.length < 1) throw new Error("follow requires a url");

  const url = args[0];

  const feed = await getFeedByUrl(url);
  if (!feed) throw new Error("Feed not found");

  const follow = await createFeedFollow(user.id, feed.id);
  if (!follow) throw new Error("Failed to create feed follow");

  printFeedFollow({ feedName: follow.feedName, userName: follow.userName });
}
export async function handlerFollowing(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  const follows = await getFeedFollowsForUser(user.id);
  for (const f of follows) {
    console.log(`* ${f.feedName}`);
  }
}


export type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;

export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]) => {
    const cfg = readConfig();

    if (!cfg.currentUserName) {
      throw new Error("No current user set. Please login first.");
    }

    const user = await getUserByName(cfg.currentUserName);
    if (!user) {
      throw new Error("Current user does not exist");
    }

    return handler(cmdName, user, ...args);
  };
}
export async function handlerUnfollow(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  if (args.length < 1) {
    throw new Error("unfollow requires a url");
  }

  const url = args[0];

  const deleted = await deleteFeedFollowByUserAndUrl(user.id, url);

  if (!deleted) {
    throw new Error("Feed follow not found");
  }

  console.log(`Unfollowed ${url}`);
}
export function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);
  if (!match) {
    throw new Error("Invalid duration. Use formats like 500ms, 1s, 5m, 1h.");
  }

  const value = Number(match[1]);
  const unit = match[2];

  if (unit === "ms") return value;
  if (unit === "s") return value * 1000;
  if (unit === "m") return value * 60 * 1000;
  return value * 60 * 60 * 1000; // h
}
function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) return `${minutes}m${seconds}s`;
  return `${seconds}s`;
}

export async function handlerAgg(cmdName: string, ...args: string[]): Promise<void> {
  if (args.length < 1) {
    throw new Error("agg requires a time_between_reqs (e.g. 1s, 1m, 1h)");
  }

  const timeBetweenRequests = parseDuration(args[0]);

  console.log(`Collecting feeds every ${formatDuration(timeBetweenRequests)}`);

  const handleError = (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(msg);
  };


  scrapeFeeds().catch(handleError);

  const interval = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, timeBetweenRequests);


  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("Shutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}
export async function handlerBrowse(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  let limit = 2; // default
  if (args.length >= 1) {
    const n = Number(args[0]);
    if (!Number.isFinite(n) || n <= 0) {
      throw new Error("browse limit must be a positive number");
    }
    limit = Math.floor(n);
  }

  const posts = await getPostsForUser(user.id, limit);

  for (const p of posts) {
    // شكل عرض بسيط وواضح
    console.log(`* ${p.title ?? "(no title)"}`);
    console.log(`  - ${p.url}`);
    console.log(`  - ${p.feedName}`);
    if (p.publishedAt) console.log(`  - ${p.publishedAt.toISOString()}`);
  }
}