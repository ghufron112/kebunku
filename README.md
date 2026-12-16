# Kebunku — Smart Irrigation

Dashboard web untuk sistem **Smart Irrigation tanaman semangka** berbasis **ESP32**, **Fuzzy Mamdani**, dan **Open-Meteo Weather API**.

## Konsep Sistem

```text
Kelembapan Tanah + Peluang Hujan (Open-Meteo)
  ↓
Fuzzy Mamdani di ESP32 (9 Aturan + Centroid Defuzzification)
  ↓
Durasi Penyiraman 0–60 detik (Otomatis OFF)
  ↓
Relay → Pompa Air DC 12V → Tanaman Semangka
```

## Teknologi
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts
- **Cuaca**: Open-Meteo API
- **Hardware**: ESP32, Capacitive Soil Moisture Sensor, DHT22 (monitoring), LCD 16x2 I2C, Relay 1-Channel, Pompa DC 12V

## Fitur Utama
- **Dashboard Monitoring**: Kelembapan tanah, cuaca Open-Meteo (prioritas peluang hujan), durasi penyiraman Fuzzy Mamdani, status pompa + countdown, serta grafik kondisi kebun (`Hari Ini`, `7 Hari`, `30 Hari`).
- **Kontrol Auto / Manual**: Pilihan durasi manual (`10`, `20`, `30`, `60` detik) dengan batas keamanan maksimal 60 detik.
- **Riwayat Penyiraman**: Tersimpan di `localStorage` browser (termasuk deteksi penyiraman otomatis dari ESP32).
- **Pengaturan**: Konfigurasi `ESP32_BASE_URL`, uji koneksi (**Coba Hubungkan**), batas durasi maksimum, **Demo Mode**, dan **Mode Terang / Gelap**.
- **Firmware ESP32**: Tersedia di folder [`esp32/`](./esp32/) beserta dokumen Word dan panduan wiring.

## Cara Menjalankan

```bash
npm install
npm run dev
```
