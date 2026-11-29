# ConvertZippy — Tasks (Phase by Phase)

Har phase ke tasks ek-ek karke complete honge. Jo ho gaya uspe [x], jo baaki hai uspe [ ].

## Phase 0 — Planning & Decisions ✅ (almost done)
- [x] Website idea final: multi-tool converter site (browser-side, files server pe store nahi hongi)
- [x] Tools list ready (PDF format, 56 pages: homepage + har tool ka alag page + AdSense pages)
- [x] FreeConvert + iLovePDF / Smallpdf / TinyPNG structure & color research (idea only, copy nahi)
- [x] Domain decide: convertzippy.com (.com)
- [x] Hosting decide: Cloudflare Pages (free) + GitHub auto-deploy
- [x] Colors final: Flat orange #E86A17, charcoal #22303C, white/#F7F7F5 background, grey body text — koi gradient nahi, koi AI branding nahi
- [x] Logo final: Round flat-orange badge — white file ➔ charcoal file; yehi favicon bhi hoga
- [x] GitHub connect + repository ready: Imvixh/ConvertZippy (public), README push ho gaya
- [ ] Domain purchase (availability dobara check karke)

## Phase 1 — Domain & Setup
- [ ] convertzippy.com kharidna (Porkbun, ~$11.81/year expected)
- [ ] Domain ko Cloudflare pe add karna (DNS + nameserver)
- [ ] GitHub repo ko Cloudflare Pages se connect karna (har push pe auto-deploy)
- [ ] Live test: site default Cloudflare URL pe khulti hai ya nahi

## Phase 2 — Design System & Homepage
- [ ] Logo ki final files banana (SVG + PNG) aur favicon (16/32/180 px)
- [ ] Header: logo + mega-menu (Convert / Compress / Tools), hover pe orange text + solid underline + slide-down menu
- [ ] Homepage: hero section + bada upload-style search/tool finder
- [ ] Homepage body mein tools ka poora grid (categories ke hisaab se) — ye FreeConvert se hamara plus point hai
- [ ] 3 feature blocks + security/privacy section ("files aapke device se bahar nahi jaati")
- [ ] Footer: 8 category columns + bottom bar (About, Privacy, Terms, Contact)
- [ ] AdSense ke liye natural khaali jagah (hero ke aas-paas, content ke beech, sidebar) — abhi khaali rakhenge, ads approval ke baad lagenge

## Phase 3 — Tool Page Template (ek baar banega, saare tools pe reuse)
- [ ] Breadcrumb: Home > Tool Name
- [ ] Title + ek line ki tagline
- [ ] Upload box (drag & drop + file choose button)
- [ ] Advanced Settings (khulta-band hota panel, har setting ke neeche chhoti explanation)
- [ ] How it works: 3-4 steps
- [ ] Guide / explanatory sections (original content, real examples)
- [ ] FAQ section (har page pe — ye bhi hamara plus point hai)
- [ ] Related tools section
- [ ] Security block + shared footer

## Phase 4 — Tools Batch 1: PDF & Image (core tools, sab browser-side)
- [ ] Image to PDF, PDF to Image
- [ ] Image Compressor, PDF Compressor
- [ ] JPG to PDF, PDF to JPG, HEIC to JPG
- [ ] Image Resizer, Crop Image, Image to GIF, GIF to Image
- [ ] Passport Photo Maker (India + US 2x2 inch + UK size presets)

## Phase 5 — Tools Batch 2: Video & Audio
- [ ] Video Compressor
- [ ] Video to GIF, Video to Image (frame extract), Image to Video
- [ ] MP4 Converter, MOV to MP4
- [ ] MP4 to MP3, Video to MP3, MP3 Converter
- [ ] Note: video tools heavy hote hain — speed aur mobile performance test zaroor hoga

## Phase 6 — Tools Batch 3: Documents, Archive, Units & Web Apps
- [ ] PDF to Word, EPUB to PDF, EPUB to MOBI, Document Converter
- [ ] RAR to Zip, Archive Converter
- [ ] Time converters: PST to EST, CST to EST
- [ ] Unit converters: Lbs to Kg, Kg to Lbs, Feet to Meters
- [ ] Web Apps: Collage Maker, Color Picker

## Phase 6B — Tools Batch 5: Calculators & Unit Converters ✅ PUSHED (commit `38dd2bd8`)
- [x] Unit Converter hub (Length, Mass, Area, Volume, Temperature, Speed, Time, Data, Number System — dropdown From/To only)
- [x] Length, Weight, Area, Volume, Temperature, Speed, Time, Data, Number System converters
- [x] BMI Calculator, Age Calculator, Date Calculator, Discount Calculator
- [x] GST Calculator, Investment Calculator, Loan Calculator (EMI)
- [x] Shared js/calc-tools.js + css/batch5.css (bade controls, bada result/breakdown area)
- [x] Push (user approval ke baad, commit `38dd2bd8`)

## Phase 6C — Final Audit ke Remaining Tools ✅ (2026-11-30, pushed — user combined approval)
- [x] Compress Image to 50KB, Image Converter, Image Enhancer, Signature Resizer
- [x] GIF to Video, GIF Compressor, Video Trimmer, Video Converter (MP4/WebM)
- [x] Compress PDF to 200KB, Word to PDF, Rotate PDF
- [x] Audio Cutter, Audio Compressor
- [x] Tools page (tools.html) — saare 67 tools ek jagah + 404.html
- [x] FAQ accordion saare tool pages pe (tap/click pe open, by-default closed)
- [ ] Background Remover (AI) — Phase 2 deferred (PRD v1 scope se bahar)

## Phase 7 — Content & SEO
- [ ] Har tool page pe original guide + FAQ likhna
- [ ] Har page ke alag Title + Meta Description
- [x] sitemap.xml + robots.txt (pushed; sitemap ab 75 URLs — 2026-11-30 final audit ke baad)
- [ ] Google Search Console mein site add karke sitemap submit karna
- [ ] Internal linking: related tools + footer categories

## Phase 8 — AdSense
- [x] Compulsory pages: About Us, Contact Us, Privacy Policy, Terms, Disclaimer (pushed, Batch 4 ke saath)
- [ ] Google AdSense account + site review ke liye submit
- [ ] ads.txt file lagana
- [ ] Approval ke baad Phase 2 mein chhodi gayi jagahon pe ad units lagana

## Phase 9 — Testing & Launch
- [ ] Mobile + desktop, Chrome + dusre browsers mein test
- [ ] Page speed test (mobile pe khaas dhyan)
- [ ] Saare tools ka end-to-end test (file convert karke download check)
- [ ] Favicon + logo har size mein check
- [ ] Final launch: convertzippy.com live

## Phase 10 — Launch ke baad
- [ ] Google Analytics + Search Console monitoring
- [ ] User ki extra tools list merge karke naye tools add karna
- [ ] Jo pages rank nahi kar rahe, unka content improve karna
- [ ] Naye tools/categories ka plan
