/*
 * =====================================================================
 *  KEBUNKU - SMART IRRIGATION FIRMWARE (ESP32)
 *  Sinkron penuh dengan Aplikasi Web React Kebunku
 * =====================================================================
 *
 *  HARDWARE YANG DIRAKIT:
 *  1. ESP32 DevKit + Expansion Shield
 *  2. LCD 16x2 + Modul I2C  -> SDA = GPIO 21 (D21), SCL = GPIO 22 (D22), VCC = VIN (5V)
 *  3. DHT22 (Monitoring)    -> DATA = GPIO 4 (D4), VCC = 3V3
 *  4. Capacitive Soil Sens. -> AOUT = GPIO 34 (D34), VCC = 3V3
 *  5. Relay 1-Channel       -> IN = GPIO 26 (D26), VCC = VIN (5V) -> Pompa DC 12V
 *
 *  ALUR UTAMA:
 *  Kelembapan Tanah (0-100%) + Peluang Hujan Open-Meteo (0-100%)
 *    -> Fuzzy Mamdani di ESP32 (Fuzzification -> 9 Rules -> Aggregation -> Centroid)
 *    -> Durasi Penyiraman 0-60 detik
 *    -> Relay -> Pompa Air 12V -> Tanaman Semangka
 *
 *  LIBRARY ARDUINO IDE YANG WAJIB DIINSTALL:
 *  1. LiquidCrystal I2C (by Frank de Brabander)
 *  2. DHT sensor library (by Adafruit) + Adafruit Unified Sensor
 *  3. ArduinoJson (v7.x by Benoit Blanchon)
 * =====================================================================
 */

#include <WiFi.h>
#include <WebServer.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

// ===================== 1. KONFIGURASI WI-FI, CLOUD FIREBASE & LOKASI =====================
const char* WIFI_SSID = "NAMA_WIFI_ANDA";
const char* WIFI_PASSWORD = "PASSWORD_WIFI_ANDA";

// URL Firebase Realtime Database (untuk kontrol dari HP lewat Vercel HTTPS)
// Contoh: "https://kebunku-iot-default-rtdb.asia-southeast1.firebasedatabase.app"
// Biarkan kosong "" jika hanya memakai HTTP lokal
const char* FIREBASE_DB_URL = "https://smartgarden-b3cf0-default-rtdb.asia-southeast1.firebasedatabase.app";

// Koordinat kebun untuk Open-Meteo (samakan dengan Pengaturan di Web)
const char* OPEN_METEO_LAT = "-6.2088";
const char* OPEN_METEO_LON = "106.8456";

// ===================== 2. KONFIGURASI PIN HARDWARE =====================
constexpr int PIN_SDA = 21;       // LCD I2C SDA (D21)
constexpr int PIN_SCL = 22;       // LCD I2C SCL (D22)
constexpr int PIN_DHT22 = 4;      // DHT22 DATA (D4)
constexpr int PIN_SOIL_ADC = 34;  // Capacitive Soil Moisture AOUT (D34)
constexpr int PIN_RELAY = 26;     // Relay IN (D26) - ubah jika jumper di pin lain

// Alamat I2C LCD 16x2 (umumnya 0x27, jika layar kosong coba ganti ke 0x3F)
constexpr uint8_t LCD_I2C_ADDR = 0x27;

// Sebagian besar modul relay 5V aktif saat LOW (LOW = Pompa ON, HIGH = Pompa OFF)
constexpr bool RELAY_ACTIVE_LOW = true;

// Kalibrasi ADC Capacitive Soil Moisture Sensor (sesuaikan dengan sensor Anda)
constexpr int SOIL_ADC_DRY = 3100; // Nilai ADC saat sensor kering di udara (0%)
constexpr int SOIL_ADC_WET = 1350; // Nilai ADC saat sensor dicelup air (100%)

// ===================== 3. KONSTANTA KEAMANAN & INTERVAL =====================
constexpr int HARD_MAX_PUMP_SECONDS = 60;
constexpr unsigned long SENSOR_INTERVAL_MS = 3000;
constexpr unsigned long LCD_INTERVAL_MS = 3500;
constexpr unsigned long WEATHER_INTERVAL_MS = 10UL * 60UL * 1000UL; // 10 menit
constexpr unsigned long AUTO_COOLDOWN_MS = 30UL * 60UL * 1000UL;    // jeda siram otomatis 30 menit

