# PLAN: PKS Course & Enrollment Portal

Kế hoạch chia nhỏ toàn bộ bài test thành từng bước. Mỗi lần chỉ làm **một bước**, test xong, commit, rồi đánh dấu `[x]`.

Tài liệu liên quan: [de-bai.md](de-bai.md) · [ui-guidelines.md](ui-guidelines.md) · [../CLAUDE.md](../CLAUDE.md)

---

## Quy ước chung (áp dụng cho mọi bước)

- **API prefix:** tất cả endpoint nằm dưới `/api` (vd: `POST /api/auth/login`).
- **Lỗi thống nhất:** `{ "success": false, "statusCode": 400, "message": "...", "errors": [...] }`
- **Thành công:** trả thẳng dữ liệu (object hoặc mảng), danh sách có thể kèm `meta` nếu phân trang.
- **Ngày tháng:** trả về dạng `YYYY-MM-DD` theo múi giờ `Asia/Ho_Chi_Minh`.
- **Không đọc / sửa / commit `.env`.** Biến môi trường mới thì thêm vào `.env.example` (giá trị giả).
- **Sau mỗi bước:** chạy `npm run build` + `npm run lint` (và `npm test` nếu có test) trong thư mục tương ứng.
- **Commit:** Conventional Commits, mỗi bước ít nhất 1 commit. Mình tự commit sau khi test đạt.

### Thiết kế dữ liệu dự kiến (để các bước sau bám theo)

| Bảng | Cột chính |
|---|---|
| `User` | id, fullName, email (unique), password (hash), role (`STUDENT` \| `ADMIN`), createdAt, updatedAt |
| `Course` | id, title, category, instructor, shortDescription, description, fee (Int, VND), capacity, enrolledCount (mặc định 0), isHidden (mặc định false), createdAt, updatedAt |
| `Enrollment` | id, userId → User, courseId → Course, status (`ACTIVE` \| `CANCELLED`), enrolledAt; **unique (userId, courseId)** |

### Danh sách API dự kiến

| Method | URL | Quyền | Mô tả |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Đăng ký Student |
| POST | `/api/auth/login` | Public | Đăng nhập, nhận JWT |
| GET | `/api/auth/me` | Đăng nhập | Thông tin người dùng hiện tại |
| GET | `/api/courses?search=&category=` | Public | Danh sách khóa học (chỉ khóa không ẩn) |
| GET | `/api/courses/categories` | Public | Danh sách danh mục để lọc |
| GET | `/api/courses/:id` | Public | Chi tiết khóa học |
| POST | `/api/courses/:id/enroll` | STUDENT | Ghi danh |
| GET | `/api/enrollments/me` | STUDENT | Khóa học của tôi |
| GET | `/api/admin/courses` | ADMIN | Tất cả khóa học (kể cả đã ẩn) |
| POST | `/api/admin/courses` | ADMIN | Tạo khóa học |
| PATCH | `/api/admin/courses/:id` | ADMIN | Sửa khóa học / ẩn-hiện / đổi capacity |
| DELETE | `/api/admin/courses/:id` | ADMIN | Xóa khóa học (chỉ khi chưa có ai ghi danh, nếu có thì yêu cầu ẩn) |
| GET | `/api/admin/courses/:id/enrollments` | ADMIN | Danh sách học viên của một khóa |

---

## PHẦN A: BACKEND (`backend/`)

### Giai đoạn A0: Nền tảng

- [ ] **A0.1 Cấu hình cơ bản cho NestJS**
  - **Mục tiêu:** app đọc được biến môi trường, có prefix `/api`, bật CORS cho frontend, bật `ValidationPipe` toàn cục (whitelist, forbidNonWhitelisted, transform).
  - **File:** `backend/src/main.ts` (sửa), `backend/src/app.module.ts` (sửa, thêm `ConfigModule`), `backend/.env.example` (tạo: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `FRONTEND_URL`), cài `@nestjs/config`, `class-validator`, `class-transformer`.
  - **Xong khi:** `npm run start:dev` chạy được, `GET /api` trả về phản hồi; build + lint không lỗi.
  - **Commit:** `chore(backend): add config module, global validation pipe and api prefix`

