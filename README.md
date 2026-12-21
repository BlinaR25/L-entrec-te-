# L’Entrecôte

An independent English-language portfolio redesign for the Toulouse restaurant and its five other locations. The single page uses Vite, GSAP ScrollTrigger and Leaflet, with no runtime AI services.

## Run locally

```sh
npm ci
npm run dev
```

Run `npm run build` to write the production files to `dist/` and `npm run preview` to serve them locally.

## Explore

- Scroll through the archival timeline and the signature meal sequence. The timeline is static at short viewport heights and with a reduced-motion preference.
- Scroll to turn the dessert table, or use the controls, keyboard arrows, dragging, or swiping. Choosing the active plate opens its details in place. France and Barcelona have separate menus, and the static reduced-motion menu includes the same entries.
- Select a restaurant from the overview map or the city list. The map zooms to street level, and the card updates with its hours, contact information and directions. Street maps use OpenStreetMap’s public tiles. The nearest-restaurant CTA requests browser permission on click, compares all six restaurants by Haversine distance, and shows the approximate straight-line distance. Visitors can search by city if location access is unavailable. Visitor coordinates stay in the browser. Geolocation requires HTTPS on a deployed site.

[Verified sources and image credits](CONTENT-SOURCES.md) records restaurant claims, archive provenance, map data and verification dates.

## Original imagery

The built-in ImageGen tool created the labeled illustrations in `public/assets/journey/` and the transparent dessert and ingredient assets in `public/assets/desserts/` and `public/assets/ingredients/`. The new prompts set a warm French brasserie at evening service and specified close photographic views of a walnut salad, sliced sirloin, flowing sauce and fries being served. Others depicted a period kitchen and dining room, and illustrative city streetscapes. The dessert prompts used overhead framing, consistent ivory porcelain, soft directional light and true transparent surroundings. The two archival images and the Lyon restaurant photograph have documented Commons licenses.