DHT dht(PIN_DHT22, DHT22);
LiquidCrystal_I2C lcd(LCD_I2C_ADDR, 16, 2);
WebServer server(80);

// ===================== 4. STATE SISTEM =====================
float soilMoisture = 0.0f;
float airTemperature = 0.0f;
float airHumidity = 0.0f;
float rainChance = -1.0f; // -1 = data cuaca Open-Meteo belum tersedia
int fuzzyDuration = 0;

bool soilValid = false;
bool weatherValid = false;

String currentMode = "auto"; // "auto" | "manual"
int maxDuration = HARD_MAX_PUMP_SECONDS;

String pumpStatus = "ready"; // "ready" | "watering" | "off"
unsigned long pumpStartMs = 0;
unsigned long pumpTargetMs = 0;
unsigned long lastAutoWaterMs = 0;

unsigned long lastSensorReadMs = 0;
unsigned long lastWeatherFetchMs = 0;
unsigned long lastLcdRefreshMs = 0;
unsigned long lastLcdReinitMs = 0;
uint8_t lcdPage = 0;

constexpr unsigned long LCD_REINIT_INTERVAL_MS = 60UL * 1000UL;
constexpr unsigned long FIREBASE_PUSH_INTERVAL_MS = 3000UL;
constexpr unsigned long FIREBASE_CMD_INTERVAL_MS = 2000UL;

unsigned long lastFirebasePushMs = 0;
unsigned long lastFirebaseCmdMs = 0;
unsigned long cloudHeartbeat = 0;
double lastProcessedCmdId = 0;
double lastProcessedModeTs = 0;
double lastProcessedSettingsTs = 0;

// Pulihkan LCD I2C jika terkena noise EMI saat relay/pompa menyala atau mati
void recoverLcd() {
  delay(80);
  Wire.begin(PIN_SDA, PIN_SCL);
  Wire.setClock(50000); // 50 kHz lebih tahan noise EMI daripada 100 kHz
  lcd.init();
  lcd.backlight();
}

// ===================== 5. HELPER RELAY & KEAMANAN POMPA =====================
void setRelayState(bool on) {
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(PIN_RELAY, on ? LOW : HIGH);
  } else {
    digitalWrite(PIN_RELAY, on ? HIGH : LOW);
  }
}

int clampDuration(int seconds) {
  if (seconds <= 0) return 0;
  int safeMax = max(1, min(maxDuration, HARD_MAX_PUMP_SECONDS));
  return min(seconds, safeMax);
}

int getRemainingPumpSeconds() {
  if (pumpStatus != "watering") return 0;
  unsigned long elapsed = millis() - pumpStartMs;
  if (elapsed >= pumpTargetMs) return 0;
  return (int)((pumpTargetMs - elapsed + 999) / 1000);
}

void startPump(int durationSeconds) {
  int safeSec = clampDuration(durationSeconds);
  if (safeSec <= 0) return;
  pumpStatus = "watering";
  pumpStartMs = millis();
  pumpTargetMs = (unsigned long)safeSec * 1000UL;
  setRelayState(true);
  recoverLcd();
  Serial.printf("[PUMP] ON selama %d detik\n", safeSec);
}

void stopPump(bool manualOff) {
  setRelayState(false);
  pumpTargetMs = 0;
  pumpStatus = manualOff ? "off" : "ready";
  recoverLcd();
  Serial.printf("[PUMP] OFF (status=%s)\n", pumpStatus.c_str());
}

// ===================== 6. TAMPILAN LCD 16x2 I2C =====================
void lcdPrintLine(uint8_t row, const String& text) {
  String padded = text;
  if (padded.length() > 16) padded = padded.substring(0, 16);
  while (padded.length() < 16) padded += " ";
  lcd.setCursor(0, row);
  lcd.print(padded);
}

void updateLcdDisplay() {
  if (pumpStatus == "watering") {
    String modeTag = (currentMode == "auto") ? "AUTO" : "MAN";
    lcdPrintLine(0, "MENYIRAM [" + modeTag + "]");
    lcdPrintLine(1, "Sisa: " + String(getRemainingPumpSeconds()) + " detik");
    return;
  }

  if (lcdPage == 0) {
    String rainStr = weatherValid ? (String((int)round(rainChance)) + "%") : "--";
    String soilStr = soilValid ? (String((int)round(soilMoisture)) + "%") : "--";
    lcdPrintLine(0, "Tnh:" + soilStr + " Hjn:" + rainStr);
    String modeTag = (currentMode == "auto") ? "AUTO" : "MAN";
    lcdPrintLine(1, "Fzy:" + String(fuzzyDuration) + "s [" + modeTag + "]");
  } else {
    lcdPrintLine(0, "S:" + String((int)round(airTemperature)) + "C U:" + String((int)round(airHumidity)) + "%");
    String pLabel = (pumpStatus == "off") ? "MATI" : "SIAP";
    lcdPrintLine(1, "Pompa: " + pLabel);
  }
  lcdPage = (lcdPage + 1) % 2;
}

