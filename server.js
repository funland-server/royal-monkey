

const express = require("express");
const Parser = require("rss-parser");

const app = express();
const parser = new Parser();

const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const feeds = [
  {
    category: "🥔 Potato Exchange",
    url: "https://news.google.com/rss/search?q=potato+farming+agriculture&hl=en-US&gl=US&ceid=US:en"
  },
  {
    category: "🍌 Banana Luxury",
    url: "https://news.google.com/rss/search?q=banana+industry+export&hl=en-US&gl=US&ceid=US:en"
  },
  {
    category: "🧱 Brickify",
    url: "https://news.google.com/rss/search?q=brick+construction+building+materials&hl=en-US&gl=US&ceid=US:en"
  }
];

app.get("/api/news", async (req, res) => {
  try {
    const results = await Promise.all(
      feeds.map(async feed => {
        try {
          const data = await parser.parseURL(feed.url);
          return data.items.map(item => ({
            title: item.title || "Untitled",
            link: item.link || "#",
            category: feed.category,
            date: item.pubDate || ""
          }));
        } catch (error) {
          console.error("RSS error:", error.message);
          return [];
        }
      })
    );

    const seen = new Set();

    const news = results
      .flat()
      .filter(item => {
        const key = item.title.trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
      )
      .slice(0, 50);

    res.json(news);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load news" });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Royal Monkey running on port ${PORT}`);
});