- [ ] **A0.2 Định dạng lỗi thống nhất + tiện ích ngày tháng**
  - **Mục tiêu:** mọi lỗi (validation, JSON hỏng, 404, 401, 403, 409, 500) đều trả đúng cấu trúc JSON chung, câu báo lỗi tiếng Việt; lỗi 500 không lộ chi tiết. Có hàm chuyển `Date` → `YYYY-MM-DD` theo `Asia/Ho_Chi_Minh`. (Lỗi Prisma được bổ sung ở A1.2.)
  - **File:** `backend/src/common/filters/http-exception.filter.ts`, `backend/src/common/validation/validation-exception.factory.ts`, `backend/src/common/interfaces/api-error.interface.ts`, `backend/src/common/utils/date.util.ts` + các file `*.spec.ts` tương ứng (tạo), `backend/src/app.setup.ts` (sửa: đăng ký filter, gắn `exceptionFactory` vào ValidationPipe), `backend/test/app.e2e-spec.ts` (sửa).
  - **Xong khi:** gửi body sai → nhận `{ success:false, statusCode:400, message, errors:[{ field, message }] }`; gọi URL không tồn tại → 404 cùng cấu trúc; test qua.
  - **Commit:** `feat(backend): add global exception filter and date formatting util`

### Giai đoạn A1: Database

- [ ] **A1.1 Cài Prisma + viết schema**
  - **Mục tiêu:** tạo 3 bảng `users`, `courses`, `enrollments` (snake_case trong DB) và 2 enum `Role`, `EnrollmentStatus` theo bảng thiết kế ở trên, khóa ngoại `Restrict`, thêm CHECK constraint (`capacity > 0`, `fee >= 0`, `0 <= enrolled_count <= capacity`), migrate lên Neon. Dùng Prisma 7.10.1 (`prisma.config.ts`, generator `prisma-client`, code sinh ra ở `src/generated/prisma` không commit).
  - **File:** `backend/prisma/schema.prisma`, `backend/prisma.config.ts` (tạo), `backend/prisma/migrations/*` (sinh ra + thêm CHECK thủ công), `backend/package.json` (Prisma 7.10.1, `@prisma/adapter-pg`, `pg`, `dotenv`, script `prisma:*`, `postinstall`), `backend/.oxlintrc.json`, `.gitignore`.
  - **Xong khi:** `npm run prisma:migrate` chạy thành công; `npm run prisma:studio` thấy 3 bảng; có unique `(user_id, course_id)` và các CHECK constraint.
  - **Commit:** `feat(db): add prisma schema for users, courses and enrollments`

- [ ] **A1.2 PrismaModule dùng chung**
  - **Mục tiêu:** có `PrismaService` để các module khác inject, tự kết nối / ngắt kết nối. Bổ sung vào exception filter: lỗi Prisma `P2002` (trùng unique) → 409, `P2025` (không tìm thấy bản ghi) → 404, `P2003` (vi phạm khóa ngoại, vd xóa khóa học còn người ghi danh) → 409, và **lỗi vi phạm CHECK constraint** (Postgres mã `23514`) → 400/409 với câu tiếng Việt theo tên ràng buộc (vd `courses_enrolled_count_within_capacity_check` → 409 "Khóa học đã hết chỗ" / "Sĩ số không được thấp hơn số học viên đã ghi danh"). **Không để lỗi Prisma nào thành 500.** Tất cả đúng cấu trúc lỗi chung.
  - **File:** `backend/src/prisma/prisma.module.ts`, `backend/src/prisma/prisma.service.ts` (tạo), `backend/src/app.module.ts`, `backend/src/common/filters/http-exception.filter.ts` (+ spec) (sửa).
  - **Xong khi:** app khởi động không lỗi kết nối DB; lỗi Prisma được trả đúng cấu trúc; build + lint + test qua.
  - **Commit:** `feat(db): add global prisma module`