// ===================== 7. FUZZY MAMDANI (CENTROID) =====================
float trapMF(float x, float a, float b, float c, float d) {
  if (x <= a || x >= d) return 0.0f;
  if (x >= b && x <= c) return 1.0f;
  if (x > a && x < b) return (x - a) / (b - a);
  return (d - x) / (d - c);
}

float triMF(float x, float a, float b, float c) {
  if (x <= a || x >= c) return 0.0f;
  if (x == b) return 1.0f;
  if (x > a && x < b) return (x - a) / (b - a);
  return (c - x) / (c - b);
}

int computeFuzzyMamdani(float soil, float rain) {
  // 1. Fuzzification Input: Kelembapan Tanah (0-100%)
  float soilKering = trapMF(soil, -1.0f, 0.0f, 30.0f, 45.0f);
  float soilSedang = triMF(soil, 35.0f, 55.0f, 75.0f);
  float soilLembap = trapMF(soil, 65.0f, 80.0f, 100.0f, 101.0f);

  // 1. Fuzzification Input: Peluang Hujan (0-100%)
  float rainRendah = trapMF(rain, -1.0f, 0.0f, 25.0f, 40.0f);
  float rainSedang = triMF(rain, 30.0f, 50.0f, 70.0f);
  float rainTinggi = trapMF(rain, 60.0f, 75.0f, 100.0f, 101.0f);

  // 2. Rule Evaluation (9 Aturan Fuzzy Mamdani)
  float r1 = min(soilKering, rainRendah); // Lama
  float r2 = min(soilKering, rainSedang); // Sedang
  float r3 = min(soilKering, rainTinggi); // Singkat
  float r4 = min(soilSedang, rainRendah); // Sedang
  float r5 = min(soilSedang, rainSedang); // Singkat
  float r6 = min(soilSedang, rainTinggi); // Tidak Menyiram
  float r7 = min(soilLembap, rainRendah); // Singkat
  float r8 = min(soilLembap, rainSedang); // Tidak Menyiram
  float r9 = min(soilLembap, rainTinggi); // Tidak Menyiram

  // 3. Aggregation per Output Set
  float outTidak   = max(r6, max(r8, r9));
  float outSingkat = max(r3, max(r5, r7));
  float outSedang  = max(r2, r4);
  float outLama    = r1;

  // 4. Defuzzification (Centroid diskrit 0..60 detik)
  float numerator = 0.0f;
  float denominator = 0.0f;

  for (int x = 0; x <= HARD_MAX_PUMP_SECONDS; x++) {
    float xf = (float)x;
    float muTidak   = min(outTidak,   trapMF(xf, -1.0f, 0.0f, 5.0f, 12.0f));
    float muSingkat = min(outSingkat, triMF(xf, 8.0f, 18.0f, 28.0f));
    float muSedang  = min(outSedang,  triMF(xf, 22.0f, 34.0f, 46.0f));
    float muLama    = min(outLama,    trapMF(xf, 40.0f, 50.0f, 60.0f, 61.0f));

    float muAgg = max(max(muTidak, muSingkat), max(muSedang, muLama));
    numerator += xf * muAgg;
    denominator += muAgg;
  }

  if (denominator <= 0.0001f) return 0;

  int result = (int)round(numerator / denominator);
  if (outTidak >= max(outSingkat, max(outSedang, outLama)) && result < 6) {
    return 0;
  }

  return clampDuration(result);
}

