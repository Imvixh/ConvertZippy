# ConvertZippy — Product Requirements Document (PRD)

**Product:** ConvertZippy — free online multi-tool converter website
**Domain:** convertzippy.com (decided 2026-11-29, purchase pending)
**Owner:** Vishal Kumar (GitHub: Imvixh / repo: Imvixh/ConvertZippy)
**Status:** Planning complete, building not started yet
**Last updated:** 2026-11-29

---

## 1. Product Overview
ConvertZippy ek free online tools website hai jahan user apni files ko browser mein hi convert / compress / edit kar sakta hai — jaise Image to PDF, PDF to Image, Video Compressor, Image Resizer, Passport Photo Maker, wagera. Kul plan: **Homepage + 49 tool pages + 6 AdSense compulsory pages + sitemap.xml = 56 pages**.

**Sabse important principle:** Saari processing **user ke browser (device) mein** hoti hai. User ki file kabhi server pe upload nahi hoti, database mein store nahi hoti. Isse:
- Privacy 100% — "Your files never leave your device"
- Server cost = zero (sirf static hosting)
- Speed fast, koi upload wait nahi

## 2. Business Goal
- Website ko **Google AdSense** se monetize karke passive income generate karna.
- Target traffic: **India + Tier 1 / Tier 2 countries (US, UK, Canada, Australia)** — wahan AdSense earning zyada hoti hai, isliye saara content English mein hoga aur tools mein international presets honge (jaise Passport Photo mein US 2x2 inch aur UK size).

## 3. Target Users
- Students: PDF compress karke assignment upload karne wale, passport photo banane wale
- Office / job users: file format convert, image resize, PDF tools
- Creators: video compress, video to GIF, image tools
- Aam users: unit converter, time converter jaise chhote kaam

## 4. Scope
### In scope (v1)
- Homepage with full tool grid (categories ke hisaab se)
- 49 tool pages (list neeche Section 7 mein), har tool ka apna alag page
- Har tool page pe: tool + original guide + FAQ + related tools
- AdSense compulsory pages: About, Contact, Privacy Policy, Terms, Disclaimer
- sitemap.xml, robots.txt, Google Search Console setup
- Mobile-first responsive design

### Out of scope (v1)
- User account / login system (nahi hoga)
- Server-side processing ya file storage (kabhi nahi — ye product ka core rule hai)
- Payment / premium plan
- Mobile app

## 5. Branding & Design Requirements
- **Site kahin se bhi AI-generated nahi lagni chahiye.** Site pe koi AI tagline, AI branding ya "powered by AI" type ka kuch nahi hoga. Content aise likha jayega jaise ek asli team apne users ke liye likhti hai — original guides, real examples.
- **Colors (FINAL):**
  - Primary: Flat Orange `#E86A17` (solid, koi gradient nahi)
  - Headings: Charcoal `#22303C`
  - Background: White / `#F7F7F5`
  - Body text: Grey
  - Category icons: flat, ek muted single color per category
- **Logo (FINAL):** Round (gol) flat-orange badge — andar **white file ➔ arrow ➔ charcoal file**, jo khud "file conversion" darshata hai (sirf letter Z/C wala logo nahi chalega). Bagal mein wordmark: "Convert" charcoal mein, "Zippy" orange mein. **Yehi badge favicon bhi hoga**, isliye shapes moti aur simple — 16px pe bhi saaf dikhna chahiye.
- **Navigation:** Sticky header, mega-menu (Convert / Compress / Tools). Hover pe: text orange, neeche solid underline, menu simple slide-down. Koi fancy glass/blur/3D effect nahi.
- **AdSense-friendly layout:** Tool pages pe content ke liye accha space, aur ads ke liye natural jagah pehle se plan ki jayegi (hero ke aas-paas, guide ke beech, sidebar) — lekin ad units approval ke baad hi lagenge.

## 6. Page Template (har tool page ke liye ek hi template)
1. Breadcrumb: Home > Tool Name
2. H1 title + ek line ki tagline
3. Upload box (drag & drop + Choose Files button)
4. Advanced Settings — collapsible panel, har setting ke neeche chhoti si explanation
5. Result / Download area
6. How It Works — 3-4 steps
7. Guide sections — original explanatory content (tool kya hai, kab use hota hai, tips)
8. FAQ — 4-6 sawaal-jawaab (FreeConvert pe FAQ nahi hota — ye hamara plus point hai)
9. Related Tools — usi category ke 4-5 tools
10. Security/Privacy block — "Files are processed in your browser and never uploaded"
11. Shared footer

**Homepage sections:** Header/mega-menu → Hero (tagline + tool search/finder) → Tool grid (saari categories) → 3 feature blocks → Security/privacy section → FAQ → Footer (8 category columns + bottom bar).
Note: FreeConvert ki homepage pe tool grid nahi hai — hum grid rakhenge, ye dusra plus point hai.

## 7. Sitemap (planned structure)
URL pattern flat rakha jayega, jaise `convertzippy.com/image-to-pdf` — SEO ke liye best hai.

