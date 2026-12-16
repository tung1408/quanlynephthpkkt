import React, { useState, useMemo, useEffect, useRef } from "react";
import * as XLSX from "xlsx";
import { Html5Qrcode } from "html5-qrcode";
import NenepApp from "./NenepApp";
import {
  ShieldCheck,
  ClipboardCheck,
  AlertTriangle,
  Bell,
  Download,
  QrCode,
  ScanFace,
  CheckCircle2,
  XCircle,
  Trash2,
  Send,
  Search,
  Award,
  UserCheck,
  PlusCircle,
  Lock,
  LogOut,
  Smartphone,
  Camera,
  Upload,
  Edit,
} from "lucide-react";
import {
  ADMIN_ACCOUNT,
  ROLES,
  INITIAL_VIOLATION_TYPES,
  INITIAL_STUDENTS,
  INITIAL_LOGS,
  INITIAL_NOTIFICATIONS,
} from "./data/mockData";

const loadStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

function LegacyApp() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    () => sessionStorage.getItem("ql_nenep_auth") === "true"
  );
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");

  const [role, setRole] = useState("admin");
  const [gvcnClass, setGvcnClass] = useState("11A6");
  const [parentStudentCode, setParentStudentCode] = useState("HS001");

  const [students, setStudents] = useState(() =>
    loadStorage("ql_nenep_students", INITIAL_STUDENTS)
  );
  const [violationTypes, setViolationTypes] = useState(() =>
    loadStorage("ql_nenep_violations", INITIAL_VIOLATION_TYPES)
  );
  const [logs, setLogs] = useState(() =>
    loadStorage("ql_nenep_logs", INITIAL_LOGS)
  );
  const [notifications, setNotifications] = useState(() =>
    loadStorage("ql_nenep_notifications", INITIAL_NOTIFICATIONS)
  );

  useEffect(() => {
    try {
      localStorage.setItem("ql_nenep_students", JSON.stringify(students));
      localStorage.setItem("ql_nenep_violations", JSON.stringify(violationTypes));
      localStorage.setItem("ql_nenep_logs", JSON.stringify(logs));
      localStorage.setItem(
        "ql_nenep_notifications",
        JSON.stringify(notifications)
      );
    } catch {}
  }, [students, violationTypes, logs, notifications]);

  const [selectedStudentCode, setSelectedStudentCode] = useState("HS001");
  const [selectedErrorIds, setSelectedErrorIds] = useState([]);
  const [note, setNote] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [scanMode, setScanMode] = useState("manual");

  const [cameraError, setCameraError] = useState("");
  const [faceSnapshot, setFaceSnapshot] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const qrScannerRef = useRef(null);

  const [notifTitle, setNotifTitle] = useState("");
  const [notifContent, setNotifContent] = useState("");
  const [notifTarget, setNotifTarget] = useState("ALL");

  const [newErrorName, setNewErrorName] = useState("");
  const [newErrorPoints, setNewErrorPoints] = useState(-2);
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const stopAllCameras = async () => {
    if (qrScannerRef.current) {
      try {
        if (qrScannerRef.current.isScanning) {
          await qrScannerRef.current.stop();
        }
        await qrScannerRef.current.clear();
      } catch {}
      qrScannerRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    setCameraError("");
    let cancelled = false;

    const startCameraForMode = async () => {
      await stopAllCameras();
      if (cancelled) return;

      if (scanMode === "qr") {
        try {
          const scanner = new Html5Qrcode("qr-reader-box");
          qrScannerRef.current = scanner;

          await scanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 220, height: 220 } },
            async (decodedText) => {
              const code = decodedText.trim().toUpperCase();
              const matched = students.find(
                (s) => s.code.toUpperCase() === code
              );
              if (matched) {
                setSelectedStudentCode(matched.code);
                showToast(`Đã quét QR: ${matched.code} - ${matched.name}`);
                await stopAllCameras();
                setScanMode("manual");
              } else {
                showToast(`Mã QR "${code}" chưa khớp học sinh nào`);
              }
            },
            () => {}
          );
        } catch {
          if (!cancelled) {
            setCameraError(
              "Không mở được camera quét QR. Hãy cấp quyền Camera hoặc mở qua HTTPS / localhost."
            );
          }
        }
      }

      if (scanMode === "face") {
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setCameraError("Trình duyệt không hỗ trợ mở camera trực tiếp.");
            return;
          }

          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user" },
            audio: false,
          });

          if (cancelled) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }

          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch {
          if (!cancelled) {
            setCameraError(
              "Không mở được camera trước. Hãy cấp quyền Camera và kiểm tra kết nối HTTPS."
            );
          }
        }
      }
    };

    startCameraForMode();

    return () => {
      cancelled = true;
      stopAllCameras();
    };
  }, [scanMode, students]);

  const handleCaptureFace = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageDataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setFaceSnapshot(imageDataUrl);

    const currentStudent = students.find(
      (s) => s.code === selectedStudentCode
    );
    if (currentStudent) {
      setNote((prev) =>
        prev
          ? prev
          : `Đã chụp ảnh xác nhận khuôn mặt HS ${currentStudent.code}`
      );
      showToast(`Đã chụp ảnh khuôn mặt cho ${currentStudent.name}`);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (
      loginUser.trim() === ADMIN_ACCOUNT.username &&
      loginPass === ADMIN_ACCOUNT.password
    ) {
      setIsAuthenticated(true);
      sessionStorage.setItem("ql_nenep_auth", "true");
      setLoginError("");
      setLoginPass("");
      showToast("Đăng nhập Admin thành công!");
    } else {
      setLoginError(
        "Sai tài khoản hoặc mật khẩu Admin (mặc định: admin / 123456)."
      );
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("ql_nenep_auth");
    showToast("Đã đăng xuất tài khoản Admin.");
  };

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesCode = student.code
        .toUpperCase()
        .includes(searchQuery.toUpperCase());
      const matchesClass =
        classFilter === "ALL" || student.class === classFilter;
      return matchesCode && matchesClass;
    });
  }, [searchQuery, classFilter, students]);

  const handleDownloadTemplate = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([]);
    XLSX.utils.book_append_sheet(wb, ws, "Template");

    const fileName = "template_import_students.xlsx";
    XLSX.writeFile(wb, fileName);
    showToast(`Đã tải xuống mẫu import học sinh: ${fileName}`);
  };

  const handleImportStudents = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target.result;
      const wb = XLSX.read(bstr, { type: "binary" });

      const sheetName = wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];

      const importedStudents = XLSX.utils.sheet_to_json(ws);
      setStudents((prev) => [...prev, ...importedStudents]);
      showToast(`Đã nhập ${importedStudents.length} học sinh từ file.`);
    };
    reader.readAsBinaryString(file);
  };

  const handleExportStudents = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(students);
    XLSX.utils.book_append_sheet(wb, ws, "Danh sách học sinh");

    const fileName = "danh_sach_hoc_sinh.xlsx";
    XLSX.writeFile(wb, fileName);
    showToast(`Đã xuất danh sách học sinh ra file: ${fileName}`);
  };

  const handleAddViolationType = () => {
    if (!newErrorName.trim() || newErrorPoints < 0) return;

    setViolationTypes((prev) => [
      ...prev,
      {
        id: prev.length + 1,
        name: newErrorName.trim(),
        points: newErrorPoints,
      },
    ]);
    setNewErrorName("");
    setNewErrorPoints(-2);
    showToast("Đã thêm hình thức vi phạm mới.");
  };

  const handleDeleteViolation = (id) => {
    setViolationTypes((prev) => prev.filter((v) => v.id !== id));
    showToast("Đã xóa hình thức vi phạm.");
  };

  const handleSaveNote = () => {
    const studentIndex = students.findIndex(
      (s) => s.code === selectedStudentCode
    );
    if (studentIndex === -1) return;

    const updatedStudent = {
      ...students[studentIndex],
      note: note.trim(),
    };

    setStudents((prev) =>
      prev.map((s, idx) => (idx === studentIndex ? updatedStudent : s))
    );
    setNote("");
    showToast("Đã lưu ghi chú cho học sinh.");
  };

  const handleSendNotification = () => {
    if (!notifTitle.trim() || !notifContent.trim()) return;

    const newNotification = {
      id: notifications.length + 1,
      title: notifTitle.trim(),
      content: notifContent.trim(),
      target: notifTarget,
      date: new Date().toISOString(),
    };

    setNotifications((prev) => [...prev, newNotification]);
    setNotifTitle("");
    setNotifContent("");
    showToast("Đã gửi thông báo mới.");
  };

  const handleDeleteNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    showToast("Đã xóa thông báo.");
  };

  const handleTest = () => {
    showToast("Chức năng này đang được phát triển.");
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="mb-4">
          <h1 className="text-3xl font-bold text-center text-gray-800">
            Phần mềm quản lý vi phạm học sinh
          </h1>
          <p className="text-sm text-slate-500">Đăng nhập quản trị hệ thống</p>
        </div>

        {isAuthenticated ? (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Xin chào, Admin
              </h2>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600 text-white rounded-md shadow-md hover:bg-red-700 transition-all"
              >
                <LogOut className="w-5 h-5 mr-2 inline-block" />
                Đăng xuất
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="bg-white rounded-lg shadow-md p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  Quản lý học sinh
                </h3>
                <div className="flex flex-col md:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="Tìm kiếm học sinh theo mã hoặc tên..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="ALL">Tất cả các lớp</option>
                    <option value="11A1">11A1</option>
                    <option value="11A2">11A2</option>
                    <option value="11A3">11A3</option>
                    <option value="11A4">11A4</option>
                    <option value="11A5">11A5</option>
                    <option value="11A6">11A6</option>
                  </select>
                  <button
                    onClick={handleDownloadTemplate}
                    className="px-4 py-2 bg-green-600 text-white rounded-md shadow-md hover:bg-green-700 transition-all"
                  >
                    <Download className="w-5 h-5 mr-2 inline-block" />
                    Tải xuống mẫu
                  </button>
                  <label className="relative inline-block">
                    <span className="sr-only">Chọn file để nhập học sinh</span>
                    <input
                      type="file"
                      accept=".xlsx, .xls, .csv"
                      onChange={handleImportStudents}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-md shadow-md hover:bg-blue-700 transition-all">
                      <Upload className="w-5 h-5 mr-2 inline-block" />
                      Nhập học sinh
                    </button>
                  </label>
                </div>

                <div className="mt-4">
                  <button
                    onClick={handleExportStudents}
                    className="px-4 py-2 bg-yellow-600 text-white rounded-md shadow-md hover:bg-yellow-700 transition-all"
                  >
                    <Download className="w-5 h-5 mr-2 inline-block" />
                    Xuất danh sách
                  </button>
                </div>

                <div className="mt-4">
                  <h4 className="text-md font-semibold text-gray-800 mb-2">
                    Danh sách học sinh
                  </h4>
                  <ul className="bg-white rounded-lg shadow-md divide-y divide-gray-200">
                    {filteredStudents.length === 0 ? (
                      <li className="px-4 py-2 text-center text-gray-500">
                        Chưa có học sinh nào trong danh sách.
                      </li>
                    ) : (
                      filteredStudents.map((student) => (
                        <li
                          key={student.code}
                          className="px-4 py-2 flex justify-between items-center"
                        >
                          <div>
                            <span className="font-semibold text-gray-800">
                              {student.code}
                            </span>{" "}
                            -{" "}
                            <span className="text-gray-600">{student.name}</span>
                          </div>
                          <div>
                            <button
                              onClick={() => setSelectedStudentCode(student.code)}
                              className="px-3 py-1 bg-blue-600 text-white rounded-md shadow-md hover:bg-blue-700 transition-all"
                            >
                              Xem chi tiết
                            </button>
                          </div>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-4">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  Quản lý vi phạm
                </h3>

                <div className="flex flex-col md:flex-row gap-2 mb-4">
                  <input
                    type="text"
                    placeholder="Tên hình thức vi phạm..."
                    value={newErrorName}
                    onChange={(e) => setNewErrorName(e.target.value)}
                    className="flex-1 px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <input
                    type="number"
                    placeholder="Số điểm trừ..."
                    value={newErrorPoints < 0 ? "" : newErrorPoints}
                    onChange={(e) => setNewErrorPoints(Number(e.target.value))}
                    className="w-32 px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <button
                    onClick={handleAddViolationType}
                    className="px-4 py-2 bg-green-600 text-white rounded-md shadow-md hover:bg-green-700 transition-all"
                  >
                    <PlusCircle className="w-5 h-5 mr-2 inline-block" />
                    Thêm vi phạm
                  </button>
                </div>

                <div>
                  <h4 className="text-md font-semibold text-gray-800 mb-2">
                    Danh sách hình thức vi phạm
                  </h4>
                  <ul className="bg-white rounded-lg shadow-md divide-y divide-gray-200">
                    {violationTypes.length === 0 ? (
                      <li className="px-4 py-2 text-center text-gray-500">
                        Chưa có hình thức vi phạm nào.
                      </li>
                    ) : (
                      violationTypes.map((violation) => (
                        <li
                          key={violation.id}
                          className="px-4 py-2 flex justify-between items-center"
                        >
                          <div>
                            <span className="font-semibold text-gray-800">
                              {violation.name}
                            </span>{" "}
                            -{" "}
                            <span className="text-gray-600">
                              {violation.points} điểm
                            </span>
                          </div>
                          <div>
                            <button
                              onClick={() => handleDeleteViolation(violation.id)}
                              className="px-3 py-1 bg-red-600 text-white rounded-md shadow-md hover:bg-red-700 transition-all"
                            >
                              <Trash2 className="w-5 h-5 mr-2 inline-block" />
                              Xóa
                            </button>
                          </div>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-4 mb-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                Ghi chú và thông báo
              </h3>

              <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ghi chú cho học sinh
                  </label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                    rows="3"
                    placeholder="Nhập ghi chú cho học sinh..."
                  ></textarea>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Thông báo đến phụ huynh
                  </label>
                  <input
                    type="text"
                    placeholder="Tiêu đề thông báo..."
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <textarea
                    value={notifContent}
                    onChange={(e) => setNotifContent(e.target.value)}
                    className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 mt-2"
                    rows="3"
                    placeholder="Nội dung thông báo..."
                  ></textarea>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={handleSaveNote}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md shadow-md hover:bg-blue-700 transition-all"
                >
                  Lưu ghi chú
                </button>
                <button
                  onClick={handleSendNotification}
                  className="px-4 py-2 bg-green-600 text-white rounded-md shadow-md hover:bg-green-700 transition-all"
                >
                  Gửi thông báo
                </button>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-4">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">
                Quản lý tài khoản
              </h3>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tài khoản Admin
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ADMIN_ACCOUNT.username}
                      readOnly
                      className="flex-1 px-4 py-2 border rounded-md bg-gray-100 cursor-not-allowed"
                    />
                    <button className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md shadow-md hover:bg-gray-400 transition-all">
                      <Edit className="w-5 h-5 mr-2 inline-block" />
                      Sửa
                    </button>
                  </div>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mật khẩu Admin
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={ADMIN_ACCOUNT.password}
                      readOnly
                      className="flex-1 px-4 py-2 border rounded-md bg-gray-100 cursor-not-allowed"
                    />
                    <button className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md shadow-md hover:bg-gray-400 transition-all">
                      <Edit className="w-5 h-5 mr-2 inline-block" />
                      Sửa
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500">
                © 2023 Phần mềm quản lý vi phạm học sinh. Bản quyền thuộc về
                trường THPT ABC.
              </p>
            </div>
          </div>
        ) : (
          <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-8">
            <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">
              Đăng nhập vào hệ thống
            </h2>
            {loginError && (
              <p className="text-red-500 text-sm text-center mb-4">
                {loginError}
              </p>
            )}
            <form onSubmit={handleLogin}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tài khoản
                </label>
                <input
                  type="text"
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="admin"
                />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mật khẩu
                </label>
                <input
                  type="password"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="********"
                />
              </div>
              <button
                type="submit"
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md shadow-md hover:bg-blue-700 transition-all"
              >
                Đăng nhập
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return <NenepApp />;
}