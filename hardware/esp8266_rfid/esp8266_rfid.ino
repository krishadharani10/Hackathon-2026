/**
 * BRTS Smart System — ESP8266 + RC522 RFID Reader Firmware
 * ──────────────────────────────────────────────────────────
 * Hardware:
 *   • ESP8266 NodeMCU v3 (or v2)
 *   • MFRC522 RC522 RFID Module (13.56 MHz, 3.3V)
 *   • Green LED on D1 (GPIO5) — success
 *   • Red   LED on D2 (GPIO4) — error / card not found
 *   • Buzzer on D0 (GPIO16)   — optional audio feedback
 *
 * Wiring (RC522 → NodeMCU):
 *   RC522 SDA  → D4 (GPIO2)
 *   RC522 SCK  → D5 (GPIO14)
 *   RC522 MOSI → D7 (GPIO13)
 *   RC522 MISO → D6 (GPIO12)
 *   RC522 RST  → D3 (GPIO0)
 *   RC522 3.3V → 3.3V   ⚠️ NOT 5V!
 *   RC522 GND  → GND
 *
 * Libraries required (install via Arduino IDE Library Manager):
 *   • MFRC522 by GithubCommunity
 *   • ESP8266WiFi (bundled with ESP8266 board package)
 *   • ESP8266HTTPClient (bundled with ESP8266 board package)
 *   • ArduinoJson by Benoit Blanchon (version 6.x)
 *
 * Board setup in Arduino IDE:
 *   Tools → Board → ESP8266 Boards → NodeMCU 1.0 (ESP-12E Module)
 *   Tools → Upload Speed → 115200
 *   Tools → Flash Size → 4MB (FS:2MB OTA:~1019KB)
 *
 * ──────────────────────────────────────────────────────────
 * CONFIGURE THE FOUR LINES BELOW BEFORE FLASHING:
 */

#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <SPI.h>
#include "MFRC522.h"

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
//  ⚙️  CONFIGURE THESE BEFORE FLASHING
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const char* WIFI_SSID     = "Indra";
const char* WIFI_PASSWORD = "mahi1011";

const char* SERVER_IP     = "10.225.209.70";        // Auto-filled by AI Assistant based on your current connection
const int   SERVER_PORT   = 5000;                   // ← backend port (default 5000)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Pin definitions
#define SS_PIN    2   // D4 — RC522 SDA/SS
#define RST_PIN   0   // D3 — RC522 RST
#define LED_GREEN 5   // D1 — Green LED (success)
#define LED_RED   4   // D2 — Red LED (error)
#define BUZZER   16   // D0 — Buzzer (optional)

MFRC522 rfid(SS_PIN, RST_PIN);

// Cooldown: ignore duplicate taps within 3 seconds
unsigned long lastTapMillis = 0;
const unsigned long TAP_COOLDOWN_MS = 3000;

// ──────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();

  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_RED,   OUTPUT);
  pinMode(BUZZER,    OUTPUT);

  // Startup blink
  digitalWrite(LED_GREEN, HIGH);
  delay(300);
  digitalWrite(LED_GREEN, LOW);
  digitalWrite(LED_RED, HIGH);
  delay(300);
  digitalWrite(LED_RED, LOW);

  // Connect to WiFi
  Serial.print("\nConnecting to WiFi: ");
  Serial.println(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("\n✅ WiFi connected!");
  Serial.print("📡 ESP8266 IP: ");
  Serial.println(WiFi.localIP());
  Serial.println("🎴 Ready — waiting for RFID card...\n");

  // Both LEDs solid for 1 second = WiFi connected
  digitalWrite(LED_GREEN, HIGH);
  digitalWrite(LED_RED,   HIGH);
  delay(1000);
  digitalWrite(LED_GREEN, LOW);
  digitalWrite(LED_RED,   LOW);
}

// ──────────────────────────────────────────────
void loop() {
  // Check WiFi reconnect
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("⚠️  WiFi lost. Reconnecting...");
    WiFi.reconnect();
    delay(2000);
    return;
  }

  // Wait for new card
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) {
    return;
  }

  // Cooldown check
  unsigned long now = millis();
  if (now - lastTapMillis < TAP_COOLDOWN_MS) {
    rfid.PICC_HaltA();
    return;
  }
  lastTapMillis = now;

  // Build UID string (e.g. "C44ED845")
  String cardUID = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) cardUID += "0";
    cardUID += String(rfid.uid.uidByte[i], HEX);
  }
  cardUID.toUpperCase();

  Serial.print("🎴 Card tapped — UID: ");
  Serial.println(cardUID);

  // POST to backend
  bool success = postCardUID(cardUID);

  if (success) {
    flashLED(LED_GREEN, 2, 200);   // 2 green blinks
    beep(1, 150);                  // short beep
    Serial.println("✅ Card accepted — kiosk UI notified via Socket.io\n");
  } else {
    flashLED(LED_RED, 3, 150);     // 3 red blinks
    Serial.println("❌ Card not registered or server error\n");
  }

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}

// ──────────────────────────────────────────────
// POST /api/auth/verify-card
// Returns true if server responds 200 (user found)
// ──────────────────────────────────────────────
bool postCardUID(String cardUID) {
  WiFiClient client;
  HTTPClient http;

  String url = "http://" + String(SERVER_IP) + ":" + String(SERVER_PORT) + "/api/auth/verify-card";

  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");

  // Build JSON body: { "cardUID": "C44ED845" }
  String body = "{\"cardUID\":\"" + cardUID + "\"}";

  int httpCode = http.POST(body);

  Serial.print("   HTTP status: ");
  Serial.println(httpCode);

  if (httpCode == 200) {
    // Server also emits rfid:tap socket event automatically
    // so the kiosk UI advances without any extra code here
    http.end();
    return true;
  } else if (httpCode == 404) {
    Serial.println("   → Card not found in system");
  } else {
    Serial.print("   → Unexpected response: ");
    Serial.println(http.getString());
  }

  http.end();
  return false;
}

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────
void flashLED(int pin, int times, int delayMs) {
  for (int i = 0; i < times; i++) {
    digitalWrite(pin, HIGH);
    delay(delayMs);
    digitalWrite(pin, LOW);
    delay(delayMs);
  }
}

void beep(int times, int durationMs) {
  for (int i = 0; i < times; i++) {
    digitalWrite(BUZZER, HIGH);
    delay(durationMs);
    digitalWrite(BUZZER, LOW);
    delay(100);
  }
}
