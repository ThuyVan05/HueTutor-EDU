# HueTutor EDU — Hệ thống Kết nối Gia sư Sinh viên Đại học Huế

> **Đề tài Khóa luận Tốt nghiệp:**  
> **Phát triển hệ thống kết nối gia sư sinh viên Đại học Huế và quản lý tiến độ học tập cho học sinh bậc Trung học phổ thông (THPT) tại Thành phố Huế sử dụng ReactJS, Node.js.**

---

## 1. Giới thiệu tổng quan

**HueTutor EDU** là nền tảng Web Full-Stack hỗ trợ kết nối học sinh Trung học phổ thông (THPT – Lớp 10, Lớp 11, Lớp 12) tại Thành phố Huế với đội ngũ gia sư là sinh viên các trường thành viên Đại học Huế (ĐH Sư phạm, ĐH Ngoại ngữ, ĐH Kinh tế, ĐH Khoa học, ĐH Y Dược...) đã qua quy trình **xác thực danh tính học thuật 3 lớp** (Email `.edu.vn`, MSSV & chuyên ngành, kiểm duyệt ảnh Thẻ sinh viên bảo mật).

Hệ thống tập trung giải quyết 4 bài toán thực tế tại địa bàn TP. Huế:
- **Xác thực tin cậy 3 lớp:** Bảo vệ ảnh thẻ sinh viên trong thư mục nội bộ `server/uploads/private_cards/` (chỉ Quản trị viên truy xuất qua route bảo mật), hiển thị huy hiệu xác thực minh bạch cho gia sư đã duyệt.
- **Gợi ý & ghép lớp thông minh:** Lọc gia sư theo 5 nhóm môn chuẩn (*Toán, Văn, Tiếng Anh, Khoa học tự nhiên (Lý, Hóa, Sinh), Các môn học khác*), khu vực phường trung tâm TP. Huế và ma trận lịch rảnh 6 khung giờ × 7 ngày, tính điểm tương thích `%`.
- **Quản lý tiến độ & minh bạch lớp học:** Quy trình 3 giai đoạn (*Chờ xác nhận học thử → Học thử miễn phí 0đ → Chốt mở lớp chính thức*), xây dựng lộ trình học tập cá nhân hóa theo tuần, điểm danh hai chiều tự động tổng hợp bảng kê học phí, báo vắng & xếp lịch học bù, nhắn tin trực tiếp trong lớp học và đánh giá định kỳ/tổng kết.
- **Giám sát & phân tích quản trị:** Bảng điều khiển trực quan (Recharts), xuất báo cáo thống kê `.CSV` (UTF-8 BOM cho Excel), giám sát toàn bộ lớp học và kiểm duyệt thẻ sinh viên bằng Lightbox phóng to đối chiếu.

---

## 2. Kiến trúc công nghệ

| Tầng hệ thống | Công nghệ sử dụng |
| :--- | :--- |
| **Frontend (`client/`)** | ReactJS 18, Vite 6, Tailwind CSS 3, React Router DOM v6, Axios (JWT Interceptor), Recharts, Lucide-React, React-Hot-Toast, `@react-oauth/google` (Google OAuth) |
| **Backend (`server/`)** | Node.js, Express.js, Prisma ORM 6, JWT (`jsonwebtoken`), `bcryptjs`, `multer` (upload ảnh bảo mật), `google-auth-library`, `@google/generative-ai` (Google Gemini API) |
| **Cơ sở dữ liệu** | **PostgreSQL (tổng cộng 15 bảng)** — gồm **14 bảng dữ liệu nghiệp vụ chính** (`users`, `tutor_profiles`, `availability_schedules`, `student_profiles`, `tutoring_requests`, `request_applications`, `classes`, `learning_paths`, `learning_milestones`, `attendance_logs`, `schedule_changes`, `class_messages`, `reviews`, `notifications`) và **1 bảng hệ thống (`_prisma_migrations`)** do Prisma ORM tự động khởi tạo để quản lý lịch sử chuyển đổi cấu trúc cơ sở dữ liệu |

---

## 3. Cấu trúc thư mục dự án (Monorepo)

