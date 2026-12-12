# ✅ Checklist chi tiết hiển thị – sửa dần

Đánh dấu `[x]` khi xong. Mỗi mục ghi rõ file cần sửa để dễ làm từng chút một.

## 1. Đã có (bản hiện tại)

- [x] Sơ đồ 2D dạng lưới, luống, cây hồng (`client/src/components/GardenMap.tsx`)
- [x] Sơ đồ 3D xoay/phóng to được (`client/src/components/Garden3D.tsx`)
- [x] Cổng vào, mương nước, lối đi, ghi chú (bảng `features` – `server/src/db.js`)
- [x] Ghi chú riêng cho từng cây (ô "Ghi chú" ở bảng bên phải)
- [x] Công cụ thêm cây / cổng / mương / lối đi / ghi chú bằng cách bấm lên sơ đồ
- [x] Bật/tắt nhãn tên trên sơ đồ

## 2. Sơ đồ 3D

- [ ] Camera tự căn vừa khung theo kích thước vườn (hiện mép phải còn bị cắt nhẹ)
- [ ] Nút "Nhìn từ trên xuống" / "Góc nghiêng" / "Về góc mặc định"
- [ ] Nhãn "Luống A/B" bị cây che – đặt nhãn cao hơn hoặc ra mép luống
- [ ] Nhãn chồng nhau khi nhiều cây – chỉ hiện nhãn cây khi phóng gần
- [ ] Hoa hồng trông giống quả bóng – làm hình bông hoa (nhiều cánh) thay cho khối cầu
- [ ] Cây hồng leo hiển thị khác (có giàn/cọc), dựa theo `varieties.type`
- [ ] Cổng hiển thị theo hướng (hiện luôn quay mặt về một phía) – thêm trường `rotation`
- [ ] Mương nước có hiệu ứng nước chảy (texture chuyển động nhẹ)
- [ ] Hàng rào bao quanh vườn
- [ ] Bóng đổ và ánh sáng theo giờ trong ngày (tuỳ chọn)
- [ ] Kiểm tra hiệu năng khi có > 300 cây (dùng instanced mesh)

## 3. Sơ đồ 2D

- [ ] Thước đo theo mét ở mép sơ đồ (dựa vào `GARDEN_CELL_SIZE_CM`)
- [ ] Mũi tên chỉ hướng Bắc
- [ ] Kéo-thả để di chuyển cây, cổng, ghi chú
- [ ] Sửa từng điểm của mương/lối đi sau khi đã vẽ
- [ ] Vẽ và sửa luống ngay trên sơ đồ (hiện chỉ thêm được qua API/dữ liệu mẫu)
- [ ] Phóng to / thu nhỏ sơ đồ 2D trên điện thoại

## 4. Bảng thông tin & ghi chú

- [ ] Hiển thị giờ theo `TIMEZONE` (hiện đang là giờ UTC, chậm 7 tiếng)
- [ ] Danh sách tất cả ghi chú, bấm vào để nhảy tới vị trí trên sơ đồ
- [ ] Tìm cây theo mã hoặc theo giống
- [ ] Đính kèm ảnh cho cây / ghi chú (đã có biến `UPLOAD_DIR`, chưa có API tải ảnh)
- [ ] Hoàn tác (Undo) thao tác xoá
- [ ] Quản lý giống hồng (thêm/sửa màu hoa) ngay trong giao diện

## 5. Giao diện chung

- [ ] Giao diện điện thoại: bảng bên phải chuyển xuống dưới dạng ngăn kéo
- [ ] Chế độ tối
- [ ] In / xuất sơ đồ ra ảnh PNG hoặc PDF
- [ ] Kiểm tra trợ năng (đọc màn hình, điều khiển bằng bàn phím)

## 6. Tạm hoãn (đã có API nhưng ẩn khỏi giao diện)

- [ ] Nhật ký chăm sóc: tưới, bón phân, phun thuốc, cắt tỉa (`/api/plants/:id/care`)
- [ ] Nhắc lịch chăm sóc theo các biến `CARE_*_INTERVAL_DAYS`
- [ ] Nhắc tưới theo thời tiết (`WEATHER_API_KEY`)
