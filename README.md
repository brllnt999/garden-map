# 🌹 Garden Map – Quản lý sơ đồ vườn hồng

Ứng dụng web quản lý sơ đồ vườn hồng: vẽ luống trên lưới, đặt từng cây hồng, theo dõi giống, tình trạng và nhật ký chăm sóc (tưới, bón, phun thuốc, cắt tỉa).

## Cấu trúc

```
garden-map/
├── server/          API Node.js (Express 5 + SQLite có sẵn trong Node, không cần cài DB)
│   ├── .env.example
│   └── src/  config.js · db.js · routes/api.js · seed.js · index.js
├── client/          Giao diện React + TypeScript + Vite
│   ├── .env.example
│   └── src/  App.tsx · components/GardenMap.tsx · api.ts · env.ts
└── scripts/setup-env.js   Tạo file .env và sinh JWT_SECRET ngẫu nhiên
```

## Yêu cầu

- Node.js ≥ 22.5 (dùng module `node:sqlite`)

## Bắt đầu

```bash
npm run setup      # tạo server/.env, client/.env và cài thư viện
npm run db:seed    # (tuỳ chọn) thêm dữ liệu mẫu
npm run dev        # API: http://127.0.0.1:4000/api · Web: http://localhost:5173
```

## Biến môi trường

### `server/.env`

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `NODE_ENV` | `development` | Môi trường chạy |
| `API_HOST` / `API_PORT` | `127.0.0.1` / `4000` | Địa chỉ API |
| `CORS_ORIGIN` | `http://localhost:5173` | Nguồn web được phép gọi API (phân cách bằng dấu phẩy) |
| `LOG_LEVEL` | `info` | Mức ghi log |
| `TIMEZONE` | `Asia/Ho_Chi_Minh` | Múi giờ |
| `DATABASE_PATH` | `./data/garden.db` | File SQLite |
| `UPLOAD_DIR` / `MAX_UPLOAD_MB` | `./uploads` / `5` | Thư mục và giới hạn ảnh tải lên |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | sinh ngẫu nhiên / `7d` | Dành cho đăng nhập (bắt buộc đổi khi production) |
| `GARDEN_DEFAULT_NAME` | `Vườn hồng của tôi` | Tên vườn tạo lần đầu |
| `GARDEN_GRID_COLS` / `GARDEN_GRID_ROWS` | `20` / `12` | Kích thước lưới sơ đồ |
| `GARDEN_CELL_SIZE_CM` | `50` | Mỗi ô tương ứng bao nhiêu cm |
| `CARE_WATER_INTERVAL_DAYS` | `2` | Chu kỳ tưới |
| `CARE_FERTILIZE_INTERVAL_DAYS` | `14` | Chu kỳ bón phân |
| `CARE_SPRAY_INTERVAL_DAYS` | `10` | Chu kỳ phun thuốc |
| `WEATHER_API_KEY` | trống | Khoá OpenWeatherMap (không bắt buộc) |
| `GARDEN_LAT` / `GARDEN_LON` | Hà Nội | Toạ độ vườn để lấy thời tiết |

### `client/.env`

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `VITE_APP_TITLE` | `Sơ đồ vườn hồng` | Tiêu đề ứng dụng |
| `VITE_API_URL` | `/api` | Đường dẫn API mà giao diện gọi |
| `VITE_API_PROXY_TARGET` | `http://127.0.0.1:4000` | Vite chuyển tiếp `/api` tới đây khi chạy dev |
| `VITE_DATA_MODE` | `api` | `api`: gọi máy chủ · `local`: lưu dữ liệu trong trình duyệt (không cần máy chủ) |
| `VITE_BASE_PATH` | `/` | Đường dẫn gốc khi triển khai (GitHub Pages: `/garden-map/`) |

> Không đặt bí mật trong `client/.env` — mọi biến `VITE_*` đều lộ ra trình duyệt.

## GitHub Pages

Bản trực tuyến: **https://brllnt999.github.io/garden-map/**

- Mỗi lần đẩy lên nhánh `main`, workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) tự build giao diện với `VITE_DATA_MODE=local` và triển khai lên Pages.
- GitHub Pages chỉ phục vụ file tĩnh nên **không có máy chủ API**: dữ liệu lưu trong trình duyệt (localStorage) của từng máy.
- Dùng nút **Sao lưu** để tải file `.json` về và **Khôi phục** để nạp lại (ví dụ chuyển sang máy khác). Nút **Dữ liệu mẫu** xoá hết và nạp lại vườn mẫu.

Thử bản Pages ngay trên máy:

```bash
VITE_DATA_MODE=local VITE_BASE_PATH=/garden-map/ npm run build
npx vite preview client --outDir dist --base /garden-map/
```

## API chính

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/health` | Kiểm tra máy chủ |
| GET | `/api/gardens/:id` | Vườn kèm luống và cây |
| POST | `/api/gardens/:id/beds` | Thêm luống `{name,x,y,w,h,color}` |
| GET/POST | `/api/varieties` | Danh sách / thêm giống hồng |
| POST | `/api/gardens/:id/plants` | Trồng cây `{x,y,variety_id,code,status}` |
| PATCH/DELETE | `/api/plants/:id` | Sửa / xoá cây |
| GET/POST | `/api/plants/:id/care` | Nhật ký chăm sóc `{action: water\|fertilize\|spray\|prune\|other}` |
