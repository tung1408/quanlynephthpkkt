export const ADMIN_ACCOUNT = { username: "admin", password: "123456" };

export const ROLES = [
  { id: "admin", label: "1. Admin", desc: "Toàn quyền quản trị hệ thống" },
  { id: "bgh", label: "2. Ban Giám hiệu", desc: "Xem toàn trường, điểm danh, thi đua, gửi nhắc nhở, xuất Excel" },
  { id: "giam_thi", label: "3. Giám thị", desc: "Quét QR/khuôn mặt, duyệt/hủy lỗi, đăng ký khuôn mặt, điểm danh, thông báo, Excel" },
  { id: "doan_thanh_nien", label: "4. Đoàn Thanh niên", desc: "Quét QR/khuôn mặt, ghi nhận lỗi, điểm danh khuôn mặt và theo dõi các ghi nhận chờ duyệt" },
  { id: "gvcn", label: "5. Giáo viên chủ nhiệm", desc: "Gắn với lớp phụ trách (VD: 11A6), xem lỗi/điểm danh/Excel lớp mình, xếp hạng thi đua, nhận thông báo" },
  { id: "phu_huynh", label: "6. Phụ huynh học sinh", desc: "Gắn với Mã HS của con (VD: HS001), xem sổ nề nếp, điểm danh, hộp thư thông báo" },
];

export const INITIAL_VIOLATION_TYPES = [
  { id: "v1", name: "Đi học muộn", points: -2 },
  { id: "v2", name: "Không đeo thẻ học sinh", points: -2 },
  { id: "v3", name: "Sai đồng phục / Không sơ vin", points: -2 },
  { id: "v4", name: "Nhuộm tóc / Sơn móng tay", points: -5 },
  { id: "v5", name: "Sử dụng điện thoại trong giờ", points: -5 },
];

export const INITIAL_STUDENTS = [
  { code: "HS001", name: "Nguyễn Minh Anh", className: "11A6", score: 100, faceRegistered: true, attendance: "Có mặt" },
  { code: "HS002", name: "Trần Gia Huy", className: "11A6", score: 98, faceRegistered: true, attendance: "Đi muộn" },
  { code: "HS003", name: "Lê Thuỳ Linh", className: "11A1", score: 95, faceRegistered: false, attendance: "Có mặt" },
  { code: "HS004", name: "Phạm Quốc Bảo", className: "12A2", score: 93, faceRegistered: true, attendance: "Vắng" },
];

export const INITIAL_LOGS = [
  {
    id: "L001",
    studentCode: "HS002",
    studentName: "Trần Gia Huy",
    className: "11A6",
    errors: [{ name: "Đi học muộn", points: -2 }],
    totalPoints: -2,
    note: "Vào cổng lúc 7h15",
    reporterRole: "doan_thanh_nien",
    reporterName: "Đoàn Thanh niên",
    status: "approved",
    createdAt: "2026-12-16 07:15",
  },
  {
    id: "L002",
    studentCode: "HS003",
    studentName: "Lê Thuỳ Linh",
    className: "11A1",
    errors: [{ name: "Sử dụng điện thoại trong giờ", points: -5 }],
    totalPoints: -5,
    note: "Dùng trong tiết Ngữ văn",
    reporterRole: "doan_thanh_nien",
    reporterName: "Đoàn Thanh niên",
    status: "pending",
    createdAt: "2026-12-16 08:40",
  },
];

export const INITIAL_NOTIFICATIONS = [
  {
    id: "N001",
    title: "Cập nhật vi phạm học sinh Trần Gia Huy (11A6)",
    content: "Học sinh bị trừ -2đ do Đi học muộn (Vào cổng lúc 7h15).",
    targetClass: "11A6",
    targetStudent: "HS002",
    sender: "Hệ thống / Giám thị",
    createdAt: "2026-12-16 07:20",
  },
];