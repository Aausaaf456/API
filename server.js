

// Replace with your OpenTripMap RapidAPI key

// Route to get attractions for a city
import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";

// Load .env locally
dotenv.config();

const app = express();
app.use(cors());

// Read API key from environment variable
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
if (!RAPIDAPI_KEY) {
  console.error("❌ RAPIDAPI_KEY is not set in environment variables");
  process.exit(1);
}

// ✅ Root route
app.get("/", (req, res) => {
  res.send("✅ TouristCities API is running");
});

// Predefined city coordinates
const CITY_COORDS = {
  mumbai: { lat: 19.076, lon: 72.8777 },
  delhi: { lat: 28.6139, lon: 77.209 },
  jaipur: { lat: 26.9124, lon: 75.7873 },
  hyderabad: { lat: 17.385, lon: 78.4867 },
  goa: { lat: 15.2993, lon: 74.124 },
  agra: { lat: 27.1767, lon: 78.0081 },
  shimla: { lat: 31.1048, lon: 77.1734 },
  kashmir: { lat: 34.0837, lon: 74.7973 },
};

// Utility: get coordinates (fallback to API if city not in predefined list)
async function getCityCoordinates(cityName) {
  const lowerCity = cityName.toLowerCase();
  if (CITY_COORDS[lowerCity]) return CITY_COORDS[lowerCity];

  try {
    const geoRes = await axios.get(
      "https://opentripmap-places-v1.p.rapidapi.com/en/places/geoname",
      {
        params: { name: cityName, country: "IN" },
        headers: {
          "X-RapidAPI-Key": RAPIDAPI_KEY,
          "X-RapidAPI-Host": "opentripmap-places-v1.p.rapidapi.com",
        },
      }
    );
    if (geoRes.data.lat && geoRes.data.lon) {
      return { lat: geoRes.data.lat, lon: geoRes.data.lon };
    }
  } catch (err) {
    console.error("Geo API error:", err.message);
  }
  return null;
}

// 🎯 Tourist places route
app.get("/places/:cityName", async (req, res) => {
  const { cityName } = req.params;
  const coords = await getCityCoordinates(cityName);
  if (!coords) return res.status(404).json({ error: "City not found" });

  try {
    const attractionsRes = await axios.get(
      "https://opentripmap-places-v1.p.rapidapi.com/en/places/radius",
      {
        params: { lat: coords.lat, lon: coords.lon, radius: 10000, limit: 20, rate: 3 },
        headers: {
          "X-RapidAPI-Key": RAPIDAPI_KEY,
          "X-RapidAPI-Host": "opentripmap-places-v1.p.rapidapi.com",
        },
      }
    );

    const attractions = await Promise.all(
      (attractionsRes.data.features || []).map(async (p) => {
        let image = "/images/default.jpg";
        try {
          const detailRes = await axios.get(
            `https://opentripmap-places-v1.p.rapidapi.com/en/places/xid/${p.properties.xid}`,
            {
              headers: {
                "X-RapidAPI-Key": RAPIDAPI_KEY,
                "X-RapidAPI-Host": "opentripmap-places-v1.p.rapidapi.com",
              },
            }
          );
          if (detailRes.data.preview?.source) image = detailRes.data.preview.source;
        } catch {}
        return {
          name: p.properties.name,
          kinds: p.properties.kinds,
          xid: p.properties.xid,
          lat: p.geometry.coordinates[1],
          lon: p.geometry.coordinates[0],
          image,
        };
      })
    );

    res.json({ city: cityName, attractions });
  } catch (err) {
    console.error("Places API error:", err.message);
    res.status(500).json({ error: "Failed to fetch attractions" });
  }
});

// 🎯 Hotels route
app.get("/hotels/:cityName", async (req, res) => {
  const { cityName } = req.params;
  const coords = await getCityCoordinates(cityName);
  if (!coords) return res.status(404).json({ error: "City not found" });

  try {
    const hotelsRes = await axios.get(
      "https://opentripmap-places-v1.p.rapidapi.com/en/places/radius",
      {
        params: { lat: coords.lat, lon: coords.lon, radius: 10000, limit: 20, kinds: "other_hotels" },
        headers: {
          "X-RapidAPI-Key": RAPIDAPI_KEY,
          "X-RapidAPI-Host": "opentripmap-places-v1.p.rapidapi.com",
        },
      }
    );

    const hotels = await Promise.all(
      (hotelsRes.data.features || []).map(async (h) => {
        let image = "/images/default-hotel.jpg";
        try {
          const detailRes = await axios.get(
            `https://opentripmap-places-v1.p.rapidapi.com/en/places/xid/${h.properties.xid}`,
            {
              headers: {
                "X-RapidAPI-Key": RAPIDAPI_KEY,
                "X-RapidAPI-Host": "opentripmap-places-v1.p.rapidapi.com",
              },
            }
          );
          if (detailRes.data.preview?.source) image = detailRes.data.preview.source;
        } catch {}
        return {
          name: h.properties.name,
          xid: h.properties.xid,
          lat: h.geometry.coordinates[1],
          lon: h.geometry.coordinates[0],
          image,
        };
      })
    );

    res.json({ city: cityName, hotels });
  } catch (err) {
    console.error("Hotels API error:", err.message);
    res.status(500).json({ error: "Failed to fetch hotels" });
  }
});

// ✅ Dynamic port for Render & local
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));