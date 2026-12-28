# Kiraa Real Estate website

Static site: Arabic (the default) at the root, English in `en/`. `ar/` only forwards old links. No build step is needed to host it; upload the folder as it is.

- `assets/css/site.css`: colours, type and layout
- `assets/js/site.js`: motion, menu, page transition, gallery
- `assets/js/property.js`: window facade, property filters and sorting, share button, branch filter, enquiry form
- Listings: 59 properties in `assets/img/units/` (photos) and one `property-<id>.html` page each, copied from kiraaa.net on 28 December 2026. To stay current they need a feed from Kiraa's own system.
- The enquiry form opens WhatsApp or email. It does not post to a server.
- Canonical links, hreflang and the sitemap use https://kiraaa.net/. Change them if the site goes live on another address.
- Font: Alexandria, SIL Open Font License (`assets/fonts/OFL-Alexandria.txt`). GSAP and Lenis load from jsDelivr.
- This is a preview: every page carries `<meta name="robots" content="noindex">`. Remove that line from all pages at launch.
