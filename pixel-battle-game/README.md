# 🎮 HCMUS Campus RPG · ĐH Khoa Học Tự Nhiên Cơ Sở 2 (Gen 3–5 HD-2D)

Game Top-Down 2.5D Pixel RPG phong cách Pokémon lấy bối cảnh **Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM — Cơ sở 2 (Linh Trung, Thủ Đức)**, được xây dựng hoàn chỉnh bằng HTML5 Canvas + Web Audio API theo kiến trúc module hóa.

## ✨ Tính năng nổi bật (Hoàn thiện đủ 4 Phase)
1. **Thế giới mở Cơ sở 2 (Open-World Campus 2.5D · 60 FPS):**
   - Bám sát sơ đồ thực tế: **Cổng Chính đá đỏ chữ nổi + Cổng xếp Inox**, **Nhà Điều Hành**, dãy **Giảng đường A–G**, **Công viên & Đài phun nước giữa Tòa E–F**, **Nhà Xe sinh viên**, **Nhà Thể Dục mái vòm oval (Gym)**, **Vòng xoay Nhà Văn Hóa Sinh Viên**, **Trường PTNK** và các hướng kết nối sang ĐH KHXH&NV / Bách Khoa & ĐH Quốc Tế.
   - Đổ bóng mềm, sắp xếp chiều sâu Y-Sorting, cỏ cao đung đưa bắn lá khi đi qua, đài phun nước động, hạt lá rơi, Minimap `[M]`, Bản đồ lớn `[B]`, Zone Banner trượt xuống.
2. **5 Nội thất tòa nhà chi tiết & chuyển cảnh Iris-Wipe:**
   - **Nhà Điều Hành (Phòng Lab Giáo Sư)** · **Nhà Văn Hóa SV (Quầy Y tá hồi phục miễn phí + Căn-tin + Thư viện khắc hệ)** · **Nhà Thể Dục (Sàn gỗ cam + Khán đài đỏ-xanh + Gym Leader)** · **Giảng đường Tòa E/F (Bàn gỗ bậc thang + Khăn xanh HCMUS + Item ẩn)** · **Tòa A (Lớp học + Item ẩn)**.
3. **Chọn Khoa HCMUS (10 Khoa) & Chuỗi Nhiệm vụ Giáo Sư:**
   - 10 Linh thú Khởi đầu tương ứng 10 Khoa của ĐH KHTN: **CNTT (FIT)**, **Sinh học - CNSH**, **Môi trường**, **Toán - Tin**, **Vật lý - VLKT**, **Hóa học**, **KH&CN Vật liệu**, **Điện tử - Viễn thông**, **Địa chất**, **KH Liên ngành**.
   - Hội thoại nhiều trang có Portrait, tiếng blip phân tông, hộp lựa chọn nhánh, Nhật ký Nhiệm vụ `[Q]`.
4. **Hệ thống Chiến đấu, Thu phục 3 nhịp, Gym & 2 Boss Đặc biệt:**
   - **16 loài quái vật** vẽ pixel đa lớp (mặt trước & mặt sau), bảng khắc hệ 10 nguyên tố, VFX riêng cho từng hệ, thanh HP đổi màu mượt & thanh XP lên cấp.
   - **Ném Bóng thu phục** theo quỹ đạo vòng cung, tia hút ánh sáng, rung 1–3 nhịp & bung sao vàng.
   - **Gym Nhà Thể Dục** (2 Trainer phụ + Thủ lĩnh Gym trao **Huy hiệu Tự Nhiên**).
   - **Boss 1 `DRL-METAGOLEM` → Tiến hóa Mega `MEGA DRL-TITAN X`** (hệ Thép, Quy chế Mục 6 khóa trần HP, tuyệt chiêu `INFORMATION INCURSION`) & **Boss 2 `GPA-PHANTOM REAPER`** (hệ Ma / Bóng tối, `Phantom Deadline 23:59`, `Retake Curse`).
   - **Căn-tin**, **Đội hình `[T]`**, **Monsterdex 16 loài `[X]`**, **Âm thanh Web Audio đa kênh + Lưu/Chơi mới `[P]`** (`localStorage`).

## ⌨️ Phím điều khiển
| Phím | Chức năng |
|---|---|
| `WASD` / `Phím mũi tên` | Di chuyển / Chọn nhánh hội thoại |
| `Shift` (giữ) | Chạy nhanh (kèm hạt bụi chân) |
| `Space` / `E` / `Enter` | Tương tác NPC, mở cửa, chọn nhánh thoại |
| `T` | Mở **Đội hình & Túi đồ** (đổi Chủ lực, hồi HP ngoài trận) |
| `X` | Mở **Từ điển Quái vật (Monsterdex 16 loài)** |
| `Q` / `Tab` | Mở **Nhật ký Nhiệm vụ (Quest Log)** |
| `M` / `B` | Ẩn-hiện Minimap / Mở Bản đồ toàn trường CS2 |
| `P` / `Esc` | Cài đặt âm thanh & Lưu/Chơi mới / Đóng cửa sổ |

## 📂 Kiến trúc mã nguồn (`src/`)
- `src/assets/`: `palettes.js`, `spritesWorld.js`, `spritesChars.js`, `spritesMonsters.js`
- `src/audio/`: `audioManager.js` (BGM crossfade + toàn bộ SFX retro-synth + hook MP3/OGG)
- `src/map/`: `worldMap.js`, `interiors.js`
- `src/engine/`: `physics.js`, `camera.js`, `renderer.js`
- `src/dialogue/`: `quests.js`, `dialogueSystem.js`
- `src/monsters/`: `monsterData.js`, `battleSystem.js`
- `src/ui/`: `hudAndMenus.js`
- `src/main.js`: Game loop 60 FPS, sự kiện cốt truyện, tương tác & lưu trữ tiến độ.
