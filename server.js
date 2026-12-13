
const express = require("express");
const Parser = require("rss-parser");
const path = require("path");

const app = express();
const parser = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "RoyalMonkeyNews/1.0" }
});

app.use(express.static(path.join(__dirname, "public")));

const categories = [
  { id: "potato", name: "Potato Exchange", query: "potato market agriculture farming" },
  { id: "banana", name: "Banana Luxury", query: "banana export banana industry fruit market" },
  { id: "brick", name: "Brickify", query: "brick construction building materials industry" }
];

function cleanTitle(title = "") {
  return title.toLowerCase()
    .replace(/\s-\s[^-]+$/, "")
    .replace(/[^\p{L}\p{N}]/gu, "").trim();
}

function googleNewsUrl(query) {
  return "https://news.google.com/rss/search?q=" +
    encodeURIComponent(query) + "&hl=en-US&gl=US&ceid=US:en";
}

app.get("/api/news", async (req, res) => {
  try {
    const results = await Promise.all(categories.map(async category => {
      try {
        const feed = await parser.parseURL(googleNewsUrl(category.query));
        return (feed.items || []).map(item => ({
          category: category.id,
          categoryName: category.name,
          title: item.title || "Untitled",
          link: item.link || "",
          date: item.isoDate || item.pubDate || "",
          source: item.creator || feed.title || "News source",
          summary: item.contentSnippet || ""
        }));
      } catch (error) {
        console.error(category.id, error.message);
        return [];
      }
    }));

    const allNews = results.flat();
    const seenLinks = new Set();
    const seenTitles = new Set();

    const uniqueNews = allNews.filter(item => {
      const link = item.link.split("?")[0].replace(/\/$/, "");
      const title = cleanTitle(item.title);

      if (!link || !title || seenLinks.has(link) || seenTitles.has(title)) {
        return false;
      }

      seenLinks.add(link);
      seenTitles.add(title);
      return true;
    });

    uniqueNews.sort((a, b) =>
      new Date(b.date || 0) - new Date(a.date || 0)
    );

    res.json({
      total: Math.min(uniqueNews.length, 50),
      updatedAt: new Date().toISOString(),
      news: uniqueNews.slice(0, 50)
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load news" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Royal Monkey running on port ${PORT}`);
});
