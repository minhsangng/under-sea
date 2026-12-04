# Làng Đáy Biển 🐠

Game quản lý – xây dựng dễ thương dưới đáy biển: một chú cá hề nhỏ mồ côi tự mưu sinh, nhặt thức ăn, buôn bán với Cua Càng và Mực Tím,
mua đất, dựng quán ăn / quầy hàng / công viên, đón khách vãng lai và thu Sò mỗi ngày. Viết bằng **React (Vite, JSX)** + **Express** + **Neon (Postgres)**.

- **Toàn bộ hình ảnh và âm thanh do code tạo ra** (canvas 2D + WebAudio): không có file ảnh / model / âm thanh nào → tải rất nhanh (~120 KB gzip), không tốn băng thông.
- **Mọi thay đổi tự lưu lên Neon** (gom trong ~0,7 giây), **không dùng localStorage**. Danh tính người chơi nằm trong cookie HttpOnly + "mã khôi phục" để chơi tiếp trên máy khác.
- Chạy được cả máy tính (bàn phím, chuột) lẫn điện thoại (cần gạt ảo, nút bấm, chụm để zoom, bảng trượt từ dưới lên).

## Chạy thử trên máy

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env   (có thể bỏ trống DATABASE_URL để lưu tạm vào file)
npm run dev              # web: http://localhost:5173  (API: cổng 5001)
```

Bỏ trống `DATABASE_URL` thì game lưu tạm vào `.data/store.json` (chỉ để thử). Muốn dùng Neon: dán chuỗi kết nối vào `.env`; bảng `ov_players` và `ov_saves` được **tự tạo** khi server khởi động.

## Triển khai lên Render

1. Tạo dự án Neon, chép chuỗi kết nối (`postgresql://…?sslmode=require`).
2. Đẩy mã lên GitHub → Render → **New Web Service** (hoặc dùng `render.yaml`).
   - Build Command: `npm install --include=dev && npm run build`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Biến môi trường: `DATABASE_URL` (Neon), `KEY_PEPPER` (chuỗi bí mật bất kỳ, đừng đổi sau khi đã có người chơi), `NODE_VERSION=22`.
4. Gói free của Render "ngủ" sau 15 phút: server đã có sẵn bộ tự ping (`server/cron.js`) giữ cho nó thức; lần mở đầu tiên có thể mất ~30 giây (game hiện thông báo "Đang đánh thức máy chủ").

## Cách lưu tiến độ

| | |
|---|---|
| Khi nào lưu | Mọi thay đổi (mua, bán, xây, nhặt…) → gom 0,7 giây → `POST /api/save`; thoát / ẩn tab → lưu ngay (`keepalive`) |
| Ở đâu | Bảng `ov_saves` (JSONB, có số phiên bản) trên Neon |
| Danh tính | Cookie HttpOnly `ov_id` (mã 16 ký tự, chỉ lưu bản băm HMAC ở server). Mã này cũng hiện ở **Cài đặt → Mã khôi phục** |
| Hai thiết bị cùng lúc | Phát hiện bằng số phiên bản; game hỏi dùng bản mới nhất hay ghi đè |
| Vắng mặt | Khi mở lại, game mô phỏng khách mua / quán nấu ăn trong tối đa 8 giờ và báo kết quả |

## Điều khiển

| | Máy tính | Điện thoại |
|---|---|---|
| Bơi | WASD / mũi tên, hoặc nhấp vào đâu thì bơi tới đó | Cần gạt ảo bên trái, hoặc chạm vào đâu thì bơi tới đó |
| Tương tác | Nhấp vào vật / **E** | Chạm vào vật, hoặc nút to ✋ bên phải |
| Túi / Xây | **I** / **B** | Nút 🎒 / 🔨 |
| Zoom | Cuộn chuột, `+` `-` | Chụm 2 ngón, hoặc nút ＋ － |
| Xoay camera tự do | Kéo trên bản đồ (🎯 để về chỗ cá) | Kéo 1 ngón |

## Cấu trúc

```
server/        Express: API (/api/session|save|login|health), phục vụ dist, cache, kho lưu Neon/file
src/game/      Lõi game (không phụ thuộc React)
  data.js        ← giá cả, vật phẩm, công trình, lời thoại, nhiệm vụ: SỬA CÂU CHỮ / CÂN BẰNG Ở ĐÂY
  economy.js     luật khách mua / giá / nấu ăn / mô phỏng vắng mặt / đơn hàng
  state.js       trạng thái lưu, túi đồ, đất, kiểm tra đặt công trình
  actions.js     mọi hành động của người chơi (đều qua store.commit → tự lưu)
  engine.js      vòng lặp, camera, nhập liệu, cá, khách, thu hoạch, chế độ xây
  render.js      vẽ thế giới, ngày/đêm, ánh sáng
  art_*.js       hình vẽ bằng code: sinh vật, đồ trang trí, vật phẩm, công trình
  audio.js       âm thanh tổng hợp (nhạc nền, tiếng nước, hiệu ứng nút)
src/ui/        Giao diện React: HUD, bảng, hội thoại, điều khiển cảm ứng, màn mở đầu
src/net/api.js Gọi API + AutoSaver (gom và thử lại khi lỗi mạng)
```

## Việc có thể làm tiếp
Sinh vật thù địch + bẫy / phòng thủ (giai đoạn 3), trường học / cây kỹ năng, hòm quà từ server, thêm loại công trình & NPC, nhiệm vụ theo chương.
Lời nhắn của Ốc Vọng Tinh nằm ở `MEMORY_MESSAGES` trong `src/game/data.js`: bạn thay bằng lời nhắn riêng của mình.
