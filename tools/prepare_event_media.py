from pathlib import Path
import re

from PIL import Image, ImageOps


SOURCE_ROOT = Path(
    "/Users/alexzhou/Desktop/WS_NGOC_T1_2026_HA_NOI/WS NGỌC - T1.2026 - HÀ NỘI"
)
OUTPUT_ROOT = Path("public/assets/events/hanoi-jan-2026")
DATA_FILE = Path("src/data/eventPhotos.js")

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".heic"}

GROUPS = [
    {
        "id": "wide",
        "folder": "HÌNH NGANG",
        "label": "Ảnh ngang",
        "asset_prefix": "event-wide",
        "id_prefix": "hanoi-wide",
        "alt_label": "ảnh ngang",
    },
    {
        "id": "portrait",
        "folder": "HÌNH DỌC",
        "label": "Ảnh dọc",
        "asset_prefix": "event-portrait",
        "id_prefix": "hanoi-portrait",
        "alt_label": "ảnh dọc",
    },
    {
        "id": "moment",
        "folder": "HÌNH SOCIAL - VIDEO CAPTURE",
        "label": "Khoảnh khắc",
        "asset_prefix": "event-moment",
        "id_prefix": "hanoi-moment",
        "alt_label": "khoảnh khắc",
    },
]


def natural_key(path):
    parts = re.split(r"(\d+)", path.stem.casefold())
    return [int(part) if part.isdigit() else part for part in parts]


def image_files(folder):
    return sorted(
        [
            file
            for file in folder.iterdir()
            if file.is_file() and file.suffix.casefold() in IMAGE_EXTENSIONS
        ],
        key=natural_key,
    )


def prepare_image(source, target):
    with Image.open(source) as image:
        image = ImageOps.exif_transpose(image)
        if image.mode in ("RGBA", "LA"):
            background = Image.new("RGB", image.size, "#ffffff")
            background.paste(image, mask=image.getchannel("A"))
            image = background
        else:
            image = image.convert("RGB")

        target.parent.mkdir(parents=True, exist_ok=True)
        image.save(target, "WEBP", quality=78, method=6)
        return image.size


def js_string(value):
    return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'"


def write_data_file(photos, featured_ids):
    lines = [
        "export const eventInfo = {",
        "  title: 'Sự kiện Hà Nội, tháng 1/2026',",
        "  eyebrow: 'EVENT',",
        "  location: 'Hà Nội',",
        "  date: 'Tháng 1/2026',",
        f"  totalPhotos: {len(photos)},",
        "  description: 'Những khoảnh khắc khách chạm, thử và ngắm sắc ngọc trong buổi gặp riêng tại Hà Nội.',",
        "}",
        "",
        "export const eventGroups = [",
        "  { id: 'all', label: 'Tất cả' },",
        "  { id: 'wide', label: 'Ảnh ngang' },",
        "  { id: 'portrait', label: 'Ảnh dọc' },",
        "  { id: 'moment', label: 'Khoảnh khắc' },",
        "]",
        "",
        "export const eventHighlights = [",
        "  { title: 'Không gian riêng', text: 'Khách xem ngọc trực tiếp, so màu dưới ánh sáng thật và thử dáng đeo ngay tại sự kiện.' },",
        "  { title: 'Ảnh thật từ buổi gặp', text: 'Toàn bộ thư viện dùng ảnh ghi lại tại Hà Nội, giữ cảm giác tự nhiên của người xem và sản phẩm.' },",
        "  { title: 'Tư vấn theo từng món', text: 'Mỗi thiết kế được nhìn theo sắc, vân, độ bóng và cách phối trước khi khách quyết định.' },",
        "]",
        "",
        "export const eventFeaturedPhotoIds = [",
    ]

    lines.extend(f"  {js_string(photo_id)}," for photo_id in featured_ids)
    lines.extend(["]", "", "export const eventPhotos = ["])

    for photo in photos:
        lines.extend(
            [
                "  {",
                f"    id: {js_string(photo['id'])},",
                f"    src: {js_string(photo['src'])},",
                f"    width: {photo['width']},",
                f"    height: {photo['height']},",
                f"    group: {js_string(photo['group'])},",
                f"    groupLabel: {js_string(photo['groupLabel'])},",
                f"    alt: {js_string(photo['alt'])},",
                "  },",
            ]
        )

    lines.append("]")
    DATA_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    if not SOURCE_ROOT.exists():
        raise SystemExit(f"Missing source folder: {SOURCE_ROOT}")

    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    for old_file in OUTPUT_ROOT.glob("event-*.webp"):
        old_file.unlink()

    photos = []
    group_first_ids = {}
    for group in GROUPS:
        folder = SOURCE_ROOT / group["folder"]
        files = image_files(folder)
        group_first_ids[group["id"]] = None

        for index, source in enumerate(files, start=1):
            asset_name = f"{group['asset_prefix']}-{index:03d}.webp"
            target = OUTPUT_ROOT / asset_name
            width, height = prepare_image(source, target)
            photo_id = f"{group['id_prefix']}-{index:03d}"

            if group_first_ids[group["id"]] is None:
                group_first_ids[group["id"]] = photo_id

            photos.append(
                {
                    "id": photo_id,
                    "src": f"/assets/events/hanoi-jan-2026/{asset_name}",
                    "width": width,
                    "height": height,
                    "group": group["id"],
                    "groupLabel": group["label"],
                    "alt": f"Khoảnh khắc sự kiện Châu Ngọc Phúc tại Hà Nội tháng 1/2026 - {group['alt_label']} {source.name}",
                }
            )

    preferred_featured_ids = ["hanoi-wide-017", "hanoi-portrait-020", "hanoi-moment-005"]
    available_ids = {photo["id"] for photo in photos}
    featured_ids = [photo_id for photo_id in preferred_featured_ids if photo_id in available_ids]

    for group in GROUPS:
        fallback_id = group_first_ids.get(group["id"])
        if fallback_id and fallback_id not in featured_ids:
            featured_ids.append(fallback_id)

    write_data_file(photos, featured_ids[:3])

    total_size = sum(file.stat().st_size for file in OUTPUT_ROOT.glob("event-*.webp"))
    print(f"Prepared {len(photos)} event photos.")
    print(f"Optimized event asset size: {total_size / 1024 / 1024:.1f} MB.")


if __name__ == "__main__":
    main()
