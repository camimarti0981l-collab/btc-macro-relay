const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());

const NODE_NAME = process.env.NODE_NAME || "node-relay";

app.get("/candles", async (req, res) => {
  try {
    const symbol = req.query.symbol || "BTCUSDT";
    const limit = req.query.limit || "1000";
    const endTime = req.query.endTime;
    const baseBinance = "https://" + "data-api.binance.vision/api/v3/klines";
    let url = `${baseBinance}?symbol=${symbol}&interval=1m&limit=${limit}`;
    if (endTime) url += `&endTime=${endTime}`;

    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get(["/", "/macro"], async (req, res) => {
  try {
    const apiKey = (process.env.FRED_API_KEY || "").trim();
    if (!apiKey) return res.status(500).json({ ok: false, error: "Falta FRED_API_KEY" });

    const series = ["FEDFUNDS", "DGS10", "CPIAUCSL", "M2SL", "UNRATE"];
    const results = {};
    const baseFred = "https://" + "api.stlouisfed.org/fred/series/observations";

    await Promise.all(
      series.map(async (id) => {
        const url = `${baseFred}?series_id=${id}&api_key=${apiKey}&file_type=json&sort_order=desc&limit=5`;
        const response = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0" },
        });
        const data = await response.json();
        if (data.error_message) {
          throw new Error(`FRED (${id}): ${data.error_message}`);
        }
        const valid = (data.observations || []).filter((o) => o.value !== ".");
        results[id] = valid.slice(0, 2);
      })
    );

    res.json({ ok: true, node: NODE_NAME, updatedAt: Date.now(), series: results });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Relay activo en puerto ${PORT}`));
