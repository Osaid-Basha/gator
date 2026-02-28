2️⃣ Install dependencies
npm install
3️⃣ Setup PostgreSQL

Make sure PostgreSQL is running.

Create a database:

CREATE DATABASE gator;
4️⃣ Configure .gatorconfig.json

Create this file in your home directory:

~/.gatorconfig.json

With this content:

{
  "db_url": "postgres://postgres:YOUR_PASSWORD@localhost:5432/gator?sslmode=disable"
}

Replace YOUR_PASSWORD with your actual Postgres password.

5️⃣ Run migrations
npx drizzle-kit generate
npx drizzle-kit migrate
▶️ Running the CLI

Start the CLI with:

npm run start <command>
📌 Available Commands
👤 User Commands

Register a user:

npm run start register lane

Login:

npm run start login lane

List users:

npm run start users

Reset database:

npm run start reset
📡 Feed Commands

Add a feed:

npm run start addfeed "TechCrunch" "https://techcrunch.com/feed/"

Follow a feed:

npm run start follow "https://techcrunch.com/feed/"

Unfollow a feed:

npm run start unfollow "https://techcrunch.com/feed/"

List feeds:

npm run start feeds

Show followed feeds:

npm run start following
📰 Aggregator

Run the feed aggregator every 1 minute:

npm run start agg 1m

Stop it with:

Ctrl + C
📖 Browse Posts

Browse latest posts (default 2):

npm run start browse

Browse more posts:

npm run start browse 10