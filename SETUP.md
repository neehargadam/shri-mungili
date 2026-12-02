# శ్రీ ముంగిలి (Shri Mungili): setup guide

App link: **https://neehargadam.github.io/shri-mungili/**

Everything here is free. Nothing uses Claude, so it keeps working after your Claude subscription ends.

## What Amma does every day
Open the app → 📷 take or 🖼️ pick a photo → tap **"@shri.mungili లో పోస్ట్ చేయండి"** → ✅ done.
The app improves the light and colour (the whole photo is kept, nothing is cropped), writes the Telugu caption and hashtags,
and posts directly to @shri.mungili. She never needs to open Instagram, switch accounts or copy and paste anything.

One-tap posting needs two free keys, set up once (steps 2 and 3). Until they are added, the button falls back to the phone's Share menu.

---

## 1. Install the app on the phones
- **Amma's Android:** open the app link in **Chrome** → ⋮ → **Add to Home screen** (or **Install app**).
- **iPhone:** open the link in **Safari** → Share ⬆️ → **Add to Home Screen**.
- **Laptop:** open the link in any browser and bookmark it.

## 2. Instagram access token (posting + stats)
shri.mungili must be a **Creator** (professional) account, which is already done.
Meta moves these menus around now and then, so the names may differ slightly.

1. Go to **developers.facebook.com** and log in with your own Facebook account. Register as a developer (free).
2. **My Apps → Create app**. Choose the use case **"Manage messaging & content on Instagram"**, and choose type **Business** if it asks.
3. In the app's dashboard, open **Instagram → API setup with Instagram login**.
4. Make sure these permissions are included:
   - `instagram_business_basic`
   - `instagram_business_content_publish` ← needed for one-tap posting
   - `instagram_business_manage_insights` ← needed for Stats
5. Under **Generate access tokens**, click **Add account** and log in as **shri.mungili**, then allow everything it asks for.
   - If it asks you to accept a tester invite: on instagram.com as shri.mungili → **Settings → Apps and websites → Tester invites → Accept**, then try again.
6. Click **Generate token** next to shri.mungili and copy it. It starts with `IGAA…`.
7. In the app: ⚙️ Settings → paste it into **Instagram access token** → Save.

The app can stay in "Development" mode, since only your own account uses it. No Meta review is needed.
The token lasts 60 days. The app renews it automatically whenever Amma posts or anyone opens Stats.

## 3. ImgBB key (for one-tap posting)
Instagram only accepts photos from a web link. The app puts each photo on ImgBB for **10 minutes**, Instagram picks it up,
and ImgBB deletes it automatically. Nothing stays stored outside Instagram.

1. Go to **imgbb.com** → **Sign up** (free, with email or Google).
2. Open **api.imgbb.com** → **Get API key** → copy the key.
3. In the app: ⚙️ Settings → paste it into **ImgBB API key** → Save.

## 4. Free Gemini key for AI captions, ideas and growth tips (optional)
1. Go to **aistudio.google.com** → **Get API key → Create API key**.
2. Paste it into ⚙️ Settings → **Gemini API key**.

Without it, the app uses its built-in Telugu captions and ideas.

## 5. Copy the settings to Amma's phone with one link
Set everything up on your phone or laptop first, then go to ⚙️ Settings → **🔗 Copy setup link**.
Send it to yourself (for example in your own WhatsApp chat) and open it on Amma's phone in Chrome.
Her app is then fully set up. The link contains the keys, so delete the message after use.

## Every year (at Ugadi)
⚙️ Settings → **Festival calendar**: add next year's dates from a Telugu panchangam (for example drikpanchang.com).
Format: `2028-01-14 | మకర సంక్రాంతి | Makara Sankranti | #sankranti`
