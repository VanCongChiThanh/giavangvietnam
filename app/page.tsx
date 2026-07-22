"use client";

import { useState, useEffect, useRef } from "react";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword,
  type User,
} from "firebase/auth";
import {
  ref,
  set,
  get,
  query,
  orderByChild,
  equalTo,
  onValue,
} from "firebase/database";
import { auth, db } from "@/lib/firebase";
import type { PriceRow, ShopInfo, ShopData } from "@/lib/types";
import { toArray, toSlug, formatPrice } from "@/lib/types";

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULT_ROWS: PriceRow[] = [
  { label: "VÀNG 98", mua: "", ban: "" },
  { label: "VÀNG TÂY", mua: "", ban: "" },
  { label: "VÀNG 9999", mua: "", ban: "" },
];

const DEFAULT_SHOP_INFO: ShopInfo = {
  name: "",
  phone1: "",
  phone2: "",
  logoUrl: "",
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Login
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Settings menu
  const [showSettings, setShowSettings] = useState(false);
  const [showChangePw, setShowChangePw] = useState(false);
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  // Editor
  const [rows, setRows] = useState<PriceRow[]>(DEFAULT_ROWS);
  const [shopInfo, setShopInfoState] = useState<ShopInfo>(DEFAULT_SHOP_INFO);
  const [slug, setSlug] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showShopInfo, setShowShopInfo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auth listener
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
  }, []);

  // Load shop data when logged in
  useEffect(() => {
    if (!user) return;

    const shopRef = ref(db, `shops/${user.uid}`);
    const unsub = onValue(shopRef, (snap) => {
      const val = snap.val() as ShopData | null;
      if (!val) return;
      const r = toArray<PriceRow>(val.rows);
      setRows(r.length > 0 ? r : DEFAULT_ROWS);
      setShopInfoState(
        val.shopInfo
          ? { ...DEFAULT_SHOP_INFO, ...val.shopInfo }
          : DEFAULT_SHOP_INFO,
      );
      setSlug(val.slug || "");
      setIsPublic(val.isPublic !== false);
    });
    return () => unsub();
  }, [user]);

  // ── Auth handlers ──────────────────────────────────────────────────────────

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setLoginError("Email hoặc mật khẩu không đúng");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleChangePassword = async () => {
    setPwMsg("");
    if (!newPw || !confirmPw) {
      setPwMsg("Vui lòng nhập đầy đủ");
      return;
    }
    if (newPw.length < 6) {
      setPwMsg("Mật khẩu mới phải ít nhất 6 ký tự");
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg("Mật khẩu xác nhận không khớp");
      return;
    }
    if (!user) return;
    setPwLoading(true);
    try {
      await updatePassword(user, newPw);
      setPwMsg("✅ Đổi mật khẩu thành công!");
      setNewPw("");
      setConfirmPw("");
      setTimeout(() => {
        setShowChangePw(false);
        setPwMsg("");
      }, 2000);
    } catch {
      setPwMsg(
        "Đổi mật khẩu thất bại. Hãy đăng xuất rồi đăng nhập lại và thử lần nữa.",
      );
    } finally {
      setPwLoading(false);
    }
  };

  // ── Row helpers ────────────────────────────────────────────────────────────

  const setRowField = (i: number, field: keyof PriceRow, val: string) => {
    setRows((prev) => {
      const copy = [...prev];
      copy[i] = { ...copy[i], [field]: val };
      return copy;
    });
  };

  const addRow = () =>
    setRows((prev) => [...prev, { label: "", mua: "", ban: "" }]);

  const removeRow = (i: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, idx) => idx !== i));
  };

  const setShopField = (field: keyof ShopInfo, val: string) => {
    setShopInfoState((prev) => ({ ...prev, [field]: val }));
  };

  // ── Logo upload ────────────────────────────────────────────────────────────

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith("image/")) {
      alert("Vui lòng chọn file ảnh (JPG, PNG, WebP...)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Ảnh quá lớn. Tối đa 5MB.");
      return;
    }

    setUploading(true);
    try {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      if (!cloudName) {
        alert(
          "Chưa cấu hình NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME. Restart lại dev server sau khi thêm vào .env.local",
        );
        setUploading(false);
        return;
      }
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", "gold_logos");
      formData.append("folder", "logos");

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: formData },
      );
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        alert(`Upload thất bại: ${errData?.error?.message || res.statusText}`);
        setUploading(false);
        return;
      }
      const data = await res.json();
      setShopField("logoUrl", data.secure_url);
    } catch {
      alert("Upload thất bại. Thử lại.");
    } finally {
      setUploading(false);
    }
  };

  // ── Save ───────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      // Auto-generate slug from shop name if missing
      let currentSlug = slug;
      if (!currentSlug && shopInfo.name) {
        currentSlug = toSlug(shopInfo.name);
        if (currentSlug) {
          // Nếu slug bị trùng, tự thêm số phía sau
          let finalSlug = currentSlug;
          let counter = 1;
          while (true) {
            const existing = await get(ref(db, `slugs/${finalSlug}`));
            if (!existing.exists() || existing.val() === user.uid) break;
            counter++;
            finalSlug = `${currentSlug}-${counter}`;
          }
          currentSlug = finalSlug;
          await set(ref(db, `slugs/${currentSlug}`), user.uid);
          setSlug(currentSlug);
        }
      }

      await set(ref(db, `shops/${user.uid}`), {
        slug: currentSlug,
        rows,
        shopInfo,
        isPublic,
        lastUpdate: Date.now(),
        ownerUid: user.uid,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
    } catch {
      alert("Lưu thất bại. Kiểm tra kết nối và thử lại.");
    } finally {
      setSaving(false);
    }
  };

  // ── Render: loading ────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="admin-page">
        <div style={{ color: "#ffd700", fontSize: 20 }}>Đang tải...</div>
      </div>
    );
  }

  // ── Render: login / register ───────────────────────────────────────────────

  if (!user) {
    return (
      <div className="admin-page">
        <div className="login-box">
          <h2>🏆 Đăng Nhập</h2>
          <p>Hệ thống bảng giá vàng trực tuyến</p>
          <form onSubmit={handleLogin}>
            {loginError && <div className="error-msg">{loginError}</div>}
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
            <input
              type="password"
              placeholder="Mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="submit"
              className="btn-primary"
              disabled={loginLoading}
            >
              {loginLoading ? "Đang xử lý..." : "Đăng Nhập"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── Render: admin dashboard ────────────────────────────────────────────────

  const displayUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/${slug}`
      : `/${slug}`;

  return (
    <div className="admin-page">
      <div className="admin-panel">
        {/* Header */}
        <div className="admin-header-bar">
          <h2>⚙️ Quản Lý Bảng Giá</h2>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ position: "relative" }}>
              <button
                className="btn-gear"
                onClick={() => setShowSettings(!showSettings)}
                title="Cài đặt"
              >
                ⚙
              </button>
              {showSettings && (
                <div className="settings-dropdown">
                  <button
                    className="settings-item"
                    onClick={() => {
                      setShowChangePw(true);
                      setShowSettings(false);
                    }}
                  >
                    🔑 Đổi mật khẩu
                  </button>
                  <button
                    className="settings-item"
                    onClick={() => {
                      signOut(auth);
                      setShowSettings(false);
                    }}
                  >
                    🚪 Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="admin-subtitle">{user.email}</div>

        {/* Modal đổi mật khẩu */}
        {showChangePw && (
          <div className="modal-overlay" onClick={() => setShowChangePw(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <h3 style={{ color: "#ffd700", marginBottom: 16 }}>
                🔑 Đổi mật khẩu
              </h3>
              <input
                type="password"
                placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                style={{
                  width: "100%",
                  padding: 14,
                  marginBottom: 12,
                  border: "1px solid #2a2a4a",
                  borderRadius: 8,
                  background: "#0f3460",
                  color: "#fff",
                  fontSize: 16,
                }}
              />
              <input
                type="password"
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                style={{
                  width: "100%",
                  padding: 14,
                  marginBottom: 12,
                  border: "1px solid #2a2a4a",
                  borderRadius: 8,
                  background: "#0f3460",
                  color: "#fff",
                  fontSize: 16,
                }}
              />
              {pwMsg && (
                <div
                  style={{
                    color: pwMsg.startsWith("✅") ? "#4caf50" : "#ff6b6b",
                    fontSize: 14,
                    marginBottom: 12,
                  }}
                >
                  {pwMsg}
                </div>
              )}
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  className="btn-primary"
                  onClick={handleChangePassword}
                  disabled={pwLoading}
                  style={{ flex: 1 }}
                >
                  {pwLoading ? "Đang xử lý..." : "Xác nhận"}
                </button>
                <button
                  onClick={() => {
                    setShowChangePw(false);
                    setPwMsg("");
                    setNewPw("");
                    setConfirmPw("");
                  }}
                  style={{
                    flex: 1,
                    padding: 14,
                    background: "transparent",
                    color: "#aaa",
                    border: "1px solid #444",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontSize: 16,
                  }}
                >
                  Hủy
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Price rows ── */}
        <div className="section-title">GIÁ VÀNG</div>
        <div className="col-headers">
          <span>Tên loại</span>
          <span>Mua vào</span>
          <span>Bán ra</span>
          <span />
        </div>

        {rows.map((row, i) => (
          <div key={i} className="price-row">
            <input
              value={row.label}
              onChange={(e) => setRowField(i, "label", e.target.value)}
              placeholder="Tên loại vàng"
            />
            <input
              value={formatPrice(row.mua)}
              onChange={(e) => setRowField(i, "mua", e.target.value)}
              placeholder="Mua"
            />
            <input
              value={formatPrice(row.ban)}
              onChange={(e) => setRowField(i, "ban", e.target.value)}
              placeholder="Bán"
            />
            <button
              className="btn-remove-row"
              onClick={() => removeRow(i)}
              title="Xóa hàng"
              disabled={rows.length <= 1}
            >
              ×
            </button>
          </div>
        ))}

        <button className="btn-add-row" onClick={addRow}>
          + Thêm loại vàng
        </button>

        {/* ── Shop info (collapsible) ── */}
        <button
          className="btn-toggle-shop-info"
          onClick={() => setShowShopInfo((v) => !v)}
          type="button"
        >
          {showShopInfo ? "▲ Ẩn thông tin tiệm" : "✏️ Chỉnh sửa thông tin tiệm"}
        </button>

        {showShopInfo && (
          <div className="shop-info-collapse">
            <div className="section-title">THÔNG TIN TIỆM</div>

            <div className="info-row">
              <label>Tên tiệm / Công ty</label>
              <input
                value={shopInfo.name}
                onChange={(e) => setShopField("name", e.target.value)}
              />
            </div>
            <div className="info-row">
              <label>Số điện thoại 1</label>
              <input
                value={shopInfo.phone1}
                onChange={(e) => setShopField("phone1", e.target.value)}
              />
            </div>
            <div className="info-row">
              <label>Số điện thoại 2</label>
              <input
                value={shopInfo.phone2}
                onChange={(e) => setShopField("phone2", e.target.value)}
              />
            </div>

            {/* Logo upload */}
            <div className="info-row">
              <label>Logo tiệm</label>
              <div className="logo-upload-area">
                {shopInfo.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={shopInfo.logoUrl}
                    alt="Logo"
                    className="logo-preview"
                  />
                )}
                <button
                  className="btn-add-row"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  type="button"
                >
                  {uploading
                    ? "Đang tải lên..."
                    : shopInfo.logoUrl
                      ? "Đổi logo"
                      : "📷 Tải logo lên"}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  style={{ display: "none" }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── Visibility toggle ── */}
        <div className="section-title">CÀI ĐẶT HIỂN THỊ</div>
        <div className="toggle-row">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            <span className="toggle-text">
              {isPublic
                ? "🌐 Công khai — Ai cũng xem được bảng giá"
                : "🔒 Riêng tư — Phải đăng nhập mới xem được"}
            </span>
          </label>
        </div>

        {/* ── Save & Reset ── */}
        <div style={{ display: "flex", gap: 12 }}>
          <button
            className="btn-save"
            onClick={handleSave}
            disabled={saving}
            style={{ flex: 1 }}
          >
            {saving ? "Đang lưu..." : "💾 Lưu & Cập Nhật Ngay"}
          </button>
        </div>

        {saveSuccess && (
          <div className="success-msg">
            ✅ Đã lưu! Bảng hiển thị cập nhật ngay lập tức.
          </div>
        )}

        {/* Display URL */}
        <div className="display-url-box">
          {slug ? (
            <a
              href={`/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-block",
                textDecoration: "none",
                textAlign: "center",
                padding: "12px 24px",
                background: "#1a73e8",
                color: "#fff",
                fontWeight: "bold",
                fontSize: 15,
                borderRadius: 8,
                width: "100%",
              }}
            >
              🔗 Xem trang bảng giá
            </a>
          ) : (
            <div style={{ color: "#ffa500", fontSize: 14 }}>
              ⚠️ Chưa có slug. Nhấn <strong>"💾 Lưu & Cập Nhật Ngay"</strong> để
              tự động tạo slug từ tên tiệm.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
