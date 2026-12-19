BÀI TEST KỸ NĂNG VÒNG 2: THỰC TẬP SINH FULLSTACK DEVELOPER (NODE.JS + REACT.JS)

Công ty TNHH Công nghệ & Giáo dục PKS

1. Thông tin chung & quy chế làm bài
Thời gian làm bài: 36 giờ.
Hình thức nộp: GitHub Repository public và link Demo nếu có.
Frontend: React.js (khuyến nghị). Backend: Node.js với Express / Fastify / NestJS.
Database: MySQL / PostgreSQL / MongoDB hoặc tương đương.
2. Bối cảnh & đề bài

PKS vận hành hai thương hiệu: PKS Education (đào tạo Co-op IT, Tin học quốc tế MOS) và PKS Technology (giải pháp công nghệ, Web chuẩn SEO, Mini-ERP).

Xây dựng mini web-app "PKS Course & Enrollment Portal" để tra cứu, quản lý và ghi danh các khóa học công nghệ. Hai vai trò: Học viên (Student) và Quản trị viên (Admin/Staff).

3. Yêu cầu chức năng
3.1. Phân hệ Student
Đăng ký tài khoản: họ tên, email, mật khẩu. Backend kiểm tra email đã tồn tại chưa. Mật khẩu phải được mã hóa trước khi lưu.
Đăng nhập / đăng xuất: bằng email + mật khẩu. Xác thực thành công thì cấp JWT có thời hạn. Frontend duy trì trạng thái đăng nhập và có chức năng đăng xuất.
Danh sách khóa học: trang chủ hiển thị dạng Card gồm tên, danh mục, giảng viên, mô tả ngắn, học phí, sĩ số tối đa, số lượng đã đăng ký, trạng thái Còn chỗ/Hết chỗ. Tìm kiếm theo tên, lọc theo danh mục.
Chi tiết khóa học: xem đầy đủ thông tin và ghi danh. Chưa đăng nhập thì chuyển hướng đến trang Login.
Ghi danh: backend kiểm tra đã đăng ký chưa và kiểm tra capacity trước khi tạo Enrollment. Không được đăng ký cùng một khóa nhiều lần. Đạt capacity thì từ chối và trả thông báo phù hợp.
Nhiều học viên cùng đăng ký suất cuối: hạn chế Race Condition bằng Database Transaction, Row Lock, Atomic Update hoặc cơ chế phù hợp. Sau khi ghi danh, Enrollment và số lượng học viên phải nhất quán.
Khóa học của tôi: danh sách khóa đã ghi danh, ngày ghi danh, trạng thái đăng ký. Chỉ xem được dữ liệu của mình.
3.2. Phân hệ Admin / Staff
Đăng nhập Admin: route và API admin được bảo vệ bằng JWT + kiểm tra role. Student không được truy cập chức năng quản trị.
Quản lý khóa học: thêm, sửa, xóa hoặc ẩn khóa học, cấu hình sĩ số tối đa. Backend validate dữ liệu trước khi lưu. Capacity không được thấp hơn số học viên đã ghi danh.
Danh sách ghi danh: chọn từng khóa để xem học viên đã đăng ký: họ tên, email, tên khóa học, thời gian đăng ký, trạng thái.
Trạng thái giao diện: xử lý Loading, Empty State, Error State, Disabled State khi gọi API. Thông báo thành công/thất bại dùng Toast hoặc UI tương đương, không dùng alert().
4. Yêu cầu kỹ thuật bắt buộc
Frontend: React.js với Vite hoặc Next.js, React Router v6+ có Protected Routes. Responsive desktop + mobile. UX feedback: Loading Spinner, Empty State, Disabled Button khi submit.
Backend: Node.js với Express/Fastify/NestJS, RESTful API. DB MySQL/PostgreSQL/MongoDB với Prisma, Drizzle, TypeORM, Mongoose hoặc tương đương. Tối thiểu 3 thực thể: Users, Courses, Enrollments.
Nghiệp vụ cốt lõi: chặn đăng ký trùng; chặn ghi danh khi enrolled_count >= capacity. Khuyến khích Database Transaction chống Race Condition. Ngày tháng định dạng YYYY-MM-DD theo múi giờ Asia/Ho_Chi_Minh. API có cấu trúc JSON lỗi thống nhất.
Bảo mật: bcrypt salt tối thiểu 10; JWT có thời hạn; không commit thông tin bí mật; có file .env.example.
Git: Conventional Commits (feat, fix, refactor...), không bulk dump toàn bộ source trong một commit.
5. Thang điểm (10 điểm)
Hạng mục	Điểm	Mức Intern	Nâng cao
Backend & CSDL	3.0	ERD hợp lý (0.75); REST API CRUD & Auth (1.25); xử lý trùng lặp và sức chứa (1.0)	Transaction chống Race Condition; Input Validation; xử lý Date đúng yêu cầu
Frontend & UI/UX	2.5	Responsive (1.0); gọi API danh sách & chi tiết (1.0); Login/Logout (0.5)	Đầy đủ Loading/Empty/Disabled; Toast; Code splitting
Phân quyền & Bảo mật	1.5	Tách biệt Admin/Student (0.75); Protected Routes & JWT Middleware (0.75)	Bcrypt salt >= 10; RBAC; bảo mật .env
Kiểm thử Postman	1.5	Postman Collection đầy đủ luồng (0.75); ảnh test CRUD và mã lỗi (0.75)	Unit/Integration Test bằng Jest, Vitest hoặc Supertest (+0.5 bonus)
Git & Clean Code	1.5	Cấu trúc source rõ ràng (0.75); README chuyên nghiệp (0.75)	Conventional Commits; .env.example; không bulk dump source
6. Kiểm thử API & Postman

Bắt buộc export Postman Collection gồm các API chính: đăng ký, đăng nhập, quản lý khóa học, ghi danh. Đặt trong thư mục /docs. Test cả trường hợp thành công và các lỗi quan trọng, kèm ảnh kết quả thể hiện rõ request và response. Khuyến khích Unit Test / Integration Test cho nghiệp vụ quan trọng.

7. Git & Clean Code

Source tổ chức rõ ràng, dễ đọc, dễ bảo trì. README hướng dẫn cài đặt, cấu hình Database, chạy Frontend, Backend và tài khoản Demo. Dùng Git trong quá trình phát triển, không dồn vào một commit, không commit secret.

8. Cấu trúc bài nộp

Tối thiểu: Frontend, Backend và thư mục /docs chứa ERD, Postman Collection, ảnh kiểm thử. Gửi GitHub Repository + link Demo hoặc Video thao tác (nếu có), kèm tài khoản Demo cho cả Student và Admin.

Nộp bài trên Cổng nộp bài định danh trong thời hạn quy định.