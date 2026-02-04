# EnergyGrid Data Aggregator

A robust Node.js client application designed to fetch real-time telemetry from 500 solar inverters via a legacy rate-limited API.

## 🚀 Project Overview

The objective is to aggregate data from 500 devices while adhering to strict API constraints:
*   **Rate Limit**: Strictly 1 request per second.
*   **Batching**: Maximum 10 devices per request.
*   **Security**: Custom MD5 signature authentication.

This solution implements a **queue-based Rate Limiter** and an **automatic batching mechanism** to maximize throughput without triggering `429 Too Many Requests` errors.

---

## 🛠️ Installation & Setup

### Prerequisites
*   Node.js (v14+ recommended)
*   npm

### 1. Install Dependencies
You need to install dependencies for both the main client and the mock server.

```bash
# Install Client Dependencies
npm install

# Install Mock Server Dependencies
cd mock-api
npm install
cd ..
```

---

## 🏃‍♂️ How to Run

### Step 1: Start the Mock Server
The mock server simulates the EnergyGrid API. Open a terminal:

```bash
cd mock-api
npm start
```
*   **Port**: `3000`
*   **Log**: You should see `⚡ EnergyGrid Mock API running on port 3000`.

### Step 2: Run the Client Aggregator
Open a **new** terminal window (keep the server running):

```bash
npm start
```
*   The client will generate 500 dummy Serial Numbers (`SN-000` to `SN-499`).
*   It will fetch them in batches of 10, spaced 1 second apart.
*   **Output**: A file named `telemetry_report.json` will be generated with the results.

---

## 📡 API Documentation

### Endpoint
`POST http://localhost:3000/device/real/query`

### Constraints
*   **Throughput**: 1 request / second (Strict).
*   **Batch Size**: Max 10 items per request.

### Request Headers
| Header | Description |
| :--- | :--- |
| `Content-Type` | `application/json` |
| `timestamp` | Current Unix timestamp (ms). |
| `signature` | MD5 Hash of `URL Path + Token + Timestamp`. |

**Signature Formula**:
```javascript
const signature = MD5( "/device/real/query" + "interview_token_123" + timestamp );
```

### Request Body
```json
{
  "sn_list": ["SN-000", "SN-001", "SN-002", ...]
}
```

---

## 📂 Project Structure

```text
├── src/
│   ├── client.js       # Core API logic (HTTP calls, error handling)
│   ├── config.js       # Constants (URL, Token, Limits)
│   ├── crypto.js       # MD5 Signature generation
│   ├── rateLimiter.js  # Token-bucket style queue for 1s throttling
│   └── index.js        # Main entry point (generates SNs, runs flow)
├── mock-api/
│   └── server.js       # Local server simulating the legacy API
├── telemetry_report.json # Final output (generated after run)
└── package.json        # Project dependencies
```

## 🧠 Key Logic Explanation

1.  **Rate Limiter**: A `RateLimiter` class uses an internal queue. When requests are scheduled, they are not sent immediately. A processor loop picks strictly one item every 1000ms to ensure compliance with the API limit.
2.  **Retry logic**: If a `429` is encountered (rare, given the limiter), the client waits and retries with exponential backoff.
3.  **Batching**: The 500 serial numbers are sliced into chunks of 10 compliant with the batch limit, resulting in exactly 50 API calls.
