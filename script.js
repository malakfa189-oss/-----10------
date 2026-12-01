const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const statusMsg = document.getElementById("statusMsg");
const weatherCard = document.getElementById("weatherCard");
const cityNameEl = document.getElementById("cityName");
const countryNameEl = document.getElementById("countryName");
const temperatureEl = document.getElementById("temperature");
const weatherConditionEl = document.getElementById("weatherCondition");
const windSpeedEl = document.getElementById("windSpeed");
const humidityEl = document.getElementById("humidity");
const historyList = document.getElementById("historyList");
const emptyHistory = document.getElementById("emptyHistory");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const STORAGE_KEY = "malak_weather_recent_searches";

function getWeatherDescription(code) {
  const codes = {
    0: "سماء صافية",
    1: "صافي غالباً",
    2: "غائم جزئياً",
    3: "غائم كلياً",
    45: "ضباب",
    48: "ضباب متجمد",
    51: "رذاذ خفيف",
    53: "رذاذ متوسط",
    55: "رذاذ كثيف",
    61: "أمطار خفيفة",
    63: "أمطار متوسطة",
    65: "أمطار غزيرة",
    71: "ثلوج خفيفة",
    80: "زخات مطر خفيفة",
    81: "زخات مطر متوسطة",
    95: "عواصف رعدية"
  };
  return codes[code] || "طقس معتدل";
}

function getSearchHistory() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

function saveCityToHistory(city) {
  let history = getSearchHistory();
  history = history.filter((item) => item.toLowerCase() !== city.toLowerCase());
  history.unshift(city);
  if (history.length > 6) {
    history = history.slice(0, 6);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = getSearchHistory();
  historyList.innerHTML = "";

  if (history.length === 0) {
    emptyHistory.style.display = "block";
    clearHistoryBtn.style.display = "none";
    return;
  }

  emptyHistory.style.display = "none";
  clearHistoryBtn.style.display = "inline-block";

  history.forEach((city) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "history-chip";
    btn.textContent = city;
    btn.addEventListener("click", () => {
      cityInput.value = city;
      fetchWeatherForCity(city);
    });
    li.appendChild(btn);
    historyList.appendChild(li);
  });
}

function showStatus(message, type) {
  statusMsg.textContent = message;
  statusMsg.className = `status-msg ${type}`;
}

function hideStatus() {
  statusMsg.className = "status-msg";
  statusMsg.textContent = "";
}

async function fetchWeatherForCity(query) {
  const cleanQuery = query.trim();
  if (!cleanQuery) return;

  showStatus("جاري جلب بيانات الطقس...", "loading");

  try {
    let latitude;
    let longitude;
    let displayName;
    let countryName;

    if (cleanQuery.toLowerCase() === "gaza" || cleanQuery === "غزة") {
      latitude = 31.5017;
      longitude = 34.4668;
      displayName = "Gaza";
      countryName = "Palestine";
    } else {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        cleanQuery
      )}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) {
        throw new Error("تعذر الاتصال بخدمة البحث عن المدن.");
      }
      const geoData = await geoRes.json();

      if (!geoData.results || geoData.results.length === 0) {
        throw new Error("لم يتم العثور على المدينة. جرّب كتابة الاسم بالإنجليزية مثل London أو Tokyo.");
      }

      const place = geoData.results[0];
      latitude = place.latitude;
      longitude = place.longitude;
      displayName = place.name;
      countryName = place.country || "";
    }

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
    const weatherRes = await fetch(weatherUrl);
    if (!weatherRes.ok) {
      throw new Error("تعذر جلب بيانات الطقس الحالية.");
    }

    const weatherData = await weatherRes.json();
    const current = weatherData.current;

    cityNameEl.textContent = displayName;
    countryNameEl.textContent = countryName;
    temperatureEl.textContent = `${Math.round(current.temperature_2m)}°C`;
    weatherConditionEl.textContent = getWeatherDescription(current.weather_code);
    windSpeedEl.textContent = `${current.wind_speed_10m} km/h`;
    humidityEl.textContent = `${current.relative_humidity_2m}%`;

    weatherCard.classList.add("visible");
    hideStatus();
    saveCityToHistory(displayName);
  } catch (error) {
    weatherCard.classList.remove("visible");
    showStatus(error.message || "حدث خطأ أثناء جلب البيانات.", "error");
  }
}

searchBtn.addEventListener("click", () => {
  fetchWeatherForCity(cityInput.value);
});

cityInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    fetchWeatherForCity(cityInput.value);
  }
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  renderHistory();
});

renderHistory();
fetchWeatherForCity("Gaza");