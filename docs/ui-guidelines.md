UI Guidelines: PKS Course Portal

Đọc file này trước khi làm bất kỳ phần giao diện nào.

Bộ công cụ
Tailwind CSS + shadcn/ui cho component (Button, Card, Input, Select, Dialog, Table, Badge, Skeleton)
Icon: lucide-react
Toast: sonner (toast.success, toast.error). KHÔNG dùng alert().
Gọi API: một file src/lib/api.ts (axios) tự gắn Authorization: Bearer <token> và tự đăng xuất khi gặp 401.
Phong cách
Sạch, hiện đại, nhiều khoảng trắng. Nền trắng / xám rất nhạt (bg-slate-50).
Màu chính: xanh dương (blue-600), hover blue-700. Thành công: xanh lá; lỗi: đỏ; cảnh báo: cam.
Font mặc định của hệ thống (Tailwind font-sans). Tiêu đề trang text-2xl font-semibold.
Bo góc rounded-xl, đổ bóng nhẹ shadow-sm.
Ngôn ngữ giao diện: tiếng Việt.
Bố cục
Header cố định: logo "PKS Courses", link Khóa học, Khóa học của tôi (khi đã đăng nhập), Quản trị (chỉ Admin), nút Đăng nhập/Đăng xuất + tên người dùng.
Nội dung trong max-w-6xl mx-auto px-4.
Danh sách khóa học dạng lưới Card: 1 cột (mobile), 2 cột (md), 3 cột (lg).
Trang Admin: bảng (Table) trên desktop; trên mobile bảng cuộn ngang hoặc chuyển sang dạng Card.
Card khóa học phải có

Tên, danh mục (Badge), giảng viên, mô tả ngắn (tối đa 2 dòng), học phí (định dạng 1.500.000 ₫), đã đăng ký / sĩ số tối đa, Badge trạng thái: "Còn chỗ" (xanh) hoặc "Hết chỗ" (đỏ).

Trạng thái bắt buộc cho MỌI màn hình gọi API
Loading: Skeleton hoặc spinner, không để trang trắng.
Empty: icon + câu ngắn (vd: "Bạn chưa ghi danh khóa học nào") + nút hành động nếu hợp lý.
Error: thông báo lỗi dễ hiểu + nút "Thử lại".
Disabled: nút submit bị khóa và hiện spinner khi đang gửi; nút "Ghi danh" bị khóa khi hết chỗ hoặc đã ghi danh.
Form
Label rõ ràng, báo lỗi ngay dưới ô nhập (màu đỏ, chữ nhỏ).
Validate phía client (react-hook-form + zod), nhưng backend vẫn là nơi kiểm tra cuối cùng.
Xóa khóa học phải có hộp thoại xác nhận (Dialog), không dùng confirm().
Responsive
Kiểm tra ở 375px (điện thoại), 768px (tablet), 1280px (desktop).
Header trên mobile gom vào menu (Sheet/hamburger).
Hiệu năng
Code splitting: các trang dùng React.lazy + Suspense (đề có điểm nâng cao cho mục này).