// ===================== 8. BACA SENSOR & OPEN-METEO =====================
void readSensors() {
  long adcSum = 0;
  for (int i = 0; i < 5; i++) {
    adcSum += analogRead(PIN_SOIL_ADC);
    delay(5);
  }
  int adcAvg = (int)(adcSum / 5);

  if (adcAvg > 0 && adcAvg < 4095) {
    float pct = (float)(SOIL_ADC_DRY - adcAvg) * 100.0f / (float)(SOIL_ADC_DRY - SOIL_ADC_WET);
    soilMoisture = constrain(pct, 0.0f, 100.0f);
    soilValid = true;
  } else {
    soilValid = false;
  }

  // DHT22 hanya untuk monitoring suhu & kelembapan udara
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (!isnan(t)) airTemperature = t;
  if (!isnan(h)) airHumidity = h;
}

void fetchOpenMeteoRainChance() {
  if (WiFi.status() != WL_CONNECTED) {
    weatherValid = false;
    return;
  }

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;

  String url = String("https://api.open-meteo.com/v1/forecast?latitude=") +
               OPEN_METEO_LAT + "&longitude=" + OPEN_METEO_LON +
               "&current=temperature_2m&hourly=precipitation_probability&forecast_days=1&timezone=auto";

  if (!http.begin(client, url)) {
    weatherValid = false;
    return;
  }

  http.setTimeout(6000);
  int httpCode = http.GET();
  if (httpCode == HTTP_CODE_OK) {
    JsonDocument doc;
    DeserializationError err = deserializeJson(doc, http.getString());
    if (!err && doc["hourly"]["precipitation_probability"].is<JsonArray>()) {
      JsonArray probs = doc["hourly"]["precipitation_probability"];
      JsonArray times = doc["hourly"]["time"];
      String currentTime = doc["current"]["time"] | "";
      String currentHourPrefix = currentTime.length() >= 13 ? currentTime.substring(0, 13) : "";

      int targetIdx = 0;
      if (currentHourPrefix.length() == 13 && times.size() == probs.size()) {
        for (size_t i = 0; i < times.size(); i++) {
          String t = times[i] | "";
          if (t.startsWith(currentHourPrefix)) {
            targetIdx = (int)i;
            break;
          }
        }
      }

      if ((int)probs.size() > targetIdx) {
        float prob = probs[targetIdx].as<float>();
        if (prob >= 0.0f && prob <= 100.0f) {
          rainChance = prob;
          weatherValid = true;
          Serial.printf("[OPEN-METEO] Peluang hujan jam ini: %.0f%%\n", rainChance);
        }
      }
    } else {
      weatherValid = false;
    }
  } else {
    weatherValid = false;
    Serial.printf("[OPEN-METEO] Gagal HTTP %d\n", httpCode);
  }
  http.end();
}

// ===================== 9. CORS & REST API UNTUK WEB REACT =====================
void sendCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
  server.sendHeader("Access-Control-Allow-Private-Network", "true");
}

void handleOptions() {
  sendCorsHeaders();
  server.send(204);
}

void handleGetStatus() {
  sendCorsHeaders();
  JsonDocument doc;
  bool isValidData = soilValid && weatherValid;

  doc["soilMoisture"] = round(soilMoisture);
  doc["temperature"] = round(airTemperature * 10.0f) / 10.0f;
  doc["airHumidity"] = round(airHumidity);
  doc["rainChance"] = weatherValid ? round(rainChance) : -1;
  doc["fuzzyDuration"] = isValidData ? fuzzyDuration : 0;
  doc["pumpStatus"] = pumpStatus;
  doc["pumpRemainingSeconds"] = getRemainingPumpSeconds();
  doc["mode"] = currentMode;
  doc["maxDuration"] = maxDuration;
  doc["isValidData"] = isValidData;

  String body;
  serializeJson(doc, body);
  server.send(200, "application/json", body);
}

