PKS Course & Enrollment Portal

Bài test Thực tập sinh Fullstack (vòng 2). Đề đầy đủ: docs/de-bai.md. Kế hoạch: docs/PLAN.md. Quy tắc giao diện: docs/ui-guidelines.md (BẮT BUỘC đọc trước khi làm bất kỳ phần frontend nào).

Người dùng

Mình là người mới, hiểu code ở mức cơ bản. Luôn trả lời và giải thích bằng tiếng Việt, đơn giản, dễ hiểu.

Công nghệ (đã chốt, không tự ý đổi)
Frontend: React + Vite + TypeScript, React Router v6+, Tailwind CSS + shadcn/ui, toast bằng sonner
Backend: NestJS (ESM) + TypeScript, RESTful API, test bằng Vitest (+ Supertest)
Database: PostgreSQL (Neon) + Prisma
Auth: JWT (có hạn sử dụng) + bcrypt (salt >= 10). Không dùng session.
Cấu trúc
backend/: NestJS, chia module auth, users, courses, enrollments, prisma. Mỗi module: controller -> service -> Prisma.
frontend/: React SPA
docs/: đề bài, plan, ERD, Postman collection, ảnh test
Quy tắc nghiệp vụ bắt buộc
3 thực thể tối thiểu: User (role STUDENT | ADMIN), Course, Enrollment.
Không cho ghi danh trùng: unique (userId, courseId) trong DB + kiểm tra ở service.
Không cho ghi danh khi enrolledCount >= capacity. Dùng Prisma $transaction + atomic update có điều kiện (chỉ tăng enrolledCount khi enrolledCount < capacity) để chống race condition.
Admin không được đặt capacity < số học viên đã ghi danh.
Student chỉ xem được dữ liệu của chính mình. API admin phải có JWT Guard + Role Guard.
Ngày trả về định dạng YYYY-MM-DD theo múi giờ Asia/Ho_Chi_Minh.
Mọi lỗi API trả về cùng một cấu trúc JSON: { "success": false, "statusCode": 400, "message": "...", "errors": [...] }
Validate input bằng class-validator (DTO) trước khi lưu.
Quy tắc frontend
Mọi màn hình gọi API phải có Loading, Empty State, Error State; nút submit bị disabled khi đang gửi.
Thông báo dùng toast, KHÔNG dùng alert().
Responsive cho desktop và mobile.
Protected Route: chưa đăng nhập thì chuyển về /login; Student không vào được /admin.
Bảo mật
KHÔNG đọc, in ra, sửa hoặc commit file .env. Biến môi trường mới thì thêm vào .env.example (giá trị giả).
Cách làm việc (bắt buộc)
Mỗi lần chỉ làm MỘT việc nhỏ trong docs/PLAN.md.
Trước khi code: nêu kế hoạch (tạo/sửa file nào, vì sao) và CHỜ mình đồng ý.
Sau khi code: chạy build/lint, rồi liệt kê cách test bằng Postman (method, URL, headers, body, kết quả mong đợi, gồm cả trường hợp lỗi).
Giải thích ngắn phần vừa làm cho người mới + 2-3 câu phỏng vấn có thể gặp về phần đó.
Gợi ý commit message theo Conventional Commits (feat/fix/refactor/docs/test/chore). KHÔNG tự commit hay push: mình sẽ tự làm sau khi test đạt.
Khi sửa bug: giải thích nguyên nhân trước, rồi mới sửa.