**Homepage:** `/`

**PDF Tools:** `/image-to-pdf` `/pdf-to-image` `/jpg-to-pdf` `/pdf-to-jpg` `/pdf-compressor` `/pdf-to-word`
**Image Tools:** `/image-compressor` `/image-resizer` `/crop-image` `/image-to-gif` `/gif-to-image` `/heic-to-jpg` `/passport-photo-maker` `/collage-maker` `/color-picker`
**Video Tools:** `/video-compressor` `/video-to-gif` `/video-to-image` `/image-to-video` `/mp4-converter` `/mov-to-mp4`
**Audio Tools:** `/mp3-converter` `/mp4-to-mp3` `/video-to-mp3`
**Document & Ebook:** `/epub-to-pdf` `/epub-to-mobi` `/document-converter`
**Archive & Time:** `/rar-to-zip` `/archive-converter` `/pst-to-est` `/cst-to-est`
**Unit Converters:** `/lbs-to-kg` `/kg-to-lbs` `/feet-to-meters`
**Currency Converter:** `/currency-converter` — LIVE exchange rates (user ne 2026-11-29 add kiya). Rates free public API se browser mein hi fetch honge (open.er-api.com — koi API key nahi, koi server nahi, ConvertZippy ke browser-side rule ke hisaab se). Page pe rate ka source + "rates roz update hote hain, bank/market rate se thoda alag ho sakta hai" wali ek line disclaimer zaroor rahegi.

**Compulsory pages:** `/about` `/contact` `/privacy-policy` `/terms` `/disclaimer` (+ 404 page)

**Files:** `/sitemap.xml` `/robots.txt` `/ads.txt` (AdSense ke time pe) `/favicon.ico`

> **Sitemap kab banega?** sitemap.xml ki file **site banne ke phase mein (Phase 7 — SEO)** mein banegi, kyunki usme real live URLs hote hain jo pages ke saath hi bante hain. Abhi PRD mein uska poora structure (upar wali list) fix kar diya gaya hai, taaki pages bante hi sitemap ready ho jaye aur Search Console mein submit ho sake. Har naya tool page add hote hi sitemap update hoga.

## 8. Folder / Repository Structure (planned)
```
convertzippy/
├── index.html              (homepage)
├── <tool-slug>/index.html  (har tool ka apna folder + page, jaise image-to-pdf/)
├── about/  contact/  privacy-policy/  terms/  disclaimer/
├── assets/
│   ├── css/  (common style, flat orange theme)
│   ├── js/   (har tool ka apna JS, browser-side libraries)
│   └── img/  (logo, favicon, category icons)
├── sitemap.xml
├── robots.txt
├── README.md  TASKS.md  PROGRESS.md  PRD.md
```

## 9. Tech Requirements
- **Type:** Static website — HTML, CSS, JavaScript (koi backend nahi)
- **Hosting:** Cloudflare Pages (free) — GitHub repo se auto-deploy (har approved push pe site update)
- **Repository:** GitHub — Imvixh/ConvertZippy (public). **Har push owner ke approval ke baad hi hoga.**
- **Browser-side libraries (plan):** PDF kaam ke liye pdf-lib / PDF.js, image ke liye Canvas API, video ke liye ffmpeg.wasm (heavy hai — performance test zaroori), archive ke liye JSZip, HEIC ke liye heic2any.
- **Performance:** Mobile pe fast load; heavy libraries sirf usi tool page pe load hongi jahan zaroorat hai.

## 10. AdSense Plan
1. Site complete + saare compulsory pages live
2. Search Console mein sitemap submit, pages index check
3. AdSense account bana ke site review ke liye submit + ads.txt
4. Google review: kuch din se 1-2 hafte lag sakte hain (guarantee nahi hoti) — approval ke liye har page pe original, useful content hona sabse important hai, isliye guide + FAQ har page pe compulsory rakha gaya hai
5. Approval ke baad planned jagahon pe ad units

## 11. Success Metrics
- AdSense approval milna (pehla milestone)
- Search Console mein saare 56 pages index hona
- Tier 1 countries se organic traffic aana
- Mahine ki AdSense earning — pehle chhoti, traffic ke saath growth

## 12. Risks & Notes
- Video tools (ffmpeg.wasm) mobile pe slow ho sakte hain — file size limit aur clear message rakhenge.
- Kuch conversions browser mein mushkil hain (jaise RAR, EPUB to MOBI) — agar koi tool browser mein possible na ho to use list se hata ke koi dusra tool rakhenge, jhootha tool page nahi banayenge.
- AdSense approval ka time fix nahi hota — content quality hi sabse bada factor hai.
- Domain kharidne se pehle availability dobara check hogi (availability badal sakti hai).

## 13. Phases
Poora phase-wise kaam **TASKS.md** mein hai (Phase 0 Planning → Phase 10 Post-launch) aur roz ka record **PROGRESS.md** mein rahega.
