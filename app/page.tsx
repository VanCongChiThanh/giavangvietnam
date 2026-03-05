"use client";

import { useState, useEffect, useRef } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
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
import { toArray, toSlug } from "@/lib/types";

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

  // Login / Register
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopNameInput, setShopNameInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Editor
  const [rows, setRows] = useState<PriceRow[]>(DEFAULT_ROWS);
  const [shopInfo, setShopInfoState] = useState<ShopInfo>(DEFAULT_SHOP_INFO);
  const [slug, setSlug] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploading, setUploading] = useState(false);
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    if (!shopNameInput.trim()) {
      setLoginError("Vui lòng nhập tên tiệm");
      return;
    }

    const newSlug = toSlug(shopNameInput);
    if (!newSlug) {
      setLoginError("Tên tiệm không hợp lệ");
      return;
    }

    // Check slug uniqueness
    const existing = await get(ref(db, `slugs/${newSlug}`));
    if (existing.exists()) {
      setLoginError(
        `Đường dẫn "${newSlug}" đã được sử dụng. Hãy chọn tên tiệm khác.`,
      );
      return;
    }

    setLoginLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      // Create shop entry
      await set(ref(db, `shops/${cred.user.uid}`), {
        slug: newSlug,
        rows: DEFAULT_ROWS,
        shopInfo: { ...DEFAULT_SHOP_INFO, name: shopNameInput.trim() },
        isPublic: true,
        lastUpdate: Date.now(),
        ownerUid: cred.user.uid,
      });
      // Create slug → uid lookup
      await set(ref(db, `slugs/${newSlug}`), cred.user.uid);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("email-already-in-use")) {
        setLoginError("Email này đã được đăng ký");
      } else if (msg.includes("weak-password")) {
        setLoginError("Mật khẩu phải ít nhất 6 ký tự");
      } else {
        setLoginError("Đăng ký thất bại. Thử lại.");
      }
    } finally {
      setLoginLoading(false);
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
          const existing = await get(ref(db, `slugs/${currentSlug}`));
          if (existing.exists() && existing.val() !== user.uid) {
            alert(
              `Đường dẫn "${currentSlug}" đã được sử dụng. Hãy đổi tên tiệm.`,
            );
            setSaving(false);
            return;
          }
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
          <h2>🏆 {isRegister ? "Đăng Ký Tiệm" : "Đăng Nhập"}</h2>
          <p>Hệ thống bảng giá vàng trực tuyến</p>
          <form onSubmit={isRegister ? handleRegister : handleLogin}>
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
              placeholder="Mật khẩu (tối thiểu 6 ký tự)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {isRegister && (
              <>
                <input
                  type="text"
                  placeholder="Tên tiệm (VD: Hiệu Vàng Cước)"
                  value={shopNameInput}
                  onChange={(e) => setShopNameInput(e.target.value)}
                  required
                />
                {shopNameInput && (
                  <div className="slug-preview">
                    URL bảng giá: <strong>/{toSlug(shopNameInput)}</strong>
                  </div>
                )}
              </>
            )}
            <button
              type="submit"
              className="btn-primary"
              disabled={loginLoading}
            >
              {loginLoading
                ? "Đang xử lý..."
                : isRegister
                  ? "Đăng Ký"
                  : "Đăng Nhập"}
            </button>
          </form>
          <button
            className="btn-toggle-mode"
            onClick={() => {
              setIsRegister(!isRegister);
              setLoginError("");
            }}
          >
            {isRegister
              ? "Đã có tài khoản? Đăng nhập"
              : "Chưa có tài khoản? Đăng ký tiệm mới"}
          </button>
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
          <button className="btn-logout" onClick={() => signOut(auth)}>
            Đăng xuất
          </button>
        </div>
        <div className="admin-subtitle">{user.email}</div>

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
              value={row.mua}
              onChange={(e) => setRowField(i, "mua", e.target.value)}
              placeholder="Mua"
            />
            <input
              value={row.ban}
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

        {/* ── Shop info ── */}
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
              <img src={shopInfo.logoUrl} alt="Logo" className="logo-preview" />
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

        {/* ── Save ── */}
        <button className="btn-save" onClick={handleSave} disabled={saving}>
          {saving ? "Đang lưu..." : "💾 Lưu & Cập Nhật Ngay"}
        </button>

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
