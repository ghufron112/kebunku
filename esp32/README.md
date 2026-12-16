# Firmware ESP32 — Kebunku Smart Irrigation

Folder ini berisi sketch Arduino C++ untuk ESP32 ([kebunku_esp32.ino](./kebunku_esp32/kebunku_esp32.ino)) serta versi dokumen Microsoft Word ([Kode_Lengkap_ESP32_Kebunku.docx](./Kode_Lengkap_ESP32_Kebunku.docx)) yang terhubung langsung ke aplikasi web React melalui HTTP lokal (dengan dukungan header **CORS**).

## 1. Wiring Hardware (Sesuai Rakitan)

| Komponen | Pin ESP32 | Power | Keterangan |
|---|---|---|---|
| LCD 16x2 + Modul I2C | `SDA -> D21`, `SCL -> D22` | `VIN (5V)` & `GND` | Menampilkan IP, sensor, Fuzzy, countdown pompa |
| DHT22 | `DATA -> D4` | `3V3` & `GND` | Monitoring suhu & kelembapan udara saja |
| Capacitive Soil Moisture Sensor | `AOUT -> D34` | `3V3` & `GND` | Input utama Fuzzy Mamdani (`0–100%`) |
| Relay 1-Channel | `IN -> D26` | `VIN (5V)` & `GND` | Mengontrol Pompa DC 12V (`RELAY_ACTIVE_LOW = true`) |

## 2. Library Arduino IDE

Install library berikut melalui **Arduino Library Manager**:
1. **LiquidCrystal I2C** (by Frank de Brabander)
2. **DHT sensor library** (by Adafruit) + **Adafruit Unified Sensor**
3. **ArduinoJson** (versi `7.x` by Benoit Blanchon)

## 3. Cara Menghubungkan ke Web Kebunku

1. Ubah `WIFI_SSID`, `WIFI_PASSWORD`, dan koordinat `OPEN_METEO_LAT`/`OPEN_METEO_LON` di `kebunku_esp32.ino`.
2. Upload ke ESP32 melalui Arduino IDE.
3. Lihat IP ESP32 yang muncul di **LCD 16x2** atau **Serial Monitor (`115200 baud`)**, misalnya `http://192.168.1.45`.
4. Buka web **Kebunku → Pengaturan**, masukkan URL ESP32 tersebut, klik **Coba Hubungkan**, lalu matikan **Demo Mode**.
