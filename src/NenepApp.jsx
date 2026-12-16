import React, { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Html5Qrcode } from "html5-qrcode";
import { AlertTriangle, BarChart3, CalendarDays, Camera, CheckCircle2, ClipboardCheck, Download, LogOut, PlusCircle, QrCode, ScanFace, Search, Send, ShieldCheck, Trash2, Trophy, Upload, UserCheck, XCircle } from "lucide-react";
import { ADMIN_ACCOUNT, ROLES, INITIAL_LOGS, INITIAL_NOTIFICATIONS, INITIAL_STUDENTS, INITIAL_VIOLATION_TYPES } from "./data/mockData";

const loadStorage = (key, fallback) => {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};

export default function NenepApp() {
  const [authenticated, setAuthenticated] = useState(() => sessionStorage.getItem("ql_nenep_auth") === "true");
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPass, setRegisterPass] = useState("");
  const [registerRole, setRegisterRole] = useState("gvcn");
  const [registerClass, setRegisterClass] = useState("11A6");
  const [registerStudentCode, setRegisterStudentCode] = useState("HS001");
  const [loginRole, setLoginRole] = useState("gvcn");
  const [accounts, setAccounts] = useState(() => loadStorage("ql_nenep_accounts", []));
  const [accountScope, setAccountScope] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("ql_nenep_scope") || "{}"); }
    catch { return {}; }
  });
  const [role, setRole] = useState(() => sessionStorage.getItem("ql_nenep_role") || "giam_thi");
  const [students, setStudents] = useState(() => loadStorage("ql_nenep_students", INITIAL_STUDENTS));
  const [violationTypes] = useState(() => loadStorage("ql_nenep_violations", INITIAL_VIOLATION_TYPES));
  const [logs, setLogs] = useState(() => loadStorage("ql_nenep_logs", INITIAL_LOGS));
  const [notifications] = useState(() => loadStorage("ql_nenep_notifications", INITIAL_NOTIFICATIONS));
  const [selectedCode, setSelectedCode] = useState("HS001");
  const [selectedErrors, setSelectedErrors] = useState([]);
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [classesList, setClassesList] = useState(() => loadStorage("ql_nenep_classes", ["11A1", "11A6", "12A2"]));
  const [newClassName, setNewClassName] = useState("");
  const [newStudentCode, setNewStudentCode] = useState("");
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentClass, setNewStudentClass] = useState("11A6");
  const [scanMode, setScanMode] = useState("manual");
  const [cameraError, setCameraError] = useState("");
  const [faceSnapshot, setFaceSnapshot] = useState("");
  const [toast, setToast] = useState("");
  const [summaryMode, setSummaryMode] = useState("week");
  const [summaryDate, setSummaryDate] = useState("2026-12-16");
  const [summaryClass, setSummaryClass] = useState("ALL");
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const qrRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("ql_nenep_students", JSON.stringify(students));
    localStorage.setItem("ql_nenep_logs", JSON.stringify(logs));
  }, [students, logs]);

  useEffect(() => {
    localStorage.setItem("ql_nenep_accounts", JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem("ql_nenep_classes", JSON.stringify(classesList));
  }, [classesList]);

  const showToast = (message) => {
    setToast(message);
    window.clearTimeout(window.__nenepToast);
    window.__nenepToast = window.setTimeout(() => setToast(""), 3000);
  };

  const stopCameras = async () => {
    if (qrRef.current) {
      try { if (qrRef.current.isScanning) await qrRef.current.stop(); await qrRef.current.clear(); } catch {}
      qrRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  useEffect(() => {
    let cancelled = false;
    setCameraError("");
    const start = async () => {
      await stopCameras();
      if (cancelled) return;
      if (scanMode === "qr") {
        try {
          const scanner = new Html5Qrcode("qr-reader-box");
          qrRef.current = scanner;
          await scanner.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: { width: 220, height: 220 } },
            async (text) => {
              const code = text.trim().toUpperCase();
              const student = students.find((item) => item.code.toUpperCase() === code);
              if (student) {
                setSelectedCode(student.code);
                showToast(`Đã quét QR: ${student.code} - ${student.name}`);
                await stopCameras();
                setScanMode("manual");
              } else showToast(`Mã QR "${code}" không khớp học sinh`);
            },
            () => {}
          );
        } catch { if (!cancelled) setCameraError("Không mở được camera quét QR. Hãy cấp quyền camera và dùng localhost/HTTPS."); }
      }
      if (scanMode === "face") {
        try {
          if (!navigator.mediaDevices?.getUserMedia) { setCameraError("Trình duyệt không hỗ trợ camera."); return; }
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
          if (cancelled) { stream.getTracks().forEach((track) => track.stop()); return; }
          streamRef.current = stream;
          if (videoRef.current) videoRef.current.srcObject = stream;
        } catch { if (!cancelled) setCameraError("Không mở được camera trước. Hãy cấp quyền camera."); }
      }
    };
    start();
    return () => { cancelled = true; stopCameras(); };
  }, [scanMode, students]);

  const captureFace = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) { showToast("Camera chưa sẵn sàng"); return; }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    setFaceSnapshot(canvas.toDataURL("image/jpeg", 0.8));
    showToast("Đã chụp ảnh khuôn mặt");
  };

  const now = () => {
    const d = new Date(); const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const visibleStudents = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return students.filter((student) => {
      if (role === "gvcn" && accountScope.className && student.className !== accountScope.className) return false;
      if (role === "phu_huynh" && accountScope.studentCode && student.code !== accountScope.studentCode) return false;
      return (classFilter === "ALL" || student.className === classFilter) &&
        (!keyword || student.name.toLowerCase().includes(keyword) || student.code.toLowerCase().includes(keyword));
    });
  }, [students, search, classFilter, role, accountScope]);

  const visibleLogs = useMemo(() => logs.filter((log) => {
    if (role === "gvcn" && accountScope.className && log.className !== accountScope.className) return false;
    if (role === "phu_huynh" && accountScope.studentCode && log.studentCode !== accountScope.studentCode) return false;
    return classFilter === "ALL" || log.className === classFilter;
  }), [logs, classFilter, role, accountScope]);

  const submitViolation = () => {
    if (!selectedErrors.length) { showToast("Vui lòng chọn vi phạm"); return; }
    const student = students.find((item) => item.code === selectedCode);
    if (!student) return;
    const errors = violationTypes.filter((item) => selectedErrors.includes(item.id));
    const totalPoints = errors.reduce((sum, item) => sum + item.points, 0);
    const status = role === "doan_thanh_nien" ? "pending" : "approved";
    setLogs((prev) => [{ id: `L${Date.now()}`, studentCode: student.code, studentName: student.name, className: student.className, errors, totalPoints, note: note.trim() || "Không có ghi chú", reporterName: role === "doan_thanh_nien" ? "Đoàn Thanh niên" : role === "giam_thi" ? "Giám thị" : "Cán bộ nhà trường", status, createdAt: now(), faceSnapshot }, ...prev]);
    if (status === "approved") setStudents((prev) => prev.map((item) => item.code === student.code ? { ...item, score: item.score + totalPoints } : item));
    setSelectedErrors([]); setNote(""); setFaceSnapshot("");
    showToast(status === "pending" ? "Đã gửi, chờ duyệt" : "Đã ghi nhận vi phạm");
  };

  const approve = (id) => {
    const log = logs.find((item) => item.id === id);
    setLogs((prev) => prev.map((item) => item.id === id ? { ...item, status: "approved" } : item));
    if (log && log.status !== "approved") setStudents((prev) => prev.map((item) => item.code === log.studentCode ? { ...item, score: item.score + log.totalPoints } : item));
    showToast("Đã duyệt ghi nhận");
  };

  const reject = (id) => { setLogs((prev) => prev.map((item) => item.id === id ? { ...item, status: "rejected" } : item)); showToast("Đã hủy ghi nhận"); };

  const exportExcel = () => {
    const rows = visibleLogs.map((log) => ({ "Mã HS": log.studentCode, "Họ tên": log.studentName, "Lớp": log.className, "Vi phạm": log.errors.map((item) => item.name).join(", "), "Điểm": log.totalPoints, "Ghi chú": log.note, "Trạng thái": log.status, "Thời gian": log.createdAt }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Nề nếp");
    XLSX.writeFile(wb, `so-ne-nep-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const downloadStudentTemplate = () => {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([
      { "Mã HS": "HS005", "Họ tên": "Nguyễn Văn A", "Lớp": "11A6", "Điểm": 100, "Điểm danh": "Có mặt", "Khuôn mặt": "Chưa đăng ký" },
    ]);
    ws["!cols"] = [{ wch: 12 }, { wch: 24 }, { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws, "Danh sách học sinh");
    XLSX.writeFile(wb, "mau-danh-sach-hoc-sinh.xlsx");
  };

  const exportStudents = () => {
    const rows = students.map((student) => ({
      "Mã HS": student.code,
      "Họ tên": student.name,
      "Lớp": student.className,
      "Điểm": student.score,
      "Điểm danh": student.attendance,
      "Khuôn mặt": student.faceRegistered ? "Đã đăng ký" : "Chưa đăng ký",
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [{ wch: 12 }, { wch: 24 }, { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, ws, "Danh sách học sinh");
    XLSX.writeFile(wb, `danh-sach-hoc-sinh-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const importStudents = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

      if (!rows.length) {
        showToast("File Excel không có dữ liệu");
        event.target.value = "";
        return;
      }

      const existingCodes = new Set(students.map((student) => student.code.toUpperCase()));
      const knownClasses = new Set(classesList);
      let added = 0;
      let updated = 0;

      const nextStudents = [...students];
      rows.forEach((row) => {
        const code = String(row["Mã HS"] ?? row["Ma HS"] ?? row["Mã"] ?? row.code ?? "").trim().toUpperCase();
        const name = String(row["Họ tên"] ?? row["Ho ten"] ?? row["Tên"] ?? row.name ?? "").trim();
        const className = String(row["Lớp"] ?? row["lop"] ?? row["Lop"] ?? row.className ?? "").trim().toUpperCase();
        if (!code || !name) return;

        if (className) knownClasses.add(className);
        const score = Number(row["Điểm"] ?? row["Diem"] ?? row.score ?? 100) || 100;
        const attendance = String(row["Điểm danh"] ?? row["Diem danh"] ?? row.attendance ?? "Có mặt").trim() || "Có mặt";
        const faceValue = String(row["Khuôn mặt"] ?? row["Khuon mat"] ?? row.faceRegistered ?? "").trim().toLowerCase();
        const faceRegistered = faceValue === "đã đăng ký" || faceValue === "da dang ky" || faceValue === "true" || faceValue === "1";

        const index = nextStudents.findIndex((student) => student.code.toUpperCase() === code);
        const importedStudent = {
          code,
          name,
          className: className || "Chưa phân lớp",
          score,
          attendance,
          faceRegistered,
        };

        if (index >= 0) {
          nextStudents[index] = { ...nextStudents[index], ...importedStudent };
          updated += 1;
        } else {
          nextStudents.push(importedStudent);
          existingCodes.add(code);
          added += 1;
        }
      });

      setStudents(nextStudents);
      setClassesList((prev) => [...new Set([...prev, ...knownClasses])]);
      showToast(`Đã nhập Excel: ${added} học sinh mới, ${updated} học sinh cập nhật`);
    } catch {
      showToast("Không thể đọc file Excel. Hãy kiểm tra định dạng file");
    }

    event.target.value = "";
  };

  const login = (event) => {
    event.preventDefault();
    if (loginUser.trim() === ADMIN_ACCOUNT.username && loginPass === ADMIN_ACCOUNT.password) {
      sessionStorage.setItem("ql_nenep_auth", "true");
      sessionStorage.setItem("ql_nenep_role", "admin");
      sessionStorage.setItem("ql_nenep_scope", "{}");
      setRole("admin");
      setAccountScope({});
      setAuthenticated(true);
      setLoginError("");
      showToast("Đăng nhập thành công");
      return;
    }

    const account = accounts.find(
      (item) => item.username === loginUser.trim() && item.password === loginPass
    );
    if (account) {
      const scope = account.role === "gvcn"
        ? { className: account.className }
        : account.role === "phu_huynh"
          ? { studentCode: account.studentCode }
          : {};
      sessionStorage.setItem("ql_nenep_auth", "true");
      sessionStorage.setItem("ql_nenep_role", account.role);
      sessionStorage.setItem("ql_nenep_scope", JSON.stringify(scope));
      setRole(account.role);
      setAccountScope(scope);
      setAuthenticated(true);
      setLoginError("");
      showToast(`Xin chào ${account.name}`);
      return;
    }

    setLoginError("Sai tài khoản hoặc mật khẩu. Hãy đăng ký tài khoản hoặc dùng tài khoản admin / 123456.");
  };

  const register = (event) => {
    event.preventDefault();
    if (!registerName || !registerEmail || !registerPass) { showToast("Vui lòng điền đủ thông tin"); return; }
    if (registerRole === "gvcn" && !registerClass) { showToast("Vui lòng chọn lớp chủ nhiệm"); return; }
    if (registerRole === "phu_huynh" && !registerStudentCode) { showToast("Vui lòng nhập mã học sinh con"); return; }
    if (registerRole === "phu_huynh" && !students.some((student) => student.code === registerStudentCode.trim().toUpperCase())) { showToast("Mã học sinh con không tồn tại"); return; }
    if (accounts.find((item) => item.username === registerEmail)) { showToast("Tài khoản đã tồn tại"); return; }

    const scope = registerRole === "gvcn"
      ? { className: registerClass }
      : registerRole === "phu_huynh"
        ? { studentCode: registerStudentCode.trim().toUpperCase() }
        : {};
    const newAccount = {
      username: registerEmail,
      password: registerPass,
      name: registerName,
      role: registerRole,
      className: registerRole === "gvcn" ? registerClass : "",
      studentCode: registerRole === "phu_huynh" ? registerStudentCode.trim().toUpperCase() : "",
    };
    setAccounts((prev) => [...prev, newAccount]);
    setRole(registerRole);
    setAccountScope(scope);
    setAuthenticated(true);
    sessionStorage.setItem("ql_nenep_auth", "true");
    sessionStorage.setItem("ql_nenep_role", registerRole);
    sessionStorage.setItem("ql_nenep_scope", JSON.stringify(scope));
    showToast("Đăng ký thành công");
  };

  const loginWithGoogle = () => {
    const roleName = authMode === "register" ? registerRole : loginRole;
    showToast(`Chức năng đăng nhập bằng Google với vai trò "${ROLES.find((item) => item.id === roleName)?.label}" sẽ sớm được cập nhật.`);
  };

  const addClass = () => {
    const name = newClassName.trim().toUpperCase();
    if (!name) { showToast("Vui lòng nhập tên lớp"); return; }
    if (classesList.includes(name)) { showToast("Lớp đã tồn tại"); return; }
    setClassesList((prev) => [...prev, name]);
    setNewClassName("");
    showToast(`Đã thêm lớp ${name}`);
  };

  const deleteClass = (name) => {
    if (students.some((student) => student.className === name)) {
      showToast("Không thể xóa lớp đang có học sinh");
      return;
    }
    setClassesList((prev) => prev.filter((item) => item !== name));
    showToast(`Đã xóa lớp ${name}`);
  };

  const generateStudentCode = () => {
    let number = students.length + 1;
    let code = `HS${String(number).padStart(3, "0")}`;
    while (students.some((student) => student.code === code)) {
      number += 1;
      code = `HS${String(number).padStart(3, "0")}`;
    }
    setNewStudentCode(code);
  };

  const addStudent = () => {
    const code = newStudentCode.trim().toUpperCase();
    const name = newStudentName.trim();
    if (!code || !name) { showToast("Nhập mã và họ tên học sinh"); return; }
    if (students.some((student) => student.code === code)) { showToast("Mã học sinh đã tồn tại"); return; }
    setStudents((prev) => [...prev, { code, name, className: newStudentClass, score: 100, faceRegistered: false, attendance: "Có mặt" }]);
    setNewStudentCode("");
    setNewStudentName("");
    showToast(`Đã thêm học sinh ${code} - ${name}`);
  };

  const deleteStudent = (code) => {
    setStudents((prev) => prev.filter((student) => student.code !== code));
    if (selectedCode === code) setSelectedCode(students.find((student) => student.code !== code)?.code || "");
    showToast(`Đã xóa học sinh ${code}`);
  };

  const unauthenticatedView = !authenticated ? (
    <div className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-6xl items-center">
        <div className="grid w-full overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl lg:grid-cols-[1.08fr_0.92fr]">
          <div className="relative hidden min-h-[680px] lg:block">
            <img src={`${import.meta.env.BASE_URL}thpt-phung-khac-khoanthach-that-ha-noi.jpg`} alt="Trường THPT Phùng Khắc Khoan" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/25 to-slate-900/5" />
            <div className="absolute bottom-0 left-0 right-0 p-10 text-white">
              <div className="mb-5 h-16 w-16 overflow-hidden rounded-full bg-white shadow-lg"><img src={`${import.meta.env.BASE_URL}logo-truong.png`} alt="Logo trường" className="h-full w-full object-contain" /></div>
              <h1 className="max-w-xl text-4xl font-black leading-tight uppercase">
                Hệ thống quản lý nề nếp học sinh
                <span className="mt-2 block text-2xl text-blue-200">Trường THPT Phùng Khắc Khoan - Thạch Thất</span>
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-6 text-slate-200">Quản lý vi phạm, quét thẻ QR, nhận diện khuôn mặt, điểm danh và theo dõi sổ nề nếp theo từng vai trò.</p>
            </div>
          </div>

          <div className="flex min-h-[680px] flex-col justify-center p-6 sm:p-10">
            <div className="mb-6 lg:hidden">
              <h1 className="text-2xl font-black uppercase leading-tight text-slate-900">Hệ thống quản lý nề nếp học sinh<br/><span className="text-base text-blue-700">Trường THPT Phùng Khắc Khoan - Thạch Thất</span></h1>
            </div>

            <div className="mb-7 flex rounded-xl bg-slate-100 p-1">
              <button type="button" onClick={() => setAuthMode("login")} className={`flex-1 rounded-lg py-3 text-sm font-bold ${authMode === "login" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Đăng nhập</button>
              <button type="button" onClick={() => setAuthMode("register")} className={`flex-1 rounded-lg py-3 text-sm font-bold ${authMode === "register" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Đăng ký tài khoản</button>
            </div>

            {authMode === "login" ? (
              <form onSubmit={login} className="space-y-4">
                <div><label className="mb-2 block text-sm font-bold text-slate-700">Tài khoản hoặc Email</label><input value={loginUser} onChange={(e) => setLoginUser(e.target.value)} placeholder="Nhập tài khoản của bạn" className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" /></div>
                <div><label className="mb-2 block text-sm font-bold text-slate-700">Mật khẩu</label><input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} placeholder="Nhập mật khẩu" className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" /></div>

                <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-700">Tư cách và phạm vi dữ liệu được xác định từ tài khoản đã đăng ký. Không cần chọn lại vai trò khi đăng nhập.</p>

                {loginError && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{loginError}</p>}
                <button type="submit" className="w-full rounded-xl bg-blue-600 py-3.5 font-bold text-white shadow-lg shadow-blue-200 hover:bg-blue-700">Đăng nhập</button>

                <div className="flex items-center gap-3 text-xs text-slate-400"><div className="h-px flex-1 bg-slate-200"/>hoặc đăng nhập bằng<div className="h-px flex-1 bg-slate-200"/></div>
                <button type="button" onClick={loginWithGoogle} className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 py-3 font-bold text-slate-700 hover:bg-slate-50"><span className="flex h-6 w-6 items-center justify-center rounded-full text-lg font-black text-blue-600">G</span>Tiếp tục với Google</button>
                <p className="pt-2 text-center text-xs text-slate-400">Admin demo: <b>admin</b> / <b>123456</b></p>
              </form>
            ) : (
              <form onSubmit={register} className="space-y-4">
                <div><label className="mb-2 block text-sm font-bold text-slate-700">Họ và tên</label><input value={registerName} onChange={(e) => setRegisterName(e.target.value)} placeholder="Nhập họ tên" className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" /></div>
                <div><label className="mb-2 block text-sm font-bold text-slate-700">Email</label><input type="email" value={registerEmail} onChange={(e) => setRegisterEmail(e.target.value)} placeholder="name@gmail.com" className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" /></div>
                <div><label className="mb-2 block text-sm font-bold text-slate-700">Mật khẩu</label><input type="password" value={registerPass} onChange={(e) => setRegisterPass(e.target.value)} placeholder="Tạo mật khẩu" className="w-full rounded-xl border border-slate-300 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" /></div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">Chọn tư cách sử dụng</label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {ROLES.filter((item) => item.id !== "admin").map((item) => (
                      <button type="button" key={item.id} onClick={() => setRegisterRole(item.id)} className={`rounded-xl border p-3 text-left ${registerRole === item.id ? "border-blue-500 bg-blue-50" : "border-slate-200"}`}><b className="block text-xs">{item.label.replace(/^\d+\.\s*/, "")}</b><span className="mt-1 block text-[10px] text-slate-500">{item.desc}</span></button>
                    ))}
                  </div>
                </div>

                {registerRole === "gvcn" && (
                  <div><label className="mb-2 block text-sm font-bold text-slate-700">Lớp chủ nhiệm</label><select value={registerClass} onChange={(e) => setRegisterClass(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3.5 text-sm">{classesList.map((name) => <option key={name} value={name}>{name}</option>)}</select></div>
                )}
                {registerRole === "phu_huynh" && (
                  <div><label className="mb-2 block text-sm font-bold text-slate-700">Mã học sinh con</label><select value={registerStudentCode} onChange={(e) => setRegisterStudentCode(e.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3.5 text-sm">{students.map((student) => <option key={student.code} value={student.code}>{student.code} - {student.name} ({student.className})</option>)}</select></div>
                )}

                <button type="submit" className="w-full rounded-xl bg-green-600 py-3.5 font-bold text-white shadow-lg shadow-green-100 hover:bg-green-700">Tạo tài khoản</button>
                <button type="button" onClick={loginWithGoogle} className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 py-3 font-bold text-slate-700 hover:bg-slate-50"><span className="flex h-6 w-6 items-center justify-center rounded-full text-lg font-black text-blue-600">G</span>Đăng ký bằng Google</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  ) : null;

  const classes = ["ALL", ...new Set([...classesList, ...students.map((item) => item.className)])];
  const roleLabel = ROLES.find((item) => item.id === role)?.label || role;

  const summaryData = useMemo(() => {
    const selected = new Date(`${summaryDate}T00:00:00`);
    let start;
    let end;

    if (summaryMode === "week") {
      start = new Date(selected);
      const day = start.getDay();
      start.setDate(start.getDate() - (day === 0 ? 6 : day - 1));
      end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
    } else if (summaryMode === "month") {
      start = new Date(selected.getFullYear(), selected.getMonth(), 1);
      end = new Date(selected.getFullYear(), selected.getMonth() + 1, 0, 23, 59, 59, 999);
    } else {
      start = new Date(selected.getFullYear(), 0, 1);
      end = new Date(selected.getFullYear(), 11, 31, 23, 59, 59, 999);
    }

    const filteredLogs = logs.filter((log) => {
      if (log.status !== "approved") return false;
      if (summaryClass !== "ALL" && log.className !== summaryClass) return false;
      if (role === "gvcn" && accountScope.className && log.className !== accountScope.className) return false;
      if (role === "phu_huynh" && accountScope.studentCode && log.studentCode !== accountScope.studentCode) return false;
      const dateText = log.createdAt?.slice(0, 10);
      const logDate = new Date(`${dateText}T12:00:00`);
      return !Number.isNaN(logDate.getTime()) && logDate >= start && logDate <= end;
    });

    const classNames = [...new Set([...classesList, ...students.map((student) => student.className)])]
      .filter((name) => summaryClass === "ALL" || name === summaryClass)
      .filter((name) => role !== "gvcn" || name === accountScope.className)
      .filter((name) => role !== "phu_huynh" || students.some((student) => student.code === accountScope.studentCode && student.className === name));

    const classSummary = classNames.map((className) => {
      const classLogs = filteredLogs.filter((log) => log.className === className);
      const violationCount = classLogs.reduce((sum, log) => sum + (log.errors?.length || 0), 0);
      const studentsWithViolation = new Set(classLogs.map((log) => log.studentCode)).size;
      return { className, violationCount, studentsWithViolation, recordCount: classLogs.length };
    }).sort((a, b) => b.violationCount - a.violationCount);

    const studentMap = new Map();
    filteredLogs.forEach((log) => {
      const current = studentMap.get(log.studentCode) || {
        code: log.studentCode,
        name: log.studentName,
        className: log.className,
        violationCount: 0,
        recordCount: 0,
      };
      current.violationCount += log.errors?.length || 0;
      current.recordCount += 1;
      studentMap.set(log.studentCode, current);
    });

    const studentRanking = [...studentMap.values()].sort((a, b) => b.violationCount - a.violationCount || b.recordCount - a.recordCount);

    const gradeSummary = [10, 11, 12].map((grade) => {
      const gradeClasses = classSummary.filter((item) => item.className.startsWith(String(grade)));
      return {
        grade,
        violationCount: gradeClasses.reduce((sum, item) => sum + item.violationCount, 0),
        studentsWithViolation: gradeClasses.reduce((sum, item) => sum + item.studentsWithViolation, 0),
        recordCount: gradeClasses.reduce((sum, item) => sum + item.recordCount, 0),
      };
    });

    const totalViolations = filteredLogs.reduce((sum, log) => sum + (log.errors?.length || 0), 0);
    const topStudent = studentRanking[0] || null;

    return { start, end, filteredLogs, classSummary, studentRanking, gradeSummary, totalViolations, topStudent };
  }, [logs, classesList, students, summaryMode, summaryDate, summaryClass, role, accountScope]);

  const exportSummary = () => {
    const rows = summaryData.classSummary.map((item) => ({
      "Lớp": item.className,
      "Số lỗi": item.violationCount,
      "Học sinh vi phạm": item.studentsWithViolation,
      "Số lần ghi nhận": item.recordCount,
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Tổng kết lớp");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData.studentRanking.map((item, index) => ({ "Xếp hạng": index + 1, "Mã HS": item.code, "Họ tên": item.name, "Lớp": item.className, "Số lỗi": item.violationCount }))), "Học sinh vi phạm");
    XLSX.writeFile(wb, `tong-ket-ne-nep-${summaryMode}-${summaryDate}.xlsx`);
  };

  if (!authenticated) {
    return unauthenticatedView;
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      {toast&&<div className="fixed right-5 top-5 z-50 rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg">{toast}</div>}
      <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-4"><div className="flex items-center gap-3"><div className="h-12 w-12 overflow-hidden rounded-full bg-white"><img src={`${import.meta.env.BASE_URL}logo-truong.png`} alt="Logo trường" className="h-full w-full object-contain" /></div><div><h1 className="text-xl font-bold">HỆ THỐNG QUẢN LÝ NỀ NẾP HỌC SINH</h1><p className="text-xs text-slate-400">Quét QR/khuôn mặt, duyệt/hủy lỗi, điểm danh, thông báo, Excel</p></div></div><div className="flex items-center gap-3"><div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700">{ROLES.find((item) => item.id === role)?.label || role}</div><button onClick={exportExcel} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white"><Download size={17}/>Xuất Excel</button><button onClick={()=>{sessionStorage.removeItem("ql_nenep_auth");sessionStorage.removeItem("ql_nenep_role");sessionStorage.removeItem("ql_nenep_scope");setAccountScope({});setAuthenticated(false)}} className="rounded-lg p-2.5 text-slate-500"><LogOut size={20}/></button></div></div></header>

      {(role === "admin" || role === "bgh") && (
        <section className="mx-auto mt-6 grid max-w-[1500px] gap-4 px-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><ClipboardCheck className="text-blue-600" size={20}/>Danh sách lớp</h2>
            <div className="mb-4 flex gap-2">
              <input value={newClassName} onChange={(e) => setNewClassName(e.target.value)} placeholder="Ví dụ: 11A7" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase" />
              <button onClick={addClass} className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white"><PlusCircle size={16}/>Thêm lớp</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {classesList.map((name) => <div key={name} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold">{name}<button onClick={() => deleteClass(name)} title={`Xóa lớp ${name}`} className="text-red-500"><Trash2 size={14}/></button></div>)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><UserCheck className="text-emerald-600" size={20}/>Thêm học sinh và mã học sinh</h2>
            <div className="mb-3 flex flex-wrap gap-2">
              <button onClick={downloadStudentTemplate} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Download size={15}/>Tải mẫu Excel</button>
              <label className="flex cursor-pointer items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700"><Upload size={15}/>Tải lên Excel<input type="file" accept=".xlsx,.xls,.csv" onChange={importStudents} className="hidden" /></label>
              <button onClick={exportStudents} className="flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><Download size={15}/>Xuất danh sách</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-[120px_1fr_120px]">
              <div className="flex gap-1"><input value={newStudentCode} onChange={(e) => setNewStudentCode(e.target.value)} placeholder="Mã HS" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"/><button onClick={generateStudentCode} title="Tạo mã tự động" className="rounded-lg border border-slate-300 px-2 text-blue-600">#</button></div>
              <input value={newStudentName} onChange={(e) => setNewStudentName(e.target.value)} placeholder="Họ và tên học sinh" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <select value={newStudentClass} onChange={(e) => setNewStudentClass(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-2 text-sm">{classesList.map((name) => <option key={name} value={name}>{name}</option>)}</select>
            </div>
            <button onClick={addStudent} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-bold text-white"><PlusCircle size={16}/>Thêm học sinh</button>
            <div className="mt-4 max-h-44 overflow-y-auto rounded-lg border border-slate-200">
              {visibleStudents.map((student) => <div key={student.code} className="flex items-center justify-between border-b px-3 py-2 text-sm last:border-0"><button onClick={() => setSelectedCode(student.code)} className="text-left"><b>{student.code}</b> - {student.name} <span className="text-slate-400">({student.className})</span></button><button onClick={() => deleteStudent(student.code)} title="Xóa học sinh" className="text-red-500"><Trash2 size={15}/></button></div>)}
            </div>
          </div>
        </section>
      )}

      <main className={`mx-auto grid max-w-[1500px] gap-6 px-6 py-6 ${role === "phu_huynh" ? "grid-cols-1" : "grid-cols-[370px_minmax(0,1fr)]"}`}>
        {role !== "phu_huynh" && (
        <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-5 flex items-center gap-2 text-lg font-bold"><AlertTriangle className="text-red-500" size={21}/>Ghi nhận vi phạm</h2>
          <label className="mb-2 block text-xs font-bold uppercase text-slate-500">Chọn học sinh</label><select value={selectedCode} onChange={(e)=>setSelectedCode(e.target.value)} className="mb-4 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-semibold">{visibleStudents.map((student)=><option key={student.code} value={student.code}>{student.code} - {student.name} ({student.className}) | Điểm: {student.score}đ</option>)}</select>
          <div className="mb-4 flex justify-end gap-2"><button onClick={()=>setScanMode("manual")} className="rounded-lg px-3 py-2 text-sm">Lọc HS</button><button onClick={()=>setScanMode("qr")} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm"><QrCode size={15}/>QR</button><button onClick={()=>setScanMode("face")} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm"><ScanFace size={16}/>Face</button></div>
          {scanMode=== "qr"&&<div id="qr-reader-box" className="mb-4 overflow-hidden rounded-lg border border-slate-200"/>}{scanMode=== "face"&&<div className="mb-4"><video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full rounded-lg bg-slate-900 object-cover"/>{faceSnapshot&&<img src={faceSnapshot} alt="Ảnh khuôn mặt" className="mt-2 h-20 w-20 rounded-lg object-cover"/>}<button onClick={captureFace} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-800 py-2.5 text-sm font-bold text-white"><Camera size={17}/>Chụp khuôn mặt</button></div>}{cameraError&&<p className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{cameraError}</p>}
          <div className="space-y-2">{violationTypes.map((item)=><label key={item.id} className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm"><span className="flex items-center gap-3"><input type="checkbox" checked={selectedErrors.includes(item.id)} onChange={(e)=>setSelectedErrors((prev)=>e.target.checked?[...prev,item.id]:prev.filter((id)=>id!==item.id))}/>{item.name}</span><b className="text-red-600">{item.points}d</b></label>)}</div>
          <textarea value={note} onChange={(e)=>setNote(e.target.value)} rows="3" placeholder="Ghi chú thêm (nếu có)..." className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm"/><button onClick={submitViolation} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-bold text-white"><Send size={17}/>Gửi ghi nhận</button>
        </aside>
        )}
        <div className="min-w-0 space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-bold"><ClipboardCheck className="text-red-500" size={21}/>Nhật ký vi phạm ({visibleLogs.length})</h2><select value={classFilter} onChange={(e)=>setClassFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{classes.map((item)=><option key={item} value={item}>{item=== "ALL"?"Tất cả các lớp":item}</option>)}</select></div><div className="space-y-3">{visibleLogs.map((log)=><div key={log.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-4"><div><p className="font-bold">{log.studentName} <span className="text-slate-500">({log.studentCode} - {log.className})</span></p><p className="mt-2 text-sm text-slate-600">Lỗi: {log.errors.map((item)=>item.name).join(" — ")} — Ghi chú: "{log.note}"</p><p className="mt-2 text-xs text-slate-400">{log.createdAt} · Người ghi: {log.reporterName}</p></div><div className="flex shrink-0 items-center gap-2"><b className="rounded-md bg-red-50 px-2 py-1 text-red-600">{log.totalPoints}d</b><span className={`rounded-md px-2 py-1 text-xs font-bold ${log.status=== "approved"?"bg-emerald-100 text-emerald-700":"bg-amber-100 text-amber-700"}`}>{log.status=== "approved"?"Đã duyệt":log.status=== "rejected"?"Đã hủy":"Chờ duyệt"}</span></div></div>{log.status=== "pending"&&<div className="mt-3 flex justify-end gap-2"><button onClick={()=>approve(log.id)} className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"><CheckCircle2 size={14}/>Duyệt</button><button onClick={()=>reject(log.id)} className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"><XCircle size={14}/>Hủy</button></div>}</div>)}</div></section>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-bold"><UserCheck className="text-emerald-600" size={21}/>Điểm danh & Sổ theo dõi nề nếp</h2><div className="relative"><Search className="absolute left-3 top-2.5 text-slate-400" size={16}/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Tìm tên hoặc mã HS..." className="rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"/></div></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Mã HS</th><th className="px-3 py-3">Họ tên</th><th className="px-3 py-3">Lớp</th><th className="px-3 py-3">Điểm</th><th className="px-3 py-3">Điểm danh</th><th className="px-3 py-3">Khuôn mặt</th></tr></thead><tbody>{visibleStudents.map((student)=><tr key={student.code} className="border-b last:border-0"><td className="px-3 py-3 font-semibold">{student.code}</td><td className="px-3 py-3"><button onClick={()=>setSelectedCode(student.code)} className="font-semibold">{student.name}</button></td><td className="px-3 py-3">{student.className}</td><td className="px-3 py-3 font-bold text-blue-600">{student.score}đ</td><td className="px-3 py-3"><select value={student.attendance} onChange={(e)=>setStudents((prev)=>prev.map((item)=>item.code===student.code?{...item,attendance:e.target.value}:item))} className="rounded-md border border-slate-300 px-2 py-1 text-xs"><option>Có mặt</option><option>Đi muộn</option><option>Vắng</option><option>Không phép</option></select></td><td className="px-3 py-3">{student.faceRegistered?<span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 size={15}/>Đã đăng ký</span>:<span className="text-slate-400">Chưa đăng ký</span>}</td></tr>)}</tbody></table></div></section>
        </div>
      </main>

      {(role === "admin" || role === "bgh") && (
        <div className="fixed bottom-6 right-6 z-50">
          <button onClick={() => setSummaryMode("week")} className={`mr-2 rounded-lg px-4 py-2 text-sm font-bold ${summaryMode === "week" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}>Tổng kết tuần</button>
          <button onClick={() => setSummaryMode("month")} className={`mr-2 rounded-lg px-4 py-2 text-sm font-bold ${summaryMode === "month" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}>Tổng kết tháng</button>
          <button onClick={() => setSummaryMode("year")} className={`rounded-lg px-4 py-2 text-sm font-bold ${summaryMode === "year" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}>Tổng kết năm</button>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white py-4">
        <div className="mx-auto max-w-[1500px] px-6">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex-1">
              <label className="mb-2 block text-sm font-bold text-slate-700">Chọn lớp (để xem tổng kết)</label>
              <select value={summaryClass} onChange={(e) => setSummaryClass(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-semibold">
                {["ALL", ...classesList].map((item) => (
                  <option key={item} value={item}>{item === "ALL" ? "Tất cả các lớp" : item}</option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="mb-2 block text-sm font-bold text-slate-700">Chọn ngày</label>
              <input type="date" value={summaryDate} onChange={(e) => setSummaryDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-semibold" />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button onClick={exportSummary} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-green-200 hover:bg-green-700">
              <Download size={17} />
              Xuất tổng kết
            </button>
          </div>
        </div>
      </div>

      <div className="fixed inset-0 z-30 hidden bg-black/50" id="summary-modal">
        <div className="absolute left-1/2 top-1/2 max-w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-lg">
          <h3 className="mb-4 text-lg font-bold text-slate-900">Tổng kết {summaryMode === "week" ? "tuần" : summaryMode === "month" ? "tháng" : "năm"}</h3>
          <div className="mb-4">
            <span className="block text-sm text-slate-500">Thời gian:</span>
            <span className="font-semibold text-slate-900">{summaryData.start?.toLocaleDateString()} - {summaryData.end?.toLocaleDateString()}</span>
          </div>

          <div className="mb-4">
            <span className="block text-sm text-slate-500">Tổng số lỗi:</span>
            <span className="text-xl font-bold text-red-600">{summaryData.totalViolations} lỗi</span>
          </div>

          <div className="mb-4">
            <span className="block text-sm text-slate-500">Lớp có nhiều lỗi nhất:</span>
            <span className="font-semibold text-slate-900">{summaryData.classSummary[0]?.className || "Chưa có dữ liệu"}</span>
          </div>

          <div className="mb-4">
            <span className="block text-sm text-slate-500">Học sinh vi phạm nhiều nhất:</span>
            <span className="font-semibold text-slate-900">{summaryData.topStudent ? `${summaryData.topStudent.name} (${summaryData.topStudent.code})` : "Chưa có dữ liệu"}</span>
          </div>

          <div className="mt-4 flex justify-end">
            <button onClick={() => document.getElementById("summary-modal")?.classList.add("hidden")} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-md hover:bg-blue-700">Đóng</button>
          </div>
        </div>
      </div>

      <section className="mx-auto mt-6 max-w-[1500px] px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold"><BarChart3 className="text-blue-600" size={21}/>Tổng kết nề nếp</h2>
            <div className="flex flex-wrap gap-2">
              <select value={summaryMode} onChange={(e) => setSummaryMode(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">
                <option value="week">Theo tuần</option><option value="month">Theo tháng</option><option value="year">Theo năm</option>
              </select>
              <input type="date" value={summaryDate} onChange={(e) => setSummaryDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <select value={summaryClass} onChange={(e) => setSummaryClass(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
                <option value="ALL">Tất cả lớp</option>{classesList.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
              <button onClick={exportSummary} className="flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700"><Download size={16}/>Xuất tổng kết</button>
            </div>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-xl bg-blue-50 p-4"><CalendarDays className="mb-2 text-blue-600" size={20}/><p className="text-xs font-semibold text-slate-500">Tổng số lỗi</p><p className="mt-1 text-2xl font-black text-blue-700">{summaryData.totalViolations}</p></div>
            <div className="rounded-xl bg-emerald-50 p-4"><ClipboardCheck className="mb-2 text-emerald-600" size={20}/><p className="text-xs font-semibold text-slate-500">Lần ghi nhận</p><p className="mt-1 text-2xl font-black text-emerald-700">{summaryData.filteredLogs.length}</p></div>
            <div className="rounded-xl bg-amber-50 p-4"><UserCheck className="mb-2 text-amber-600" size={20}/><p className="text-xs font-semibold text-slate-500">Học sinh vi phạm</p><p className="mt-1 text-2xl font-black text-amber-700">{summaryData.studentRanking.length}</p></div>
            <div className="rounded-xl bg-violet-50 p-4"><Trophy className="mb-2 text-violet-600" size={20}/><p className="text-xs font-semibold text-slate-500">Nhiều lỗi nhất</p><p className="mt-1 text-sm font-black text-violet-700">{summaryData.topStudent ? `${summaryData.topStudent.name} — ${summaryData.topStudent.violationCount} lỗi` : "Chưa có dữ liệu"}</p></div>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
            <div>
              <h3 className="mb-3 font-bold">Tổng kết theo lớp</h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Lớp</th><th className="px-3 py-3">Số lỗi</th><th className="px-3 py-3">HS vi phạm</th><th className="px-3 py-3">Ghi nhận</th></tr></thead>
                  <tbody>{summaryData.classSummary.map((item) => <tr key={item.className} className="border-t"><td className="px-3 py-3 font-bold">{item.className}</td><td className="px-3 py-3 text-red-600 font-bold">{item.violationCount}</td><td className="px-3 py-3">{item.studentsWithViolation}</td><td className="px-3 py-3">{item.recordCount}</td></tr>)}</tbody>
                </table>
              </div>

              <h3 className="mb-3 mt-5 font-bold">Tổng kết khối</h3>
              <div className="grid grid-cols-3 gap-3">{summaryData.gradeSummary.map((item) => <div key={item.grade} className="rounded-lg border border-slate-200 p-3 text-center"><p className="text-xs text-slate-500">Khối {item.grade}</p><p className="mt-1 text-xl font-black text-blue-700">{item.violationCount} lỗi</p><p className="mt-1 text-xs text-slate-500">{item.recordCount} ghi nhận</p></div>)}</div>
            </div>

            <div>
              <h3 className="mb-3 flex items-center gap-2 font-bold"><Trophy className="text-amber-500" size={18}/>Học sinh mắc lỗi nhiều nhất</h3>
              <div className="max-h-[330px] overflow-y-auto rounded-lg border border-slate-200">
                {summaryData.studentRanking.length > 0 ? summaryData.studentRanking.slice(0, 20).map((item, index) => (
                  <div key={item.code} className="flex items-center gap-3 border-b px-3 py-3 last:border-0">
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-black ${index === 0 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{index + 1}</div>
                    <div className="min-w-0 flex-1"><p className="truncate font-bold">{item.name} <span className="font-normal text-slate-400">({item.code})</span></p><p className="text-xs text-slate-500">Lớp {item.className} · {item.recordCount} lần ghi nhận</p></div>
                    <b className="text-red-600">{item.violationCount} lỗi</b>
                  </div>
                )) : <p className="py-8 text-center text-sm text-slate-400">Chưa có dữ liệu trong thời gian này</p>}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