```text
web-antigravity/
├── .gitignore                  # Loại trừ .env, node_modules/, dist/, ảnh upload thực tế
├── README.md                   # Tài liệu giới thiệu & hướng dẫn triển khai
├── server/                     # Backend API (Node.js + Express + Prisma)
│   ├── .env.example            # File biến môi trường mẫu cho Backend
│   ├── prisma/
│   │   ├── schema.prisma       # Định nghĩa 14 bảng nghiệp vụ & các Enum PostgreSQL (+ 1 bảng hệ thống _prisma_migrations)
│   │   ├── migrations/         # Lịch sử Prisma Migrations chuẩn hóa
│   │   └── seed.js             # Dữ liệu mẫu (Admin, 8 Gia sư ĐH Huế, 4 Học sinh, Lớp học...)
│   ├── src/
│   │   ├── config/             # Kết nối Prisma & hằng số môn học/phường Huế/6 ca học
│   │   ├── controllers/        # Xử lý nghiệp vụ (Auth, Tutor, Student, Request, Class, Chat, Message, Admin...)
│   │   ├── middlewares/        # Xác thực JWT, phân quyền RBAC (ADMIN/TUTOR/STUDENT), Multer upload
│   │   ├── routes/             # Khai báo REST API endpoints (/api/*)
│   │   ├── services/           # Tính điểm tương thích, sinh lộ trình học tập Gemini AI, thông báo
│   │   └── utils/              # Kiểm tra hoàn thiện hồ sơ, bộ sinh thẻ SV đồ họa SVG 5 trường ĐH Huế
│   └── uploads/
│       ├── avatars/            # Ảnh đại diện công khai (.svg mẫu)
│       └── private_cards/      # Ảnh thẻ sinh viên bảo mật (.svg đồ họa mẫu)
└── client/                     # Frontend SPA (ReactJS + Vite + Tailwind CSS)
    ├── .env.example            # File biến môi trường mẫu cho Frontend
    ├── public/                 # Logo thương hiệu (logo.png) & Favicon
    └── src/
        ├── api/                # Cấu hình Axios Client tự động đính kèm JWT
        ├── components/         # Navbar, Footer, TutorCard, ScheduleMatrix, ChatWidget, Modals...
        ├── constants/          # Danh mục 5 nhóm môn học, phường TP. Huế, 6 khung giờ
        ├── context/            # AuthContext quản lý phiên đăng nhập
        └── pages/              # Phân hệ Công khai, Học sinh, Gia sư, Nhắn tin & Quản trị viên
```

---

## 4. Hướng dẫn cài đặt & chạy thử nghiệm trên Localhost

### Yêu cầu môi trường
- **Node.js** phiên bản `>= 18.x` (khuyến nghị `20.x` hoặc `22.x`).
- **PostgreSQL** phiên bản `>= 14.x` đang hoạt động (tạo sẵn database trống, ví dụ: `hue_tech_db`).

### Bước 1: Sao chép mã nguồn & cấu hình biến môi trường

1. Tạo file biến môi trường cho **Backend** từ file mẫu:
   ```bash
   cp server/.env.example server/.env
   ```
   Mở `server/.env` và điền thông tin thực tế trên máy của bạn:
   ```env
   DATABASE_URL="postgresql://postgres:<MAT_KHAU_POSTGRES>@localhost:5432/hue_tech_db?schema=public"
   JWT_SECRET="chuoi_bi_mat_jwt_cua_ban"
   GEMINI_API_KEY="khoa_google_gemini_api_cua_ban"
   PORT=5000
   GOOGLE_CLIENT_ID="google_oauth_client_id_cua_ban.apps.googleusercontent.com"
   ```

2. Tạo file biến môi trường cho **Frontend** từ file mẫu:
   ```bash
   cp client/.env.example client/.env
   ```
   Mở `client/.env` và kiểm tra cấu hình:
   ```env
   VITE_API_URL="http://localhost:5000/api"
   VITE_GOOGLE_CLIENT_ID="google_oauth_client_id_cua_ban.apps.googleusercontent.com"
   ```

### Bước 2: Cài đặt thư viện & Khởi tạo cơ sở dữ liệu PostgreSQL

Di chuyển vào thư mục `server/`:
```bash
cd server
npm install
npx prisma migrate dev
npx prisma db seed
```
> Lệnh `npx prisma db seed` sẽ tự động nạp dữ liệu mẫu gồm: **1 Quản trị viên**, **8 Gia sư sinh viên ĐH Huế** (6 đã xác thực, 2 chờ duyệt kèm 8 thẻ SV đồ họa `.svg` chuẩn 5 trường ĐH Huế), **4 Học sinh tại TP. Huế**, các lớp học mẫu kèm lộ trình học tập, điểm danh, đánh giá và tin nhắn lớp học.

### Bước 3: Khởi chạy máy chủ Backend (cổng `5000`)

Tại thư mục `server/`:
```bash
npm run dev
```
Kiểm tra nhanh tại: `http://localhost:5000/api/health`

### Bước 4: Cài đặt & khởi chạy giao diện Frontend (cổng `5173`)

Mở một cửa sổ terminal mới và di chuyển vào thư mục `client/`:
```bash
cd client
npm install
npm run dev
```
Truy cập ứng dụng trên trình duyệt tại địa chỉ: **`http://localhost:5173`**

---

## 5. Ghi chú bảo mật

- Toàn bộ file chứa thông tin nhạy cảm (`.env`, `server/.env`, `client/.env`, `.env.local`) đều được loại trừ trong `.gitignore` và tuyệt đối không đẩy lên kho lưu trữ công khai.
- Thư mục `server/uploads/private_cards/` không được công khai qua static middleware; mọi yêu cầu xem ảnh thẻ sinh viên đều phải xác thực JWT với vai trò `ADMIN`. Các file `.svg` đi kèm trong mã nguồn đều là hình vẽ đồ họa minh họa hoàn toàn giả định phục vụ kiểm thử và báo cáo khóa luận.
