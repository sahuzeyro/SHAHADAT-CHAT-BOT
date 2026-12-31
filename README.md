<div align="center">

# SHAHADAT CHAT BOT

<img src="./assets/logo.svg" width="100%" alt="SHAHADAT CHAT BOT">

**Developed by SHAHADAT SAHU**

<img src="https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
<img src="https://img.shields.io/badge/Version-4.0.0-blue?style=flat-square" alt="Version 4.0.0">
<img src="https://img.shields.io/badge/Messenger-Bot-0084FF?style=flat-square&logo=messenger&logoColor=white" alt="Messenger Bot">
<img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="License">

</div>

> আপনার মেসেঞ্জারকে নিয়ে যান আরও এক ধাপ উপরে! SHAHADAT CHAT BOT — একটি শক্তিশালী
> Messenger bot, এখন **v4**-এ: pinned dependencies, health check, modern CI,
> আর config-driven owner info সহ।

---

## ❖ Features ❖

- **137 commands + 5 events** — fun, image, download, admin, economy (bank) ও আরও অনেক কিছু
- **Config-driven owner info** — `config.json`-এ `DEVELOPER`-এর ঠিক নিচে থাকা `Author*` key গুলো
  (`AuthorName`, `AuthorNickName`, `AuthorUid`, `AuthorPhotos` ইত্যাদি) থেকেই সব owner তথ্য আসে
  (`utils/author.js` এর `getAuthor()` দিয়ে)। মান যেমন লিখবেন, output ঠিক তেমনই হবে — কোনো font style বসানো হয় না
- **Bot name config থেকে হুবহু** — `BOTNAME` key-তে যেমন লিখবেন ঠিক তেমনটাই দেখাবে
- **Health check** — `npm run check` সব JS file-এর syntax, config sanity,
  duplicate command, আর missing dependency ধরে ফেলে
- **Modern CI** — GitHub Actions (Node 22) প্রতি push/PR-এ health check চালায়

## ❖ Requirements ❖

- **Node.js 22.x** (`.nvmrc` আছে — `nvm use` চালালেই হবে) ও **npm 10–12**
- একটি Facebook account-এর cookies (`appstate.json`)

## ❖ Installation ❖

```bash
git clone https://github.com/sahuzeyro/SHAHADAT-CHAT-BOT.git
cd SHAHADAT-CHAT-BOT
npm ci            # lockfile অনুযায়ী exact version install হবে (অথবা: npm install)
```

### 1) Appstate তৈরি করা

```bash
cp appstate.example.json appstate.json
```

এরপর `appstate.json`-এ আপনার Facebook cookies বসান (সাধারণত `c_user`, `xs`,
`sb`, `datr` ইত্যাদি — browser-এ facebook.com খুলে DevTools → Application →
Cookies থেকে নিন)।

> ⚠️ **সুরক্ষা:** `appstate.json` কখনো git-এ commit/push করবেন না — এটি
> `.gitignore`-এ আছে। আসল `EMAIL` / `PASSWORD` / 2FA secret-ও push করবেন না।

### 2) Config সেট করা (`config.json`)

- `BOTNAME` — bot-এর নাম, যেমন লিখবেন হুবহু তেমনই দেখাবে
- `PREFIX` — command prefix (যেমন `/`)
- `ADMINBOT` / `DEVELOPER` — আপনার UID (array)
- `Author*` key গুলো `DEVELOPER`-এর ঠিক নিচে আছে — owner-এর নাম, nickname,
  UID/TID, ছবি, social link সব এখান থেকে বদলানো যায়

### 3) চালানো

```bash
npm start
```

## ❖ Scripts ❖

| Script | কাজ |
| --- | --- |
| `npm start` | Bot চালু করা (`Sahu.js` → `Main.js`) |
| `npm run check` | Health check: syntax + config + duplicate command + dependency যাচাই |
| `npm test` | `npm run check`-এর alias |

> পুরনো `npm run login` script-টি v4-এ সরানো হয়েছে (এটি একটি অস্তিত্বহীন
> file-এর দিকে নির্দেশ করত)। এখন appstate সেটআপ করলেই সরাসরি `npm start`।

## ❖ Updating from v3 ❖

```bash
git pull
npm ci
npm run check
```

v4-এ যা বদলেছে (বিস্তারিত: [CHANGELOG.md](./CHANGELOG.md)):

- `package-lock.json` যোগ হয়েছে — সব dependency pinned (`sahu-fca` এখন `13.0.0`, আগে floating `"latest"` ছিল)
- অপ্রয়োজনীয় dependency বাদ: `yt-search`, `ytdl-core` (কোথাও ব্যবহৃত হত না)
- Runtime file (`appstate.json`, `includes/data.sqlite`, `Script/commands/cache/*`)
  আর git-এ track হয় না — auto তৈরি হয়
- GitHub Actions এখন bot চালায় না, শুধু health check করে (Node 22, actions v4)

## ❖ Deploy ❖

GitHub Actions-এ bot চালানো হয় না, কারণ bot-এর জন্য আসল cookies লাগে —
যা কখনো commit করা যাবে না। Bot-টি নিজের VPS / Pterodactyl panel / অন্য
কোনো 24/7 hosting-এ চালান, সেখানে `appstate.json` রেখে `npm start` দিন।

## ❖ Project structure ❖

```
Sahu.js              Launcher (Main.js spawn করে, version package.json থেকে পড়ে)
Main.js              মূল framework (obfuscated — পরিবর্তন করা হয়নি)
Script/commands/     137টি command
Script/events/       5টি event (join noti, godmode ইত্যাদি)
utils/author.js      getAuthor / getBotName / withoutScheme (config-driven owner info)
utils/index.js       shared helpers (youtube search, file download, assets)
includes/            handlers, controllers, listen
scripts/check.js     v4 health check (npm run check)
config.json          সব config (Author* keys DEVELOPER-এর নিচে)
appstate.example.json Appstate template — copy করে appstate.json বানান
```

## ❖ Known limitations ❖

- `Main.js` ও `Script/commands/cpt.js` obfuscated — v4-এও অপরিবর্তিত।
- Deprecated `request` package এখনো 10টি file-এ ব্যবহৃত হয়
  (Admin, Help, Helpall, Owner, boypp, emojimix, girlpp, noti, notice, profile) —
  `axios`/`fetch`-এ migration পরবর্তী release-এর জন্য পরিকল্পিত, কারণ প্রতিটি
  command Facebook-এর বিপরীতে runtime test করা দরকার।
- কিছু command তৃতীয় পক্ষের API-র ওপর নির্ভরশীল; সেগুলোর downtime bot-এর নিয়ন্ত্রণের বাইরে।

## ❖ Credits ❖

Developed by **SHAHADAT SAHU** — License: [MIT](./LICENSE)
