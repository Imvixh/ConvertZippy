# ConvertZippy — convertzippy.com

**Live site: [https://convertzippy.com](https://convertzippy.com)**

Free online multi-tool converter website — PDF, image, video, audio, unit and calculator tools. Every tool runs **entirely in the visitor's browser**: files are never uploaded to or stored on a server, so conversions are private and there are no server costs.

## What's live
- **67 tool pages** — PDF tools (merge, split, compress, convert), image tools (compress, resize, convert, passport photo maker), video & audio tools (compress, convert, trim — powered by ffmpeg.wasm), unit converters, a live currency converter, and finance/health calculators (GST, loan EMI, investment, BMI, age and more)
- Homepage + a separate page for every tool, plus About, Contact, Privacy Policy, Terms and Disclaimer pages — **75 pages** in total, all listed in `sitemap.xml`
- Google Analytics 4 installed; monetisation via Google AdSense (Auto Ads) in progress

## Key decisions
- Domain: **convertzippy.com** (purchased on Hostinger, DNS on Cloudflare)
- Hosting: **Cloudflare Pages** (free) with GitHub auto-deploy — every push to `main` goes live automatically
- Structure: Homepage first showing all tools, then one page per tool under `tools/`
- Colors: Flat orange `#E86A17` primary, charcoal `#22303C` headings, white / `#F7F7F5` background, grey body text — flat colours only, no gradients
- Logo: Round flat-orange badge — white file, arrow, charcoal file (a file converting into another file); the same badge is used as the favicon
- Navigation: 6 mega-menus (PDF, Image, Video, Audio, Unit, More Tools) with hover dropdowns
- Ads: No manual ad slots anywhere — ads are served only through Google Auto Ads after AdSense approval

## Tech
Plain HTML, CSS and JavaScript — no framework, no build step, no backend. Heavy lifting is done client-side with libraries such as pdf-lib, PDF.js, ffmpeg.wasm and JSZip, loaded from CDN or bundled locally.

## Status
**Live and launched on 2026-11-30.** All 67 tools tested on the live site. Next step: AdSense approval and Search Console indexing.

Built and maintained by Vishal Kumar.
