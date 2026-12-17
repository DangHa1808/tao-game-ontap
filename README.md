# EduGame Studio

Website giúp giáo viên biến **đề cương ôn tập** (PDF, Word, txt) thành **game ôn tập** tương tác cho học sinh.
Giáo viên tải đề cương lên, bấm **Tạo Game Ôn tập**, kiểm tra nội dung, rồi tải về **một file `.html` duy nhất** gửi cho học sinh (chạy offline, không cần cài gì).

## Các dạng vòng chơi
Trắc nghiệm · Bảng chọn / phân loại · Điền chỗ trống (phương trình, bài toán từng bước) · Điền đáp án · Tự luận (chấm theo từ khóa) · Thẻ từ vựng.

## Cấu trúc
| File | Vai trò |
|---|---|
| `index.html` | Giao diện 3 bước: tải đề cương, kiểm tra, chơi thử và xuất file |
| `style.css` | Giao diện trang tạo game |
| `app.js` | Đọc file, gọi AI tạo game, trình chỉnh sửa, engine game, xuất file |
| `config.js` | Chứa API key. **Không có trong repo**, được tạo lúc triển khai |
| `config.example.js` | Mẫu để chạy thử trên máy |
| `.github/workflows/deploy.yml` | Tự triển khai lên GitHub Pages và nạp key từ Secret |

## Đưa lên GitHub và bật website (GitHub Pages)

1. Tạo repository mới trên GitHub (ví dụ `edugame-studio`).
2. Đưa toàn bộ nội dung thư mục này lên nhánh `main`.
   - Dùng web: *Add file → Upload files*, kéo thả **tất cả file và cả thư mục `.github`**.
   - Hoặc dùng git:
     ```bash
     git init && git add . && git commit -m "EduGame Studio"
     git branch -M main
     git remote add origin https://github.com/<tài-khoản>/<repo>.git
     git push -u origin main
     ```
3. Vào **Settings → Secrets and variables → Actions → New repository secret**, đặt tên `GEMINI_KEY`, dán API key Gemini vào.
4. Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
5. Vào tab **Actions**, chờ lần chạy "Deploy to GitHub Pages" xong (dấu tích xanh). Địa chỉ website: `https://<tài-khoản>.github.io/<repo>/`.

Mỗi lần đẩy code mới lên `main`, website tự cập nhật. Muốn đổi key: sửa Secret `GEMINI_KEY` rồi vào Actions chọn *Run workflow*.

## Chạy thử trên máy
1. Sao chép `config.example.js` thành `config.js`, dán key vào.
2. Mở `index.html` bằng trình duyệt (hoặc chạy `python3 -m http.server` rồi vào http://localhost:8000).

## Về API key (quan trọng)
- Đây là website chạy hoàn toàn trên trình duyệt, nên key được nạp vào trang và **người dùng biết cách xem mã nguồn vẫn lấy được key**. Cách đặt key trong Secret chỉ giúp key **không nằm trong mã nguồn công khai** của repo, tránh bị Google hoặc GitHub tự phát hiện và vô hiệu hóa.
- Không ghi key trực tiếp vào `app.js` rồi đẩy lên repo công khai.
- Nên dùng key gói miễn phí, không bật thanh toán, và hạn chế key chỉ chạy từ tên miền `https://<tài-khoản>.github.io/*` trong phần quản lý key của Google.
- File game xuất cho học sinh **không chứa key**.
- Gói miễn phí có giới hạn lượt dùng theo phút và theo ngày. Trang tự thử lần lượt các model khả dụng khi gặp quá tải.
- Đề cương được gửi tới Google để xử lý, nên chỉ tải đề cương không chứa thông tin cá nhân của học sinh.

## Giấy phép
Chưa chọn giấy phép. Hãy thêm file `LICENSE` nếu muốn chia sẻ công khai.
