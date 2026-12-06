# Photobooth & Khung ảnh cho Locket 💛

Khung ảnh (photobooth) riêng cho Locket, chạy hoàn toàn bằng Shadowrocket + Vercel. Chọn một khung do mình thêm vào, chụp, và Locket nhận về ảnh đã ghép sẵn vào khung.

> Dự án chỉ dùng cho mục đích cá nhân, học tập. Không liên quan hay được Locket xác nhận.

## Cách hoạt động (tóm tắt)

```
Locket app ──► generateFilteredImage (filter_id = my_*)
                 │
   Shadowrocket (script request)  ghi nhớ ảnh vừa chụp
                 │
   Server Locket trả lỗi (không nhận my_*)
                 │
   Shadowrocket (script response) đổi lỗi thành "thành công" + link ảnh giả:
        https://api.locketcamera.com/media/pb_<time>_<hex>.jpg?k=<gói dữ liệu>
                 │
   Locket tải link ảnh đó ──► Shadowrocket (URL Rewrite 302)
                 │
   https://<vercel>/api/compose?k=<gói dữ liệu>
                 │
   Vercel tải ảnh chụp + khung PNG, ghép bằng sharp, trả JPEG
                 │
Locket hiển thị ảnh đã ghép khung
```

## Các thành phần

| Thành phần | Vị trí | Vai trò |
|---|---|---|
| Danh sách khung hiển thị trong app | script remote config (`Locket_PhotoboothRieng_api.js`, mảng `MY_FRAMES`) | Thêm khung vào màn hình chọn photobooth: `id`, tên (vi/en), màu |
| Script bắt request/response | `Locket_PB_Own.js` | Ghi nhớ ảnh chụp, đổi phản hồi lỗi thành link ảnh ghép |
| Quy tắc chuyển hướng | `VPNGold.conf` → `[URL Rewrite]` | Chuyển link `pb_…?k=` sang Vercel |
| Máy chủ ghép ảnh | Vercel: `api/compose.js` | Tải ảnh + khung, ghép, trả về JPEG |
| File khung PNG | GitHub Pages: `https://hachlo.github.io/photobooth/<id>.png` | Ảnh khung có các ô trong suốt |

## Chi tiết từng bước

1. **Chọn khung:** app đọc cấu hình photobooth từ remote config. Script ở đó chèn thêm các khung `my_*` (xem `MY_FRAMES`).
2. **Chụp ảnh:** app tải ảnh lên Firebase Storage rồi gọi `generateFilteredImage` với `filter_id` là id khung (ví dụ `my_4o_01`) và `image_url` của ảnh.
3. **Ghi nhớ (request):** script thấy `filter_id` bắt đầu bằng `my_` thì lưu `image_url` vào `$persistentStore`.
   - Khung nhiều ô (khai báo trong `MULTI`, ví dụ `my_4o_01: 4`): script gom lần lượt đủ số ảnh. Nếu quá `RESET_MS` (120 giây) giữa hai lần chụp thì bắt đầu vòng mới.
4. **Đổi phản hồi (response):** server Locket không biết filter `my_*` nên trả lỗi. Script thay bằng phản hồi thành công, trong đó `outputUrl` là link giả `…/media/pb_<time>_<hex>.jpg?k=<base64url({u: danh sách ảnh, f: id khung})>`.
5. **Chuyển hướng:** khi app tải `outputUrl`, quy tắc URL Rewrite (302) chuyển sang Vercel.
6. **Ghép ảnh:** `api/compose.js`
   - giải mã `k`, kiểm tra `f` có trong `WINDOWS` và chỉ chấp nhận ảnh từ `firebasestorage.googleapis.com`;
   - tải ảnh chụp và `<id>.png` từ GitHub Pages;
   - cắt mỗi ảnh vừa đúng ô (`fit: cover`, tự xoay theo EXIF), thiếu ảnh thì tô màu nền hồng;
   - đặt các ảnh xuống dưới, **khung PNG ở trên cùng**, xuất JPEG chất lượng 92.

Các ô của khung phải **trong suốt** (alpha) để ảnh bên dưới lộ ra.

## Cài đặt

1. **Vercel:** deploy thư mục có `api/compose.js` và `package.json` (phụ thuộc `sharp`).
2. **GitHub Pages:** upload các file `<id>.png` vào repo `photobooth` (bật Pages).
3. **Shadowrocket – `VPNGold.conf`:**

   ```
   [URL Rewrite]
   ^https:\/\/api\.locketcamera\.com\/media\/pb_[0-9]{10}_[0-9a-f]{16}\.jpg\?k=([^&]*).*$ https://<ten-du-an>.vercel.app/api/compose?k=$1 302

   [Script]
   pb_req = type=http-request,pattern=^https:\/\/api\.locketcamera\.com\/generateFilteredImage,requires-body=1,script-path=Locket_PB_Own.js
   pb_res = type=http-response,pattern=^https:\/\/api\.locketcamera\.com\/generateFilteredImage,requires-body=1,script-path=Locket_PB_Own.js
   ```

   (Sửa tên miền Vercel và đường dẫn script cho khớp máy bạn. Domain `api.locketcamera.com` phải nằm trong danh sách `[MITM]`.)
4. Bật giải mã HTTPS của Shadowrocket, cài và tin cậy chứng chỉ.

## Thêm một khung mới

1. Thiết kế khung PNG vuông hoặc dọc, **các ô ảnh trong suốt**. Đặt tên `my_<ten>_<so>.png`.
2. Đo toạ độ các ô: `[x, y, rộng, cao]` theo pixel của file khung.
3. `api/compose.js`: thêm vào `WINDOWS`:

   ```js
   my_molang_01: [[90, 276, 436, 328], [554, 276, 436, 328], [90, 634, 436, 345], [554, 634, 436, 345]],
   ```
4. Script remote config: thêm vào `MY_FRAMES`:

   ```js
   { id: "my_molang_01", vi: "Molang Vỏ Sò", en: "Molang Seashell", c1: "#F7A6AE", c2: "#FFE3E6" }
   ```
5. `Locket_PB_Own.js`: nếu khung có nhiều ô, thêm vào `MULTI` (ví dụ `my_molang_01: 4`).
6. Upload PNG lên GitHub Pages, deploy lại Vercel.

## Khắc phục sự cố

| Triệu chứng | Nguyên nhân thường gặp |
|---|---|
| Không thấy khung trong app | Script remote config chưa chạy, hoặc `MY_FRAMES` thiếu dấu phẩy |
| Ảnh báo lỗi / trống | Thiếu quy tắc URL Rewrite, hoặc tên miền Vercel sai |
| Mở link `…pb_…?k=` trên Safari thấy `error: bad frame` | `id` chưa có trong `WINDOWS` |
| Ảnh lệch ô | Sai toạ độ `[x, y, rộng, cao]` |
| Chỉ ghép 1 ảnh trên khung nhiều ô | Chưa khai báo `MULTI` |
| `error: fetch 404` | Chưa upload `<id>.png` lên GitHub Pages hoặc sai tên file |

## Giới hạn

- Chỉ có tác dụng trên máy đã bật Shadowrocket với script này.
- Phụ thuộc vào cách Locket gọi `generateFilteredImage`; Locket cập nhật có thể làm hỏng.
