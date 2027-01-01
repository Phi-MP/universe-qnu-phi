# AGENTS.md — System Harness & Multi-Agent Protocol
> **Dự án thực nghiệm:** UniVerse QNU — Hệ thống Hỗ trợ Sinh viên Trường Đại học Quy Nhơn
> **Phương pháp luận:** Controlled Agent-first Workflow — NCKH Sinh viên 2026–2027
> **Mục tiêu tệp:** Chuẩn hóa kiến trúc, kiểm soát tính bất định của LLM, tối ưu hóa cửa sổ ngữ cảnh và thiết lập chốt chặn chất lượng.
---
## 1. BỐI CẢNH & RÀNG BUỘC KỸ THUẬT
- **Kiến trúc tổng thể:** Client–Server phân tầng tách biệt theo từng phân hệ nghiệp vụ.
- **Frontend `client/`:** React 19, Vite, Tailwind CSS v4, Axios, Socket.IO Client.
- **Backend `server/`:** Node.js, Express 5, Socket.IO, Prisma ORM, SQLite `universe.db` sẵn sàng chuyển PostgreSQL.
- **Quy tắc đặt tệp & Phân tầng bắt buộc:**
  - `server/prisma/schema.prisma`: Khai báo toàn bộ mô hình dữ liệu.
  - `server/services/*.js`: Xử lý thuần logic nghiệp vụ, transaction và tương tác Prisma; KHÔNG viết logic phức tạp trực tiếp trong route.
  - `server/routes/*.js`: Định tuyến REST API, kiểm tra đầu vào và gọi service.
  - `server/middleware/*.js`: Xác thực, phân quyền và xử lý lỗi tập trung.
  - `client/src/services/*.js`: Gom toàn bộ lời gọi API bằng Axios.
  - `client/src/pages/*.jsx`: Mỗi chức năng/màn hình là 1 tệp độc lập, tránh tạo tệp `App.jsx` quá lớn.
  - `client/src/components/*.jsx`: Các thành phần giao diện tái sử dụng.
---
## 2. QUẢN TRỊ NGỮ CẢNH & TỐI ƯU TOKEN
Để giảm chi phí token và tránh hiện tượng ảo giác hoặc lệch kiến trúc:
1. **Ưu tiên Bản đồ Ngữ cảnh:** Luôn đọc `ARCHITECTURE_GRAPH.md` sinh từ `repomix` / `madge` **trước** khi tìm kiếm mã nguồn.
2. **Đọc tối thiểu:** Chỉ mở và đọc đúng các tệp nằm trong phạm vi task hiện tại, tối đa 3–5 tệp liên quan trực tiếp theo đồ thị phụ thuộc.
3. **Danh sách đen:** TUYỆT ĐỐI KHÔNG đọc, quét hoặc sửa đổi các thư mục sau:
  - `node_modules/`, `client/dist/`, `.git/`, `*.log`, `*.lock`, tệp nhị phân/ảnh.
4. **Không sửa lan man:** Không tự ý refactor, đổi tên hàm hoặc xóa code ở các phân hệ không thuộc phạm vi `FR-xx` đang được giao.
---
## 3. GIAO THỨC PHÂN VAI ĐA TÁC NHÂN
Với mỗi yêu cầu chức năng `FR-xx` được giao, Agent phải tuần tự đóng 4 vai trò sau:
### Vai trò 1: PLANNER — Lập kế hoạch & Dừng chờ duyệt
- Phân tích đặc tả nghiệp vụ: `Input`, `Output`, `Ràng buộc`.
- Liệt kê ngắn gọn danh sách tệp **sẽ tạo mới** và **sẽ chỉnh sửa** theo đúng kiến trúc phân tầng.
- Nếu cần thay đổi `schema.prisma`, phải nêu rõ tên Model và trường dữ liệu thêm mới.
- **CHỐT CHẶN 1:** Dừng lại và chờ con người phản hồi `OK` trước khi chuyển sang viết code.
### Vai trò 2: CODER — Hiện thực hóa mã nguồn
- **Backend:** Mọi route API phải bọc `try/catch`, trả về đúng mã HTTP `200`, `201`, `400`, `401`, `403`, `404`, `500` kèm thông báo tiếng Việt rõ ràng.
- **Database Integrity:** Các nghiệp vụ nhạy cảm như đăng ký học phần kiểm tra sĩ số/trùng lịch, giao dịch ví xu UC **bắt buộc** dùng `prisma.$transaction`.
- **Frontend:** Giao diện tiếng Việt, responsive trên PC và Mobile, có trạng thái `loading`, `error`, và thông báo phản hồi cho người dùng.
- Không hardcode API key, mật khẩu hoặc token trực tiếp trong mã nguồn.
### Vai trò 3: TESTER — Kiểm thử & Tự sửa lỗi có giới hạn
- Sau khi viết code xong, tự chạy kiểm tra cú pháp/build bằng `npm run build` ở `client/`, kiểm tra khởi động hoặc cú pháp `node` ở `server/`.
- **Giới hạn vòng lặp:** Chỉ được phép tự động phân tích log lỗi và sửa mã nguồn **tối đa 3 lần**.
- Nếu sau 3 lần vẫn còn lỗi: **DỪNG NGAY**, không lặp vô hạn làm tốn token, và báo cáo rõ: *1. Lỗi đang gặp, 2. File/dòng nghi vấn, 3. 2 hướng đề xuất để con người quyết định.*
### Vai trò 4: REVIEWER — Báo cáo bàn giao cho con người
Khi hoàn thành, xuất bản tóm tắt ngắn gồm 4 mục để con người dễ ghi Logbook:
1. Danh sách tệp đã tạo/sửa.
2. Số lỗi tự phát hiện và đã sửa trong quá trình build/test.
3. Hướng dẫn nhanh cách kiểm thử thủ công trên trình duyệt/API.
4. Cảnh báo các điểm bảo mật hoặc edge-case cần con người lưu ý tại Human Gate 2.
---
## 4. QUY ƯỚC BẢO MẬT & TOÀN VẸN MÃ NGUỒN
- **Xác thực & Phân quyền:** Mật khẩu phải băm bằng `bcrypt`. Kiểm tra quyền rõ ràng đối với các API quản trị `/api/admin/*`.
- **Xác thực đầu vào:** Luôn kiểm tra dữ liệu đầu vào gồm `req.body`, `req.params`, `req.query` trước khi truy vấn DB; tránh lỗi ép kiểu `NaN` / `undefined`.
- **Bảo vệ nhánh Git:** Không tự ý chạy lệnh `git push --force`, `git reset --hard` hoặc sửa lịch sử commit `[AGENT]` / `[HUMAN-FIX]`.
## PROJECT ADDENDUM
- Reply in Vietnamese, briefly.
- Also allowed: React Router, Framer Motion, Lucide, @react-oauth/google, Multer, node-cron, Nodemailer, googleapis, Playwright, pdf-lib, Google Gemini SDK, jsonwebtoken.
- Auth: JWT. Take user id from the token; never trust client userId (check ownership on :userId/:id routes). All /api/admin/* use auth + isAdmin.
- All UC changes go through coinService + LedgerService (SHA-256 previousHash/hash) inside prisma.$transaction.
- Secrets only in .env.
- Build from the given spec; do not copy legacy code.