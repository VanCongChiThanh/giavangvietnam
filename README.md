# 🏆 Bảng Giá Vàng – Hệ Thống Multi-Tenant

Mỗi tiệm vàng đăng ký → có URL riêng để hiển thị giá (VD: `/hieu-vang-cuoc`)

- **`/`** — Đăng nhập / Đăng ký tiệm mới + Quản lý bảng giá
- **`/ten-tiem`** — Bảng giá công khai (TV/màn chiếu, real-time)

Tech stack: **Next.js 14 + Firebase Realtime Database + Firebase Auth + Firebase Storage**

---

## 1. Tạo Firebase Project

1. Vào https://console.firebase.google.com → **Add project**
2. Đặt tên project, tắt Google Analytics (tùy chọn) → **Create project**

---

## 2. Bật Realtime Database

1. Trong Firebase Console → **Build → Realtime Database → Create Database**
2. Chọn vị trí **asia-southeast1 (Singapore)** (gần VN, nhanh nhất)
3. Bắt đầu ở **test mode** (tạm thời, sẽ sửa rules sau)

---

## 3. Cấu hình Security Rules

Trong Realtime Database → tab **Rules**, dán vào:

```json
{
  "rules": {
    "shops": {
      "$uid": {
        ".read": true,
        ".write": "auth != null && auth.uid === $uid"
      }
    },
    "slugs": {
      ".read": true,
      ".write": "auth != null"
    }
  }
}
```

→ Ai cũng đọc được (bảng hiển thị). Mỗi chủ tiệm chỉ ghi được dữ liệu của mình.

---

## 3.5 Bật Firebase Storage

1. **Build → Storage → Get started** → chọn production mode → **Done**
2. Vào tab **Rules**, sửa thành:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /logos/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId
                   && request.resource.size < 5 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
  }
}
```

## 4. Bật Authentication

1. **Build → Authentication → Get started**
2. Chọn tab **Sign-in method** → bật **Email/Password**
3. Không cần tạo user thủ công — chủ tiệm tự đăng ký trên web

---

## 5. Lấy Firebase Config

1. **Project Settings** (biểu tượng răng cưa) → tab **General**
2. Kéo xuống **Your apps** → click icon `</>` (Web) → đặt tên app → **Register**
3. Copy object `firebaseConfig` (sẽ dùng ở bước 6)

---

## 6. Cấu hình môi trường local

```bash
# Trong thư mục gold-price-app
copy .env.local.example .env.local
```

Mở `.env.local` và điền từng giá trị từ `firebaseConfig`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=ten-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://ten-project-default-rtdb.asia-southeast1.firebasedatabase.app
NEXT_PUBLIC_FIREBASE_PROJECT_ID=ten-project
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=ten-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123
```

> ⚠️ `NEXT_PUBLIC_FIREBASE_DATABASE_URL` thường **không có sẵn** trong `firebaseConfig` — hãy vào
> **Realtime Database** và copy URL ở đầu trang (dạng `https://...-default-rtdb.asia-southeast1.firebasedatabase.app`)

---

## 7. Chạy Local

```bash
cd gold-price-app
npm install
npm run dev
```

- Đăng nhập / Đăng ký: http://localhost:3000
- Bảng giá (ví dụ): http://localhost:3000/hieu-vang-cuoc

---

## 8. Deploy lên Vercel

### Cách 1: Vercel CLI (nhanh nhất)

```bash
npm install -g vercel
vercel
```

Làm theo hướng dẫn, Vercel sẽ tự detect Next.js.

### Cách 2: GitHub + Vercel Dashboard

1. Push code lên GitHub
2. Vào https://vercel.com → **New Project** → Import repo
3. Vercel tự build và deploy

### Thêm Environment Variables trên Vercel

Sau khi import project, vào **Settings → Environment Variables** và thêm toàn bộ các biến trong `.env.local` (7 biến `NEXT_PUBLIC_FIREBASE_*`).

---

## Cách sử dụng

### Đăng ký tiệm mới

1. Vào `https://your-app.vercel.app/`
2. Nhấn **Chưa có tài khoản? Đăng ký tiệm mới**
3. Nhập email, mật khẩu, tên tiệm → hệ thống tạo URL tự động
4. VD: Tên tiệm "Hiệu Vàng Cước" → URL `/hieu-vang-cuoc`

### Cập nhật giá hàng ngày

1. Vào `/` trên điện thoại → đăng nhập
2. Sửa giá, thêm/xóa loại vàng, đổi logo...
3. Nhấn **Lưu & Cập Nhật Ngay**
4. Màn hình TV (mở `/hieu-vang-cuoc`) tự cập nhật real-time

### Bảng hiển thị

| URL         | Dùng cho                   |
| ----------- | -------------------------- |
| `/`         | Chủ tiệm đăng nhập quản lý |
| `/ten-tiem` | TV/màn chiếu hiển thị giá  |

---

## Tính năng

- ✅ Multi-tenant: nhiều tiệm, mỗi tiệm 1 URL riêng
- ✅ Real-time: cập nhật giá từ xa, không cần reload
- ✅ Upload logo trực tiếp (Firebase Storage)
- ✅ Thêm / xóa loại vàng linh hoạt
- ✅ Sửa tên tiệm, số điện thoại
- ✅ Công khai / Riêng tư: chọn ai được xem bảng giá
- ✅ Bảo mật: mỗi chủ tiệm chỉ sửa được dữ liệu của mình

## Tính năng thêm sau

- [ ] Chọn theme màu sắc khác
- [ ] Lịch sử cập nhật giá