void handlePostMode() {
  sendCorsHeaders();
  JsonDocument doc;
  if (deserializeJson(doc, server.arg("plain")) != DeserializationError::Ok) {
    server.send(400, "application/json", "{\"error\":\"JSON tidak valid\"}");
    return;
  }
  String nextMode = doc["mode"] | "auto";
  if (nextMode != "auto" && nextMode != "manual") {
    server.send(400, "application/json", "{\"error\":\"Mode harus auto atau manual\"}");
    return;
  }
  currentMode = nextMode;
  updateLcdDisplay();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handlePostPump() {
  sendCorsHeaders();
  JsonDocument doc;
  if (deserializeJson(doc, server.arg("plain")) != DeserializationError::Ok) {
    server.send(400, "application/json", "{\"error\":\"JSON tidak valid\"}");
    return;
  }
  String action = doc["action"] | "off";
  int requestedSec = doc["durationSeconds"] | 0;

  if (action == "on") {
    int safeSec = clampDuration(requestedSec);
    if (safeSec <= 0) {
      server.send(400, "application/json", "{\"error\":\"Durasi harus 1-60 detik\"}");
      return;
    }
    startPump(safeSec);
  } else {
    stopPump(true);
  }
  updateLcdDisplay();
  server.send(200, "application/json", "{\"ok\":true}");
}

void handlePostSettings() {
  sendCorsHeaders();
  JsonDocument doc;
  if (deserializeJson(doc, server.arg("plain")) != DeserializationError::Ok) {
    server.send(400, "application/json", "{\"error\":\"JSON tidak valid\"}");
    return;
  }
  int requestedMax = doc["maxDuration"] | HARD_MAX_PUMP_SECONDS;
  maxDuration = max(1, min(requestedMax, HARD_MAX_PUMP_SECONDS));
  server.send(200, "application/json", "{\"ok\":true}");
}

// ===================== 9B. CLOUD SYNC FIREBASE RTDB (UNTUK VERCEL & HP) =====================
bool isFirebaseEnabled() {
  return strlen(FIREBASE_DB_URL) > 10 && WiFi.status() == WL_CONNECTED;
}

void pushStatusToFirebase() {
  if (!isFirebaseEnabled()) return;

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;

  String url = String(FIREBASE_DB_URL) + "/kebunku/status.json";
  if (!http.begin(client, url)) return;

  http.setTimeout(5000);
  http.addHeader("Content-Type", "application/json");

  JsonDocument doc;
  bool isValidData = soilValid && weatherValid;
  cloudHeartbeat++;

  doc["soilMoisture"] = round(soilMoisture);
  doc["temperature"] = round(airTemperature * 10.0f) / 10.0f;
  doc["airHumidity"] = round(airHumidity);
  doc["rainChance"] = weatherValid ? round(rainChance) : -1;
  doc["fuzzyDuration"] = isValidData ? fuzzyDuration : 0;
  doc["pumpStatus"] = pumpStatus;
  doc["pumpRemainingSeconds"] = getRemainingPumpSeconds();
  doc["mode"] = currentMode;
  doc["maxDuration"] = maxDuration;
  doc["isValidData"] = isValidData;
  doc["heartbeat"] = cloudHeartbeat;

  String payload;
  serializeJson(doc, payload);
  http.PUT(payload);
  http.end();
}

void pollCommandsFromFirebase() {
  if (!isFirebaseEnabled()) return;

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;

  String url = String(FIREBASE_DB_URL) + "/kebunku/command.json";
  if (!http.begin(client, url)) return;

  http.setTimeout(5000);
  int code = http.GET();
  if (code == HTTP_CODE_OK) {
    String body = http.getString();
    if (body != "null" && body.length() > 2) {
      JsonDocument doc;
      if (deserializeJson(doc, body) == DeserializationError::Ok) {
        bool stateChanged = false;

        double modeTs = doc["modeUpdatedAt"] | 0.0;
        if (modeTs > lastProcessedModeTs) {
          String nextMode = doc["mode"] | "auto";
          if (nextMode == "auto" || nextMode == "manual") {
            currentMode = nextMode;
            lastProcessedModeTs = modeTs;
            stateChanged = true;
          }
        }

        double settingsTs = doc["settingsUpdatedAt"] | 0.0;
        if (settingsTs > lastProcessedSettingsTs) {
          int reqMax = doc["maxDuration"] | HARD_MAX_PUMP_SECONDS;
          maxDuration = max(1, min(reqMax, HARD_MAX_PUMP_SECONDS));
          lastProcessedSettingsTs = settingsTs;
          stateChanged = true;
        }

        double cmdId = doc["commandId"] | 0.0;
        if (cmdId > lastProcessedCmdId) {
          lastProcessedCmdId = cmdId;
          String action = doc["action"] | "off";
          int dur = doc["durationSeconds"] | 0;
          if (action == "on") {
            startPump(dur);
          } else {
            stopPump(true);
          }
          stateChanged = true;
        }

        if (stateChanged) {
          updateLcdDisplay();
          pushStatusToFirebase();
        }
      }
    }
  }
  http.end();
}

// ===================== 10. SETUP & LOOP =====================
void setup() {
  Serial.begin(115200);
  pinMode(PIN_RELAY, OUTPUT);
  setRelayState(false); // Pastikan pompa mati saat awal menyala

  // Inisialisasi LCD 16x2 I2C (D21 = SDA, D22 = SCL) dengan clock 50 kHz tahan noise
  Wire.begin(PIN_SDA, PIN_SCL);
  Wire.setClock(50000);
  lcd.init();
  lcd.backlight();
  lcdPrintLine(0, "Kebunku IoT");
  lcdPrintLine(1, "Koneksi Wi-Fi...");

  dht.begin();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Menghubungkan ke Wi-Fi");
  unsigned long startWait = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startWait < 15000) {
    delay(400);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    String ipStr = WiFi.localIP().toString();
    Serial.println("IP ESP32: http://" + ipStr);
    lcdPrintLine(0, "Wi-Fi Terhubung");
    lcdPrintLine(1, ipStr);
    delay(3500);
  } else {
    lcdPrintLine(0, "Wi-Fi Gagal!");
    lcdPrintLine(1, "Cek SSID/Pass");
    delay(2500);
  }

  // Registrasi endpoint REST API + preflight OPTIONS untuk CORS
  server.on("/api/status", HTTP_GET, handleGetStatus);
  server.on("/api/status", HTTP_OPTIONS, handleOptions);
  server.on("/api/mode", HTTP_POST, handlePostMode);
  server.on("/api/mode", HTTP_OPTIONS, handleOptions);
  server.on("/api/pump", HTTP_POST, handlePostPump);
  server.on("/api/pump", HTTP_OPTIONS, handleOptions);
  server.on("/api/settings", HTTP_POST, handlePostSettings);
  server.on("/api/settings", HTTP_OPTIONS, handleOptions);

  server.begin();

  readSensors();
  fetchOpenMeteoRainChance();
  if (soilValid && weatherValid) {
    fuzzyDuration = computeFuzzyMamdani(soilMoisture, rainChance);
  }
  updateLcdDisplay();
}

