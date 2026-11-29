# ConvertZippy — DESIGN.md (Design System)

Har page ek jaisa dikhe, iske liye saare design decisions ek jagah. Ye file hi final design reference hai — isse alag kuch nahi banega.
**Sabse bada design rule: FLAT design only.** Koi gradient, glass/blur, glossy 3D ya rainbow colors nahi — site ekdum human-made, saaf aur trustworthy lagegi. Site pe kahin bhi AI branding/tagline nahi hoga (RULE.md).

## 1. Colors (FINAL)
| Use | Color | Hex |
|---|---|---|
| Primary (buttons, links, logo, hover) | Flat Orange | `#E86A17` |
| Headings | Charcoal | `#22303C` |
| Background | White / Off-white | `#FFFFFF` / `#F7F7F5` |
| Body text | Grey | `#555555` |
| Light border | Light Grey | `#E3E3E0` |
| Footer background | Charcoal | `#22303C` (text white) |
| Success message | Flat Green | `#2E7D32` |
| Error message | Flat Red | `#C62828` |

Primary color ek hi rahega poori site pe. Dusre rang sirf category icons mein, woh bhi muted (halke, desaturated) single colors:
PDF `#B3402A` · Image `#2E7D6B` · Video `#3E5C8A` · Audio `#8A6D2F` · Document `#4A6FA5` · Archive `#6B5B4F` · Unit/Time `#3E7CB1` · Web Apps `#707070`

## 2. Logo & Favicon (FINAL)
- **Logo:** Round (gol) flat-orange badge — andar **white file ➔ arrow ➔ charcoal file** (file conversion khud dikhta hai, sirf letter wala logo nahi). Bagal mein wordmark: **Convert** charcoal mein + **Zippy** orange mein, bold sans-serif.
- Logo ke chaaron taraf kam se kam badge ki aadhi chaudi jagah khaali rahegi; minimum size 28px height.
- Logo ka koi gradient / shadow / 3D version nahi banega. Dark background pe wordmark white ho jayega, badge waisa hi rahega.
- **Favicon = wahi badge**, sizes: 16, 32, 180 (apple-touch) — isliye badge ki shapes moti aur simple hain, 16px pe bhi files + arrow saaf dikhne chahiye.

## 3. Typography
- Font: system sans-serif stack (sabse fast, koi web-font load nahi) — headings bold, body regular.
- H1: 32-36px bold charcoal · H2: 24px bold · H3: 19px bold · Body: 16px, line-height 1.6, grey.
- Buttons aur menu: 15-16px, medium/bold.

## 4. Layout
- Page max-width: **1200px**, side padding 16-20px.
- Header: sticky, white background, halki neeche border. Height ~64px.
- Spacing scale: 8 / 16 / 24 / 40 / 64px — isse bahar random spacing nahi.
- Cards: white background, 1px light border, radius 10px, hover pe border orange + bahut halki shadow.

## 5. Components
- **Primary button:** solid orange, white text, radius 8px — jaise "Choose Files", "Convert", "Download".
- **Secondary button:** white background, charcoal border + text.
- **Upload box:** badi dashed-border (grey) box; file drag karte hi border orange ho jayegi. Beech mein icon + "Drag & drop ya Choose Files" text.
- **Tool cards (homepage grid):** flat category icon (upar wale muted colors) + tool ka naam + ek line description.
- **Advanced Settings:** khulta-band hota (collapsible) panel; har setting ke neeche chhoti grey explanation.
- **FAQ:** simple accordion (+ / −), ek baar mein ek jawab khulta hai.
- **Breadcrumb:** Home > Tool Name, chhota grey text, hover pe orange.
- **Footer (ENLARGED — user 2026-11-29, uske bheje FreeConvert footer image jaisa full-detail wala):** charcoal background, upar logo + ek line ka short intro, phir saari categories ke alag columns, har column mein us category ke tools ke naam links ke roop mein (sirf headings nahi — pura detail):
  - **Video Converter:** MP4 Converter · Video to GIF · MOV to MP4 · Video Compressor · Video to Image · Image to Video
  - **Audio Converter:** MP3 Converter · MP4 to MP3 · Video to MP3
  - **Image Converter:** JPG to PDF · PDF to JPG · HEIC to JPG · Image to PDF · Image Compressor · Image to GIF · GIF to Image
  - **Document & Ebook:** PDF to Word · EPUB to PDF · EPUB to MOBI · Document Converter · PDF to Image · Image to PDF
  - **Archive & Time:** RAR to Zip · Archive Converter · PST to EST · CST to EST
  - **Unit Converter:** Lbs to Kg · Kg to Lbs · Feet to Meters · Currency Converter (live rates)
  - **Web Apps:** Collage Maker · Image Resizer · Crop Image · Color Picker · Passport Photo Maker
  - **Company:** About Us · Contact · Privacy Policy · Terms of Service
  - **Contact Info (alag bada block):** Email: support@convertzippy.com (domain email — banana/confirm karna baaki hai) · Contact page ka link · ek line: "Tool mein dikkat aaye to email karo, hum reply karenge." Koi phone number ya fake address nahi hoga.
  Neeche bottom bar: © convertzippy.com + "Files are processed in your browser — nothing is uploaded." + **"Made with ❤ in India"** (user 2026-11-29 — "love" ki jagah dil (heart) ka sign hoga: *Made with [chhota flat red heart icon] in India*, bottom bar ke right side; heart ek simple flat SVG icon hoga, site ke flat style mein). Mobile pe columns ek ke neeche ek stack honge. Footer har page pe same rahega.
