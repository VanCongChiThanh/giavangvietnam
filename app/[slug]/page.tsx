"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ref, onValue, get } from "firebase/database";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { db, auth } from "@/lib/firebase";
import type { PriceRow, ShopInfo, ShopData } from "@/lib/types";
import { toArray, formatPrice } from "@/lib/types";

type Status = "loading" | "not-found" | "private" | "ok";

export default function ShopDisplayPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [status, setStatus] = useState<Status>("loading");
  const [shopData, setShopData] = useState<ShopData | null>(null);
  const [currentTime, setCurrentTime] = useState("");

  // Private shop login
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Auth listener
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  // Resolve slug → uid → listen to shop data
  useEffect(() => {
    let unsubShop: (() => void) | undefined;

    (async () => {
      // Lookup uid from slug
      const slugSnap = await get(ref(db, `slugs/${slug}`));
      if (!slugSnap.exists()) {
        setStatus("not-found");
        return;
      }
      const uid = slugSnap.val() as string;

      // Listen to shop data
      unsubShop = onValue(ref(db, `shops/${uid}`), (snap) => {
        const val = snap.val() as ShopData | null;
        if (!val) {
          setStatus("not-found");
          return;
        }
        setShopData({
          ...val,
          rows: toArray<PriceRow>(val.rows),
          shopInfo: val.shopInfo || {
            name: "",
            phone1: "",
            phone2: "",
            logoUrl: "",
          },
        });

        // Check visibility
        if (val.isPublic === false) {
          setStatus("private");
        } else {
          setStatus("ok");
        }
      });
    })();

    return () => unsubShop?.();
  }, [slug]);

  // Clock
  useEffect(() => {
    const tick = () => setCurrentTime(new Date().toLocaleTimeString("vi-VN"));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  // ── Loading ────────────────────────────────────────────────────────────────

  if (status === "loading") {
    return (
      <div
        className="board"
        style={{ alignItems: "center", justifyContent: "center" }}
      >
        <div style={{ color: "#ffd700", fontSize: 24 }}>Đang tải...</div>
      </div>
    );
  }

  // ── Not found ──────────────────────────────────────────────────────────────

  if (status === "not-found") {
    return (
      <div
        className="board"
        style={{ alignItems: "center", justifyContent: "center" }}
      >
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
          <div style={{ fontSize: 24, color: "#ffd700" }}>
            Không tìm thấy tiệm vàng
          </div>
          <div style={{ color: "#999", marginTop: 8 }}>
            Đường dẫn /{slug} không tồn tại
          </div>
        </div>
      </div>
    );
  }

  // ── Private — need login ───────────────────────────────────────────────────

  if (status === "private" && !user) {
    const handlePrivateLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoginErr("");
      setLoginLoading(true);
      try {
        await signInWithEmailAndPassword(auth, email, password);
      } catch {
        setLoginErr("Email hoặc mật khẩu không đúng");
      } finally {
        setLoginLoading(false);
      }
    };

    return (
      <div className="admin-page">
        <div className="login-box">
          <h2>🔒 Bảng giá riêng tư</h2>
          <p>
            Đăng nhập để xem bảng giá của{" "}
            {shopData?.shopInfo?.name || "tiệm này"}
          </p>
          <form onSubmit={handlePrivateLogin}>
            {loginErr && <div className="error-msg">{loginErr}</div>}
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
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
              {loginLoading ? "Đang xử lý..." : "Xem bảng giá"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── Display board ──────────────────────────────────────────────────────────

  if (!shopData) return null;

  const { shopInfo, rows, lastUpdate } = shopData;

  const lastUpdateStr = lastUpdate
    ? new Date(lastUpdate).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "--:--";

  return (
    <div className="board">
      <header className="board-header">
        <div className="board-header-top">
          {shopInfo.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shopInfo.logoUrl} alt="Logo" className="board-logo" />
          ) : (
            <div className="board-logo-placeholder" />
          )}

          <div className="board-header-text">
            <div className="board-shop-name">{shopInfo.name}</div>
            <div className="board-title">BẢNG GIÁ VÀNG HÔM NAY</div>
          </div>

          <div className="board-phone-box">
            {shopInfo.phone1 && <div>📞 {shopInfo.phone1}</div>}
            {shopInfo.phone2 && <div>📞 {shopInfo.phone2}</div>}
          </div>
        </div>

        <div className="board-time-info">
          Ngày/Giờ:&nbsp;<strong>{currentTime}</strong>&nbsp;|&nbsp;Cập
          nhật:&nbsp;
          <strong>{lastUpdateStr}</strong>
        </div>
      </header>

      <table className="board-table">
        <thead>
          <tr>
            <th>LOẠI VÀNG</th>
            <th>MUA VÀO</th>
            <th>BÁN RA</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row: PriceRow, i: number) => (
            <tr key={i}>
              <td className="td-type">{row.label}</td>
              <td className="td-price">{formatPrice(row.mua)}</td>
              <td className="td-price">{formatPrice(row.ban)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