void loop() {
  server.handleClient();
  unsigned long now = millis();

  // 1. Keamanan Pompa: otomatis OFF saat timer berakhir
  if (pumpStatus == "watering" && (now - pumpStartMs >= pumpTargetMs)) {
    stopPump(false);
    updateLcdDisplay();
  }

  // 2. Pembacaan Sensor & Evaluasi Fuzzy Mamdani
  if (now - lastSensorReadMs >= SENSOR_INTERVAL_MS) {
    lastSensorReadMs = now;
    readSensors();

    if (soilValid && weatherValid) {
      fuzzyDuration = computeFuzzyMamdani(soilMoisture, rainChance);

      if (currentMode == "auto" &&
          pumpStatus == "ready" &&
          fuzzyDuration > 0 &&
          (lastAutoWaterMs == 0 || now - lastAutoWaterMs >= AUTO_COOLDOWN_MS)) {
        lastAutoWaterMs = now;
        startPump(fuzzyDuration);
      }
    } else {
      fuzzyDuration = 0; // Data tidak valid -> penyiraman otomatis ditunda
    }
  }

  // 3. Pembaruan Peluang Hujan Open-Meteo setiap 10 menit
  if (now - lastWeatherFetchMs >= WEATHER_INTERVAL_MS) {
    lastWeatherFetchMs = now;
    fetchOpenMeteoRainChance();
  }

  // 4. Auto-recovery LCD berkala tiap 60 detik (jaga-jaga dari noise EMI)
  if (now - lastLcdReinitMs >= LCD_REINIT_INTERVAL_MS) {
    lastLcdReinitMs = now;
    recoverLcd();
    updateLcdDisplay();
  }

  // 5. Refresh tampilan LCD 16x2
  unsigned long lcdInterval = (pumpStatus == "watering") ? 1000UL : LCD_INTERVAL_MS;
  if (now - lastLcdRefreshMs >= lcdInterval) {
    lastLcdRefreshMs = now;
    updateLcdDisplay();
  }

  // 6. Sinkronisasi Cloud Firebase RTDB (untuk kontrol dari HP lewat Vercel HTTPS)
  if (isFirebaseEnabled()) {
    if (now - lastFirebaseCmdMs >= FIREBASE_CMD_INTERVAL_MS) {
      lastFirebaseCmdMs = now;
      pollCommandsFromFirebase();
    }
    if (now - lastFirebasePushMs >= FIREBASE_PUSH_INTERVAL_MS) {
      lastFirebasePushMs = now;
      pushStatusToFirebase();
    }
  }
}
