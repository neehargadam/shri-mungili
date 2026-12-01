# శ్రీ ముంగిలి (Shri Mungili): setup guide

Everything here is free. Nothing uses Claude, so it keeps working after your subscription ends.
Photos are never stored anywhere except on Instagram.

---

## 1. Put the app online (GitHub Pages, about 5 min)
1. Create a free account at github.com.
2. Click **New repository** → name it `muggulu` → **Public** → Create.
3. Click **uploading an existing file** → drag in every file from this folder → **Commit changes**.
4. Open **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save.
5. After a minute or two your app is at `https://<your-github-name>.github.io/muggulu/`.

The code is public, but it contains no passwords or data. Tokens and keys live only on each device.

## 2. Make the Instagram page a Creator account (2 min)
Stats only work for Professional accounts. Creator is free and needs no Facebook Page.
In Instagram, switch to the Muggulu account → **Profile → ☰ → Account type and tools → Switch to professional account → Creator**.
Pick the category "Artist".

## 3. Get the Instagram token for Stats (about 10 min, once)
Meta moves these menus around now and then, so the names may differ slightly.
1. Go to **developers.facebook.com** and log in with your own Facebook account. Register as a developer (free).
2. **My Apps → Create app**. Choose the use case **"Manage messaging & content on Instagram"**, and choose type **Business** if it asks.
3. In the app's dashboard, open **Instagram → API setup with Instagram login**.
4. Under **Generate access tokens**, click **Add account** and log in as the **Muggulu** Instagram account. Allow the permissions, including *insights*.
   - If it asks you to accept a tester invite, open instagram.com as the Muggulu account → **Settings → Apps and websites → Tester invites → Accept**, then try again.
5. Click **Generate token** next to the account and copy it. It starts with `IGAA…`.
6. Open the app → ⚙️ Settings → paste it into **Instagram access token** → Save → open the **📊 Stats** tab.

The app can stay in "Development" mode, since only your own account uses it. No Meta review is needed.
The token lasts 60 days. The app renews it automatically about once a week whenever Stats is opened.
If nobody opens Stats for two months, generate a new token in step 5.

## 4. Free Gemini key for AI captions, ideas and growth tips (2 min, optional)
1. Go to **aistudio.google.com** and log in with a Google account → **Get API key → Create API key**.
2. Paste it into ⚙️ Settings → **Gemini API key**.

Without a key the app still works, using its built-in Telugu captions and ideas.
Google's free tier may use the prompts and photos to improve its products. These muggu photos are public on Instagram anyway.
If Google retires the model name (`gemini-2.5-flash`), copy the current "flash" model name from AI Studio into Settings.

## 5. Set up the other devices with one link
On the device you just set up: ⚙️ Settings → **🔗 Copy setup link**.
Send it to yourself (for example in your own WhatsApp chat) and open it on:
- **Amma's Android:** open the link in **Chrome** → ⋮ → **Add to Home screen**.
- **Your iPhone:** open the link in **Safari** → Share → **Add to Home Screen**.
- **Laptop:** open it in any browser and bookmark it.

The link contains the token and key, so delete the message after use.

## 6. Instagram account switch (important)
Amma's Instagram app has two accounts. When she shares a photo, Instagram posts to the account that is **currently active**.
After she uses her personal account, switch back to Muggulu (tap the profile picture at the bottom right and hold it, then pick the account).
The app's step 2 on screen reminds her to check the name at the top before tapping Share.

## Every year (at Ugadi)
⚙️ Settings → **Festival calendar**: add next year's dates from a Telugu panchangam (for example drikpanchang.com).
Format: `2028-01-14 | మకర సంక్రాంతి | Makara Sankranti | #sankranti`
