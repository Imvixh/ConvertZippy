# ConvertZippy — ARCHITECTURE.md (Technical Blueprint)

Site technically kaise bani hogi, iska poora naksha. Decisions PRD.md ke hisaab se hain; koi change ho to pehle owner se discuss hoga.

## 1. System Overview
ConvertZippy ek **fully static website** hai — **koi backend, koi database, koi server-side processing nahi.**

```
User ka Browser
   │  (sirf static HTML/CSS/JS download hota hai)
   ▼
Cloudflare Pages  ── auto-deploy ──  GitHub Repo (Imvixh/ConvertZippy)
   ▲                                        ▲
   └── convertzippy.com (custom domain)     └── har push owner ke approval ke baad

User ki FILE kahin nahi jaati — processing 100% user ke browser mein hoti hai.
```

**External services (sirf ye, aur koi nahi):**
- Google Search Console — sitemap submit + indexing check
- Google AdSense — approval ke baad ad units (files/data se iska koi lena-dena nahi)
- Google Analytics (optional, Phase 10) — sirf page views, tool ke andar ki files kabhi track nahi hongi

## 2. Folder Structure
```
convertzippy/
├── index.html                  Homepage
├── image-to-pdf/index.html     Har tool = apna folder + apna page (flat URL: convertzippy.com/image-to-pdf)
├── pdf-to-image/index.html
├── ... (saare 49 tools, isi pattern pe)
├── about/  contact/  privacy-policy/  terms/  disclaimer/   (AdSense compulsory pages)
├── 404.html
├── assets/
│   ├── css/style.css           Ek common stylesheet (flat orange theme, DESIGN.md ke hisaab se)
│   ├── js/common.js            Header, mega-menu, footer jaise shared hisse
│   ├── js/tools/               Har tool ka apna JS file (jaise image-to-pdf.js)
│   ├── lib/                    Browser-side libraries (sirf zaroorat pe load)
│   └── img/                    Logo (SVG/PNG), favicon, category icons
├── sitemap.xml   robots.txt    (Phase 7 mein banenge; ads.txt AdSense ke time pe)
└── README.md  PRD.md  TASKS.md  PROGRESS.md  RULE.md  ARCHITECTURE.md  DESIGN.md   (sirf GitHub documentation — website ke pages nahi)
```

## 3. Tool Kaam Kaise Karega (Data Flow)
Har tool ke liye ek hi flow:
1. User file choose / drag-drop karta hai (browser ke File API se)
2. File sirf browser ki **memory** mein rehti hai — network pe ek byte bhi nahi jata
3. Tool ki library usi page pe process karti hai (neeche table dekho)
4. Preview dikhta hai → user **Download** dabata hai (Blob URL se file save hoti hai)
5. Page band / refresh hote hi memory saaf — kuch bacha hi nahi rehta store hone ko

## 4. Browser-Side Libraries (plan)
| Kaam | Library / Tech | Note |
|---|---|---|
| PDF banana / edit | pdf-lib | Halki hai, mobile pe chalegi |
| PDF padhna / image banana | PDF.js | Sirf PDF wale pages pe load hogi |
| Image resize / compress / crop | Canvas API (built-in) | Koi library nahi chahiye |
| Video compress / convert | ffmpeg.wasm | **Heavy hai** — sirf video pages pe lazy-load, badi file pe size warning |
| HEIC to JPG | heic2any | Sirf HEIC page pe |
| ZIP / archive | JSZip | RAR browser mein limited hai — jo possible nahi, wo tool nahi banega (RULE.md) |
| Unit / time converters | Plain JavaScript | Koi library nahi |

**Performance rule:** Koi library poori site pe load nahi hogi — sirf usi tool page pe jahan uski zaroorat hai. Isse homepage aur baaki pages fast rahenge.

## 5. Page Architecture
- Saare pages ek hi **template** se banege (PRD Section 6): breadcrumb → title → upload box → advanced settings → how it works → guide → FAQ → related tools → security block → footer.
- Header, mega-menu aur footer **common components** hain — ek jagah badlo, design har jagah ek jaisa rahega.
- Har page ke apne **title, meta description aur canonical URL** honge.

## 6. SEO Architecture
- **Flat URLs:** `convertzippy.com/image-to-pdf` (folder pattern, upar Section 2)
- **sitemap.xml:** Site banne ke phase (Phase 7) mein banega — usme saare live URLs honge; naya tool add hote hi update hoga, phir Search Console mein submit hoga.
- **robots.txt:** Saare pages allow; sitemap ka path usme likha hoga.
- **Internal linking:** Related tools + footer categories + breadcrumb — har page kam se kam 3-4 jagah se link hoga.
- **Content rule:** Har page pe original guide + FAQ (thin/khaali page kabhi live nahi hoga).

## 7. Ad Slot Architecture
- Layout mein pehle se **fixed-size khaali jagah** rakhi jayegi (header ke neeche leaderboard, guide ke beech in-content, desktop pe sidebar) — taaki ads lagne ke baad page hilay (layout shift) nahi.
- Ad units **sirf AdSense approval ke baad** lagenge; usse pehle jagah khaali rahegi.

## 8. Privacy & Security Architecture
- User files ke liye **koi network call nahi** — ye design se hi impossible rakha gaya hai, sirf policy se nahi.
- Repo public hai, isliye **koi secret/API key code mein kabhi nahi** hogi.
- Contact form (jab banega) files collect nahi karega.

## 9. Deployment Flow
1. Local folder mein kaam → 2. Owner ko dikhana → 3. **Approval mile to GitHub push** → 4. Cloudflare Pages auto-deploy → 5. Live site pe check → 6. PROGRESS.md update.
Domain connect aur pehla setup Phase 1 mein hoga (TASKS.md dekho).

## 10. Naya Tool Add Karne Ka Tareeka (future ke liye)
1. TASKS.md / tools list mein entry → 2. `<tool-slug>/` folder + template se page → 3. `assets/js/tools/` mein uska JS → 4. Homepage grid + related tools mein link → 5. sitemap.xml update → 6. Test → 7. Approval → push → deploy.