### Giai đoạn A2: Xác thực (Auth)

- [ ] **A2.1 Users module**
  - **Mục tiêu:** `UsersService` có `findByEmail`, `findById`, `create`; không bao giờ trả `password` ra ngoài.
  - **File:** `backend/src/users/users.module.ts`, `users.service.ts` (tạo).
  - **Xong khi:** build + lint qua (module được dùng ở bước sau).
  - **Commit:** `feat(users): add users module and service`

- [ ] **A2.2 Đăng ký (`POST /api/auth/register`)**
  - **Mục tiêu:** validate DTO (fullName, email hợp lệ, password ≥ 6 ký tự), kiểm tra email trùng → 409, hash bằng bcrypt salt 10, luôn tạo role `STUDENT`.
  - **File:** `backend/src/auth/auth.module.ts`, `auth.controller.ts`, `auth.service.ts`, `auth/dto/register.dto.ts` (tạo), cài `bcrypt` (+ `@types/bcrypt`).
  - **Xong khi:** đăng ký thành công → 201 (không có password trong response); email trùng → 409; thiếu field → 400 đúng cấu trúc lỗi; trong DB password là chuỗi hash `$2b$10$...`.
  - **Commit:** `feat(auth): add student registration with bcrypt hashing`

- [ ] **A2.3 Đăng nhập + JWT (`POST /api/auth/login`, `GET /api/auth/me`)**
  - **Mục tiêu:** đăng nhập đúng → trả `accessToken` (có hạn, vd `1d`) + thông tin user; sai → 401 "Email hoặc mật khẩu không đúng". Có `JwtAuthGuard` và decorator `@CurrentUser()`.
  - **File:** `auth/dto/login.dto.ts`, `auth/strategies/jwt.strategy.ts`, `auth/guards/jwt-auth.guard.ts`, `common/decorators/current-user.decorator.ts` (tạo), `auth.module.ts`, `auth.controller.ts`, `auth.service.ts` (sửa), cài `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`.
  - **Xong khi:** login đúng → 200 có token; sai mật khẩu → 401; `GET /api/auth/me` không token → 401, có token → 200; token hết hạn → 401.
  - **Commit:** `feat(auth): add login with jwt and current user endpoint`

### Giai đoạn A3: Phân quyền

- [ ] **A3.1 Role Guard (RBAC)**
  - **Mục tiêu:** decorator `@Roles('ADMIN')` + `RolesGuard`; Student gọi API admin → 403.
  - **File:** `backend/src/common/decorators/roles.decorator.ts`, `backend/src/common/guards/roles.guard.ts` (tạo).
  - **Xong khi:** gắn thử lên một route admin: không token → 401, token Student → 403, token Admin → 200.
  - **Commit:** `feat(auth): add role-based access guard`

### Giai đoạn A4: Khóa học (Courses)

- [ ] **A4.1 API công khai cho khóa học**
  - **Mục tiêu:** `GET /api/courses` (tìm theo tên không phân biệt hoa thường, lọc theo danh mục, chỉ khóa `isHidden=false`, mỗi khóa có thêm `isFull`), `GET /api/courses/categories`, `GET /api/courses/:id` (khóa ẩn hoặc không tồn tại → 404).
  - **File:** `backend/src/courses/courses.module.ts`, `courses.controller.ts`, `courses.service.ts`, `courses/dto/query-course.dto.ts` (tạo), `app.module.ts` (sửa).
  - **Xong khi:** gọi 3 API trên đúng kết quả; id sai → 404 đúng cấu trúc lỗi; ngày trả về dạng `YYYY-MM-DD`.
  - **Commit:** `feat(courses): add public course listing, search and detail`

