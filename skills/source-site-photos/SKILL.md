---
name: source-site-photos
description: Source and visually compare real photographs when building or redesigning websites, landing pages, product pages or photo-rich apps, even when the brief never mentions images. Use for photo selection and crop review. Skip code-only changes and explicit requests for generated artwork.
---

# Source site photos

Default to real photography. Keep the user’s preferred art direction. Never silently fill a gap with generated art, generative fill, an invented CDN address, a watermark or unrelated stock.

## Decide what the picture must do

Review the brief, the existing layout and approved assets first. For each important placement, define the subject and action, light, palette, focal point, approximate crop and space for text. Treat other websites as style references. Use their files only with permission.

Use actual authorized images for a specific product, venue, team, customer, result or testimonial. A stock photo can convey mood. It must never misrepresent who works there, the product for sale or evidence of a claim.

For example, a neighborhood bakery might need a wide oven shot with warm side light and a quiet left edge, a tight view of hands folding dough and a detail of the crust. Search for `baker flour hands` or `sourdough scoring`. Reject generic café photos if the page is about the baking process.

## Find options

- Use the project's approved library first. Then try [Pexels](https://www.pexels.com/) for lifestyle and people, [free Unsplash photography](https://unsplash.com/) for editorial scenes, or the [WordPress Photo Directory](https://wordpress.org/photos/) for CC0 subjects, food, environments and textures. WordPress submissions exclude visible faces. Pexels [prohibits generative uploads](https://help.pexels.com/hc/en-us/articles/27453505326873-Can-I-upload-generative-AI-photos-and-videos-to-Pexels), but a policy alone cannot verify a particular photo.
- Use available web or image search and open the individual source pages. Search different angles, then explore a strong photographer’s related work. Ignore ads, paid options without a license and images of uncertain origin. Verify reuse rights on the original page.
- Compare about 4–8 candidates for a hero when available. Inspect the actual photos together. Do not pick by filename, metadata or search order. Source supporting images in a consistent style, varying the distance and angle. For simple supporting slots use a lighter process.

## Optional comparison tool

Use the included [shortlist script](scripts/shortlist.mjs) when Node.js 22+ is available. Resolve the script relative to this file. Use a fresh scratch folder for each run. The examples assume the skill folder is your current directory. Point the output at your project’s scratch space. Never send confidential details as search terms.

```bash
node scripts/shortlist.mjs "latte" --out work/latte --headline "Sunday coffee" --wide 2:1 --phone 4:5
node scripts/shortlist.mjs "baker hands" --source pexels --out work/bakers
node scripts/shortlist.mjs --folder work/approved --out work/compare
```

The default WordPress search needs no key. The Pexels option reads `PEXELS_API_KEY` from the process environment. Keep it out of chat, client code, logs and commits. Local folder mode reads JPG, PNG, WebP or AVIF files directly inside the specified directory without networking. Use `--count` for 1–12 options. If the helper is unavailable, continue with browser search or available authorized assets.

Open the resulting `index.html` in a browser or inspect a screenshot of it. It contains private review copies. Change the headline, move it to the other side and click a focal point to compare approximate crops. Compare the uncropped photo too. `photos.json` includes the source details. **Save picks** exports only selected metadata and suggested CSS object positions. Do not publish the working files. The agent can select photos directly without waiting for a review unless the user requests one.

## Choose, integrate and verify

- Look for a clear subject, specificity to the brief, compatible light and color, enough resolution and room for copy at both sizes. Reject a beautiful image if it hides the product or the headline covers its main feature. If the set is weak, change the query, framing or source. A shorter concrete query often works better.
- Check the image page, license and applicable API rules for the intended use. Follow [Pexels licensing](https://www.pexels.com/license/) and [API credit guidance](https://www.pexels.com/api/documentation/). For API results link prominently to Pexels and credit each photographer where possible. Distinguish [Unsplash’s license](https://unsplash.com/license) from its [API guidelines](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines), including hotlinking, attribution and download tracking. Check the [WordPress license](https://wordpress.org/photos/license/). Never imply endorsement.
- Use authorized originals. Keep low-resolution thumbnails for review. Where permitted, host optimized responsive versions locally. Preserve important details and focal points. Use appropriate alt text, empty alt for decorative images, explicit dimensions and sensible loading for the first visible image. Record file or component, creator, source page, license, acquisition method, required credit and any crop in the project's asset register or `docs/image-credits.md`.
- Inspect the actual page at desktop and phone widths. Confirm image loading, text contrast, focal points and how the set works together. Swap weak choices. Report what was checked and any unverified use rights. If no suitable image is available, keep the layout intentional with typography or ask for the specific missing photo. Do not substitute AI.
