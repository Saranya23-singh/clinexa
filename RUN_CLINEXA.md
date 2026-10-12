# How to Run CLINEXA (Local & Wi-Fi LAN Access)

This guide provides simple, step-by-step instructions to run Clinexa on your Mac and allow your friends to connect to it from their own devices (phones, tablets, laptops) over the same Wi-Fi network.

---

## ⚡ Quick Access URLs

| Interface | Local URL (On your Mac) | Friends / LAN URL (On same Wi-Fi) |
| :--- | :--- | :--- |
| **Frontend Web App** | [http://localhost:3000](http://localhost:3000) | **`http://192.168.0.236:3000`** |
| **Backend API Health** | [http://localhost:8000/api/health](http://localhost:8000/api/health) | **`http://192.168.0.236:8000/api/health`** |
| **Interactive API Docs** | [http://localhost:8000/docs](http://localhost:8000/docs) | **`http://192.168.0.236:8000/docs`** |

> **Note**: If your Mac reconnects to a different Wi-Fi or router, check your new IP address anytime using:
> ```bash
> ipconfig getifaddr en0
> ```

---

## 🚀 Starting the Servers

### Step 1: Start the Backend (FastAPI)

Open a terminal window and run:

```bash
cd /Users/saranyasingh/Desktop/Clinexa
source .venv/bin/activate
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

*The backend is ready when you see:*
```
INFO: Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

---

### Step 2: Start the Frontend (Vite + React)

Open a **second** terminal window and run:

```bash
cd /Users/saranyasingh/Desktop/Clinexa/frontend
npm run dev -- --host 0.0.0.0 --port 3000
```

*The frontend is ready when you see:*
```
  ➜  Local:   http://localhost:3000/
  ➜  Network: http://192.168.0.236:3000/
```

---

## 👥 Sharing With Friends on the Same Wi-Fi

1. Ensure your friend's phone or laptop is connected to the **same Wi-Fi network** as your Mac.
2. Ask them to open any web browser (Safari, Chrome, etc.) and visit:
   ```
   http://192.168.0.236:3000
   ```
3. They can now enter clinical symptom narratives, review extracted HPO phenotypes, and view real-time rare-disease screening results directly from your Mac's engine!

---

## 🛑 Stopping the Servers

In each terminal window where a server is running, simply press:
```bash
Ctrl + C
```

If a background process is lingering on either port, release them with:
```bash
# Free port 8000 (Backend)
lsof -ti:8000 | xargs kill -9

# Free port 3000 (Frontend)
lsof -ti:3000 | xargs kill -9
```

---

## 🛡️ macOS Firewall Troubleshooting

If devices on your Wi-Fi cannot open the link:
1. Open **System Settings** > **Network** > **Firewall**.
2. If Firewall is ON, click **Options...**.
3. Verify that incoming connections for `Python` and `node` are set to **Allow incoming connections**.
4. Alternatively, temporarily toggle Firewall off for your private home Wi-Fi while demonstrating.

---

## 🧪 Testing the Screening Flow

You can test the backend screening API directly from terminal anytime:

```bash
curl -X POST http://192.168.0.236:8000/api/v1/screen \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Patient has episodic angioedema with recurrent abdominal pain attacks and laryngeal swelling without urticaria.",
    "demographics": {"age": 28, "sex": "female"}
  }'
```