- [ ] **A4.2 API quản trị khóa học (CRUD + ẩn)**
  - **Mục tiêu:** `GET/POST/PATCH/DELETE /api/admin/courses` có `JwtAuthGuard + RolesGuard(ADMIN)`. Validate dữ liệu (title bắt buộc, fee ≥ 0, capacity ≥ 1...). **PATCH capacity < enrolledCount → 400.** DELETE khi khóa đã có người ghi danh → 409 kèm gợi ý dùng "ẩn" (`isHidden=true`).
  - **File:** `backend/src/courses/admin-courses.controller.ts`, `courses/dto/create-course.dto.ts`, `courses/dto/update-course.dto.ts` (tạo), `courses.service.ts`, `courses.module.ts` (sửa).
  - **Xong khi:** Admin tạo/sửa/ẩn/xóa được; Student gọi → 403; capacity thấp hơn số đã ghi danh → 400; dữ liệu sai → 400.
  - **Commit:** `feat(courses): add admin course management with capacity validation`

### Giai đoạn A5: Ghi danh (Enrollments)

- [ ] **A5.1 Ghi danh an toàn với race condition (`POST /api/courses/:id/enroll`)**
  - **Mục tiêu:** chỉ STUDENT. Trong `prisma.$transaction`:
    1. Kiểm tra khóa tồn tại và không bị ẩn → nếu không: 404.
    2. Kiểm tra đã ghi danh chưa → nếu rồi: 409 "Bạn đã ghi danh khóa học này".
    3. Atomic update: `updateMany({ where: { id, enrolledCount: { lt: capacity } }, data: { enrolledCount: { increment: 1 } } })` (so sánh với cột capacity bằng `prisma.course.fields.capacity`). Nếu `count === 0` → 409 "Khóa học đã hết chỗ".
    4. Tạo Enrollment. Nếu dính lỗi unique `P2002` (2 request trùng cùng lúc) → 409; transaction tự rollback nên `enrolledCount` không bị lệch.
  - **File:** `backend/src/enrollments/enrollments.module.ts`, `enrollments.controller.ts`, `enrollments.service.ts` (tạo), `app.module.ts` (sửa).
  - **Xong khi:** ghi danh lần 1 → 201; lần 2 → 409; khóa đầy → 409; Admin gọi → 403; không token → 401; `enrolledCount` luôn bằng số Enrollment ACTIVE.
  - **Commit:** `feat(enrollments): add course enrollment with atomic capacity check`

- [ ] **A5.2 Khóa học của tôi (`GET /api/enrollments/me`)**
  - **Mục tiêu:** trả danh sách khóa đã ghi danh của **chính user trong token** (không nhận userId từ client), gồm thông tin khóa, `enrolledAt` (YYYY-MM-DD), `status`.
  - **File:** `enrollments.controller.ts`, `enrollments.service.ts` (sửa).
  - **Xong khi:** 2 Student khác nhau chỉ thấy dữ liệu của mình; chưa ghi danh → mảng rỗng.
  - **Commit:** `feat(enrollments): add my enrollments endpoint`

- [ ] **A5.3 Danh sách ghi danh theo khóa cho Admin (`GET /api/admin/courses/:id/enrollments`)**
  - **Mục tiêu:** trả họ tên, email, tên khóa, thời gian đăng ký, trạng thái.
  - **File:** `enrollments/admin-enrollments.controller.ts` (tạo), `enrollments.service.ts`, `enrollments.module.ts` (sửa).
  - **Xong khi:** Admin xem được; khóa không tồn tại → 404; Student → 403.
  - **Commit:** `feat(enrollments): add admin enrollment list by course`

- [ ] **A5.4 (Tùy chọn) Hủy ghi danh**
  - **Mục tiêu:** `PATCH /api/enrollments/:id/cancel`: chỉ chủ sở hữu; đổi status `CANCELLED` và giảm `enrolledCount` trong cùng transaction. Chỉ làm nếu còn thời gian.
  - **File:** `enrollments.controller.ts`, `enrollments.service.ts` (sửa).
  - **Xong khi:** hủy xong `enrolledCount` giảm 1; hủy enrollment của người khác → 403/404.
  - **Commit:** `feat(enrollments): allow students to cancel enrollment`

