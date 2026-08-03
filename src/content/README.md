# Product Content Editing

Edit product information in `products.json`.

Keep these rules:

- Keep `id` stable, for example `cnp-001`. Product links depend on it.
- Use image and video file names only, not full paths.
- Put product images in `public/assets/product-gallery/images/cnp-products/`.
- Put product videos in `public/assets/product-gallery/videos/cnp-products/`.
- `galleryImages` controls product photos.
- `videos` controls product videos.
- `relatedIds` controls manual matching suggestions.
- `profile` controls filters and automatic matching:
  - `color`
  - `metal`
  - `mood`
  - `occasion`
  - `placement`: `face`, `hand`, `neck`, `wrist`, or `other`
  - `weight`

After editing, run:

```bash
npm run validate:content
npm run build
```