- **Footer size (user 2026-11-29, homepage approve karte hue):** Footer bada/rahega — generous padding (upar-neeche ~40px), column headings 14px bold, links 13px, line-height zyada, taaki pura footer saaf aur bada dikhe, chhota compressed nahi. Homepage ka baaki design user ko perfect laga — footer ke alawa homepage mein koi change nahi.

## 6. Hover & Motion (simple, koi fancy effect nahi)
- **Nav hover:** menu text orange ho jata hai, neeche 2px solid orange line slide karke aati hai, aur mega-menu **simple slide-down** (~200ms) se khulta hai.
- **Nav dropdown / mega-menu (user 2026-11-29, FreeConvert jaisa behaviour — lekin apna design/content):** Header ke har item — **PDF Tools · Image Tools · Video Tools · More Tools** — pe mouse le jaate hi (desktop hover; mobile pe tap) neeche ek panel khulega jisme **usi category ke saare tools** list mein dikhenge:
  - PDF Tools → Image to PDF, PDF to Image, PDF to Word, Compress PDF, Merge PDF, Split PDF (jo tools live hain wahi dikhenge)
  - Image Tools → Image Compressor, Image Resizer, Image to PDF, PDF to Image, HEIC to JPG, Image to GIF, GIF to Image, Crop Image, Passport Photo Maker
  - Video Tools → Video Compressor, Video to GIF, Video to Image, Image to Video, MP4 Converter, MOV to MP4
  - More Tools → Audio Converter, MP3 Converter, EPUB to PDF, RAR to Zip, Unit Converter, Currency Converter, Collage Maker, Color Picker
  Panel white background, 1px light border, flat category icons ke saath; mouse item se hat te hi panel band. Panel mein koi ad nahi hoga (AdSense-safe §7).
- Button hover: orange ek shade gehra (`#D15E12`), koi bada animation nahi.
- Card hover: border orange (upar Section 4).
- Iske alawa koi animation, parallax ya floating effect nahi rakhenge — site tez aur seedhi lagegi.

## 7. Ad Spaces (design mein pehle se reserved — AdSense-safe rules, user 2026-11-29)
Fixed size ki jagah pehle se chhodi jayegi taaki baad mein ads lagne pe layout hile nahi:
- Header ke neeche: Leaderboard (desktop 728×90 / mobile 320×100)
- Guide content ke beech: In-content slot
- Desktop tool pages pe: Sidebar 300×250
**Ad units sirf AdSense approval ke baad lagenge.**

Future mein AdSense se koi issue na ho, iske liye ye rules har page pe compulsory hain:
- **Accidental-click safety:** Ad slot aur tool ke buttons (Choose Files / Convert / Download) ke beech kam se kam 24px ka clear gap hoga. Ad kabhi upload box ke andar, uske just upar, ya Download button ke paas nahi lagega.
- **No deception:** Ad slot ke upar chhota "Advertisement" label hoga. Koi bhi ad Download/Convert button jaisa dikhne wala nahi rakha jayega; site ke apne buttons sirf orange primary style mein honge, ads se alag saaf pehchan ke saath.
- **Content first:** Har page pe pehle asli content hoga — tool + guide + how-it-works + FAQ. Sirf tool grid wala khaali (thin) page nahi banega, taaki "low value content" rejection na aaye. Ek page pe homepage max 2-3 aur tool page max 3 ad slots; ads kabhi content se zyada nahi honge.
- **No intrusive formats:** Khud ke banaye popup/interstitial/full-screen ad overlay nahi honge. Sticky ad aisa nahi jo content ya buttons ko dhake.
- **Empty pages pe ads nahi:** 404, sirf-download, ya bina content wale pages pe koi ad slot nahi hoga.
- **Layout stable:** Har slot ka size pehle se fixed/reserved rahega, ad load hone pe page hilega (shift) nahi.

## 8. Responsive Rules
- **Mobile first:** pehle mobile design perfect, phir desktop.
- Breakpoints: mobile < 640px · tablet 640-1024px · desktop > 1024px.
- Mobile pe: mega-menu hamburger mein badlega, tool grid 2 column, footer columns ek ke neeche ek, upload box full-width.

## 9. Accessibility
- Orange button pe white text ka contrast check karke rakha gaya hai; body text hamesha dark grey on white.
- Har interactive cheez pe keyboard focus dikhega (orange outline).
- Saari images pe alt text; icon ke saath hamesha text label bhi hoga.

## 10. Design Don'ts
- Gradient (kisi bhi cheez pe — button, logo, background) ❌
- Glass / blur / frosted panels ❌ · Glossy ya 3D icons ❌ · Rainbow / bahut saare chamkeele rang ❌
- Dark / neon theme ❌ · Stock "AI robot" type ki imagery ❌
- Har page pe alag style ❌ — template ek hi rahega