### Giai đoạn A6: Dữ liệu mẫu

- [ ] **A6.1 Seed dữ liệu demo**
  - **Mục tiêu:** tạo 1 Admin, 2 Student (tài khoản demo cố định), ~8 khóa học thuộc nhiều danh mục (Co-op IT, MOS, Web, ERP...), trong đó có 1 khóa gần đầy và 1 khóa đã đầy, vài Enrollment mẫu với `enrolledCount` khớp. Seed chạy lại nhiều lần không bị lỗi (dùng `upsert` hoặc xóa trước).
  - **File:** `backend/prisma/seed.ts` (tạo), `backend/package.json` (thêm cấu hình `prisma.seed` + script `db:seed`).
  - **Xong khi:** `npm run db:seed` chạy được 2 lần liên tiếp không lỗi; đăng nhập được bằng tài khoản demo.
  - **Commit:** `chore(db): add seed script with demo accounts and courses`

---

## PHẦN B: FRONTEND (`frontend/`)

> Bắt buộc đọc lại [ui-guidelines.md](ui-guidelines.md) trước mỗi bước.

### Giai đoạn B0: Nền tảng

- [ ] **B0.1 Cài Tailwind + shadcn/ui + thư viện cần thiết**
  - **Mục tiêu:** cài Tailwind CSS, khởi tạo shadcn/ui (Button, Card, Input, Label, Select, Dialog, Table, Badge, Skeleton, Sheet, Textarea), `react-router-dom`, `axios`, `sonner`, `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`. Cấu hình alias `@/` → `src/`. Xóa code mẫu của Vite.
  - **File:** `frontend/vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `src/index.css` (sửa), `components.json`, `src/lib/utils.ts`, `src/components/ui/*` (tạo), `src/App.css` (xóa), `frontend/.env.example` (tạo: `VITE_API_URL`).
  - **Xong khi:** trang hiển thị một Button shadcn có style đúng; `npm run build` + `npm run lint` qua.
  - **Commit:** `chore(frontend): set up tailwind, shadcn/ui and core libraries`

- [ ] **B0.2 API client + kiểu dữ liệu + tiện ích định dạng**
  - **Mục tiêu:** `src/lib/api.ts` (axios, baseURL từ `VITE_API_URL`, tự gắn `Authorization: Bearer`, gặp 401 thì xóa token và về `/login`), hàm lấy message lỗi từ response chuẩn, hàm định dạng tiền `1.500.000 ₫`.
  - **File:** `src/lib/api.ts`, `src/lib/format.ts`, `src/types/index.ts` (User, Course, Enrollment, ApiError) (tạo).
  - **Xong khi:** build + lint qua.
  - **Commit:** `feat(frontend): add axios api client and shared types`

- [ ] **B0.3 AuthContext (trạng thái đăng nhập)**
  - **Mục tiêu:** lưu token vào `localStorage`, khi tải trang gọi `/auth/me` để khôi phục user; cung cấp `login`, `register`, `logout`, `user`, `isLoading`.
  - **File:** `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts` (tạo), `src/main.tsx` (sửa: bọc Provider + `<Toaster />`).
  - **Xong khi:** build + lint qua (dùng thật ở bước B1).
  - **Commit:** `feat(frontend): add auth context with persisted login`

- [ ] **B0.4 Router, Layout, Header, Protected Route, code splitting**
  - **Mục tiêu:** Header cố định theo guideline (menu hamburger/Sheet trên mobile); `ProtectedRoute` (chưa login → `/login`, lưu lại trang cũ để quay về), `AdminRoute` (Student → về trang chủ + toast); mọi trang dùng `React.lazy` + `Suspense`; trang 404.
  - **File:** `src/App.tsx` (sửa), `src/components/layout/Header.tsx`, `src/components/layout/MainLayout.tsx`, `src/components/routes/ProtectedRoute.tsx`, `src/components/routes/AdminRoute.tsx`, `src/components/common/PageLoader.tsx`, `src/pages/NotFoundPage.tsx` + các trang rỗng tạm thời (tạo).
  - **Xong khi:** chuyển trang được; vào `/my-courses` khi chưa login bị đưa về `/login`; build tách nhiều file chunk.
  - **Commit:** `feat(frontend): add routing, layout and protected routes`

- [ ] **B0.5 Component trạng thái dùng chung**
  - **Mục tiêu:** `EmptyState` (icon + câu + nút), `ErrorState` (thông báo + nút "Thử lại"), `LoadingButton` (disabled + spinner), Skeleton cho Card.
  - **File:** `src/components/common/EmptyState.tsx`, `ErrorState.tsx`, `LoadingButton.tsx`, `src/components/courses/CourseCardSkeleton.tsx` (tạo).
  - **Xong khi:** build + lint qua.
  - **Commit:** `feat(frontend): add shared loading, empty and error components`

### Giai đoạn B1: Auth UI

- [ ] **B1.1 Trang Đăng ký và Đăng nhập**
  - **Mục tiêu:** form react-hook-form + zod, báo lỗi dưới ô nhập, nút submit disabled + spinner khi gửi, toast thành công/thất bại (hiện message từ backend, vd "Email đã tồn tại"). Login xong quay lại trang trước đó. Đã login thì không vào được 2 trang này. Logout trên Header.
  - **File:** `src/pages/LoginPage.tsx`, `src/pages/RegisterPage.tsx` (tạo/sửa), `src/lib/validations.ts` (tạo), `Header.tsx` (sửa).
  - **Xong khi:** đăng ký → đăng nhập → F5 vẫn còn đăng nhập → đăng xuất về trạng thái khách.
  - **Commit:** `feat(frontend): add login and register pages`

### Giai đoạn B2: Phân hệ Student

- [ ] **B2.1 Trang chủ: danh sách khóa học**
  - **Mục tiêu:** lưới Card (1/2/3 cột) đủ thông tin theo guideline; ô tìm kiếm (debounce ~400ms) + Select danh mục, đồng bộ lên URL query; đủ Loading (Skeleton) / Empty ("Không tìm thấy khóa học") / Error (nút Thử lại).
  - **File:** `src/pages/HomePage.tsx`, `src/components/courses/CourseCard.tsx`, `src/components/courses/CourseFilters.tsx`, `src/hooks/useDebounce.ts` (tạo).
  - **Xong khi:** tìm và lọc đúng; tắt backend thì thấy Error State; Badge Còn chỗ/Hết chỗ đúng màu.
  - **Commit:** `feat(frontend): add course listing with search and category filter`

- [ ] **B2.2 Trang chi tiết khóa học + Ghi danh**
  - **Mục tiêu:** hiển thị đầy đủ thông tin. Nút "Ghi danh": chưa login → chuyển `/login` (kèm quay lại); hết chỗ → disabled "Hết chỗ"; đã ghi danh → disabled "Đã ghi danh"; Admin → ẩn nút; đang gửi → spinner. Thành công → toast + cập nhật số lượng; lỗi 409 → toast message từ backend.
  - **File:** `src/pages/CourseDetailPage.tsx` (tạo).
  - **Xong khi:** ghi danh được; bấm lại bị chặn; id sai → hiện "Không tìm thấy khóa học".
  - **Commit:** `feat(frontend): add course detail page with enrollment`

- [ ] **B2.3 Trang Khóa học của tôi**
  - **Mục tiêu:** danh sách khóa đã ghi danh, ngày ghi danh (YYYY-MM-DD), Badge trạng thái; Empty State "Bạn chưa ghi danh khóa học nào" + nút "Xem khóa học"; Loading / Error.
  - **File:** `src/pages/MyCoursesPage.tsx` (tạo).
  - **Xong khi:** hiển thị đúng dữ liệu của user đang đăng nhập; đủ 3 trạng thái.
  - **Commit:** `feat(frontend): add my courses page`

### Giai đoạn B3: Phân hệ Admin

- [ ] **B3.1 Quản lý khóa học (danh sách + thêm/sửa)**
  - **Mục tiêu:** bảng khóa học (desktop) / Card hoặc cuộn ngang (mobile), có cột trạng thái Hiện/Ẩn; Dialog form thêm/sửa (zod: capacity ≥ 1, fee ≥ 0...), hiển thị lỗi backend (vd capacity < số đã ghi danh).
  - **File:** `src/pages/admin/AdminCoursesPage.tsx`, `src/components/admin/CourseFormDialog.tsx` (tạo).
  - **Xong khi:** tạo/sửa được và danh sách tự cập nhật; nhập sai báo lỗi dưới ô.
  - **Commit:** `feat(frontend): add admin course management page`

- [ ] **B3.2 Ẩn/hiện và xóa khóa học**
  - **Mục tiêu:** nút Ẩn/Hiện; nút Xóa mở Dialog xác nhận (không dùng `confirm()`); nút trong Dialog disabled khi đang gửi; lỗi 409 → toast gợi ý dùng Ẩn.
  - **File:** `src/components/admin/DeleteCourseDialog.tsx` (tạo), `AdminCoursesPage.tsx` (sửa).
  - **Xong khi:** ẩn khóa → không còn ở trang chủ; xóa khóa chưa có ai ghi danh thành công; xóa khóa có người ghi danh → toast lỗi.
  - **Commit:** `feat(frontend): add hide and delete actions for admin courses`

- [ ] **B3.3 Danh sách ghi danh theo khóa**
  - **Mục tiêu:** chọn khóa (Select hoặc từ nút trong bảng) → bảng học viên: họ tên, email, tên khóa, thời gian đăng ký, trạng thái; đủ Loading / Empty ("Chưa có học viên ghi danh") / Error.
  - **File:** `src/pages/admin/AdminEnrollmentsPage.tsx` (tạo), `App.tsx`, `Header.tsx` (sửa nếu cần link).
  - **Xong khi:** chọn khóa nào thấy đúng học viên khóa đó; Student vào `/admin/...` bị chặn.
  - **Commit:** `feat(frontend): add admin enrollment list page`

- [ ] **B3.4 Rà soát responsive & UX**
  - **Mục tiêu:** kiểm tra mọi trang ở 375px / 768px / 1280px; đảm bảo không còn `alert()`/`confirm()`; mọi nút submit đều disabled khi gửi.
  - **File:** sửa các trang/component còn lỗi giao diện.
  - **Xong khi:** đi hết checklist trên mà không thấy vỡ layout.
  - **Commit:** `style(frontend): polish responsive layout and ui states`

---

## PHẦN C: DOCS & TEST

- [ ] **C1 Unit test nghiệp vụ quan trọng (Vitest)**
  - **Mục tiêu:** test `EnrollmentsService` (đã ghi danh → 409, hết chỗ → 409, thành công), `CoursesService.update` (capacity < enrolledCount → 400), `AuthService` (email trùng, sai mật khẩu), `date.util` (đúng múi giờ VN). Mock PrismaService.
  - **File:** `backend/src/**/*.spec.ts` (tạo), xóa/sửa `app.controller.spec.ts` mẫu nếu không còn phù hợp.
  - **Xong khi:** `npm test` xanh hết.
  - **Commit:** `test(backend): add unit tests for enrollment, course and auth services`

- [ ] **C2 Integration test (Vitest + Supertest)**
  - **Mục tiêu:** chạy app thật với DB test: luồng register → login → enroll; 401/403; **test race condition**: khóa còn 1 chỗ, gửi ~10 request ghi danh song song từ 10 Student → đúng 1 thành công, `enrolledCount` = capacity.
  - **File:** `backend/test/*.e2e-spec.ts` (tạo/sửa), `backend/.env.example` (thêm `DATABASE_URL` cho DB test nếu cần, giá trị giả).
  - **Xong khi:** `npm run test:e2e` xanh.
  - **Commit:** `test(backend): add e2e tests for auth and concurrent enrollment`

- [ ] **C3 ERD**
  - **Mục tiêu:** sơ đồ quan hệ 3 bảng (Mermaid) + giải thích ngắn khóa chính, khóa ngoại, unique; xuất thêm ảnh PNG.
  - **File:** `docs/ERD.md`, `docs/erd.png` (tạo).
  - **Xong khi:** ERD khớp với `schema.prisma`.
  - **Commit:** `docs: add entity relationship diagram`

- [ ] **C4 Postman Collection**
  - **Mục tiêu:** collection chia thư mục Auth / Courses / Admin Courses / Enrollments; mỗi API có case thành công + lỗi (400, 401, 403, 404, 409); dùng biến `{{baseUrl}}`, `{{studentToken}}`, `{{adminToken}}` (script tự lưu token sau login); kèm environment.
  - **File:** `docs/postman/PKS-Course-Portal.postman_collection.json`, `docs/postman/PKS-Local.postman_environment.json` (tạo).
  - **Xong khi:** import vào Postman và "Run collection" chạy hết theo thứ tự đúng kỳ vọng.
  - **Commit:** `docs: add postman collection and environment`

- [ ] **C5 Ảnh kiểm thử**
  - **Mục tiêu:** chụp ảnh Postman thấy rõ request + response cho: đăng ký, đăng nhập, CRUD khóa học, ghi danh thành công, ghi danh trùng (409), hết chỗ (409), capacity sai (400), Student gọi API admin (403), không token (401); ảnh kết quả `npm test`. Có thể thêm ảnh giao diện desktop/mobile.
  - **File:** `docs/screenshots/*.png`, `docs/screenshots/README.md` (danh sách ảnh + mô tả).
  - **Xong khi:** đủ ảnh cho các case trên.
  - **Commit:** `docs: add api test screenshots`

- [ ] **C6 README chuyên nghiệp**
  - **Mục tiêu:** giới thiệu, công nghệ, tính năng, cấu trúc thư mục, hướng dẫn cài đặt (cấu hình DB Neon, migrate, seed, chạy backend & frontend), biến môi trường (trỏ tới `.env.example`), danh sách API, tài khoản demo Student + Admin, cách chạy test, giải thích cách chống race condition, link ERD / Postman / ảnh test / demo.
  - **File:** `README.md` ở gốc (tạo), `backend/README.md`, `frontend/README.md` (sửa ngắn gọn hoặc trỏ về README gốc).
  - **Xong khi:** người khác clone repo làm theo README là chạy được.
  - **Commit:** `docs: write project readme with setup guide and demo accounts`

- [ ] **C7 (Tùy chọn) Deploy demo**
  - **Mục tiêu:** deploy backend (Render/Railway) + frontend (Vercel/Netlify), cấu hình biến môi trường trên nền tảng, chạy seed trên DB production, cập nhật link demo vào README. Hoặc quay video thao tác thay thế.
  - **File:** có thể thêm `frontend/vercel.json` (rewrite SPA), `README.md` (sửa link).
  - **Xong khi:** mở link demo đăng nhập được bằng tài khoản demo.
  - **Commit:** `chore: add deployment config and demo link`

- [ ] **C8 Kiểm tra cuối trước khi nộp**
  - **Mục tiêu:** đối chiếu lại toàn bộ [de-bai.md](de-bai.md) và thang điểm; `git log` không có secret, không có commit dồn cục; `.env` không bị track; build + lint + test của cả 2 phần đều qua.
  - **File:** không bắt buộc; sửa lỗi nhỏ nếu phát hiện.
  - **Xong khi:** mọi checkbox trong file này đã được đánh dấu (trừ mục tùy chọn).
  - **Commit:** `chore: final cleanup before submission` (nếu có thay đổi)
