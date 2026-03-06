# 🏆 Hệ Thống Bảng Giá Vàng Trực Tuyến (Multi-Tenant Gold Price Board)

## Giới thiệu

Đây là hệ thống **bảng giá vàng trực tuyến dành cho các tiệm vàng**, cho phép mỗi tiệm vàng tạo và quản lý bảng giá của riêng mình và hiển thị công khai trên internet theo **thời gian thực (real-time)**.

Hệ thống được thiết kế theo mô hình **Multi-Tenant**, nghĩa là **một nền tảng duy nhất phục vụ cho nhiều tiệm vàng khác nhau**, mỗi tiệm có:

* Tài khoản quản lý riêng
* Dữ liệu bảng giá riêng
* URL hiển thị bảng giá riêng

Ví dụ:

```
/                     → Trang đăng nhập / quản lý
/hieu-vang-cuoc      → Bảng giá công khai của tiệm
/hieu-vang-kim-phuoc
/hieu-vang-thanh-dat
```

Bảng giá có thể được mở trên:

* TV trong tiệm
* màn hình LED
* máy tính bảng
* điện thoại
* website

và **tự động cập nhật khi chủ tiệm thay đổi giá** mà không cần tải lại trang.

---

# Mục tiêu của hệ thống

Trong thực tế, nhiều tiệm vàng hiện nay vẫn sử dụng:

* bảng **LED cố định**
* bảng **ALU in sẵn**
* thay giá **thủ công**

Những phương pháp này có nhiều hạn chế:

* Khó cập nhật giá nhanh
* Không thể cập nhật từ xa
* Không hiển thị được trên internet
* Không có lịch sử giá
* Không hỗ trợ nhiều màn hình

Hệ thống này được xây dựng để:

* **Số hoá bảng giá vàng**
* Cho phép **cập nhật giá từ xa bằng điện thoại**
* Hiển thị bảng giá **real-time trên nhiều thiết bị**
* Tăng **tính chuyên nghiệp và hiện đại** cho tiệm vàng
* Tăng **khả năng nhận diện thương hiệu**

---

# Lợi ích so với bảng LED / ALU truyền thống

## 1. Tăng tính chuyên nghiệp

Bảng giá truyền thống:

* Giá phải thay thủ công
* Không đồng bộ giữa các màn hình
* Khó cập nhật nhanh khi giá biến động

Với hệ thống này:

* Chủ tiệm chỉ cần **chỉnh giá trên điện thoại**
* Mọi màn hình hiển thị **tự động cập nhật ngay lập tức**
* Không cần thay bảng hoặc chỉnh LED

Điều này giúp:

* Tiệm vàng vận hành **chuyên nghiệp hơn**
* Thông tin **luôn chính xác và cập nhật**

---

## 2. Cập nhật giá từ xa

Chủ tiệm có thể:

* cập nhật giá tại nhà
* cập nhật khi đi công tác
* cập nhật ngay khi thị trường biến động

Chỉ cần:

```
đăng nhập → chỉnh giá → lưu
```

Màn hình trong tiệm sẽ **tự động thay đổi ngay lập tức**.

---

## 3. Công khai bảng giá cho khách hàng

Hệ thống cho phép **public bảng giá ra internet**.

Ví dụ:

```
https://website.com/hieu-vang-cuoc
```

Khách hàng có thể:

* xem giá vàng trước khi đến tiệm
* tra cứu trên điện thoại
* theo dõi biến động giá

Điều này giúp:

* tăng **độ minh bạch**
* tạo **niềm tin với khách hàng**

---

## 4. Tăng độ nhận diện thương hiệu

Mỗi tiệm vàng có:

* URL riêng
* logo riêng
* bảng giá riêng

Ví dụ:

```
/hieu-vang-cuoc
```

Khi khách hàng:

* tìm kiếm
* chia sẻ link
* xem bảng giá

thì **tên tiệm vàng sẽ được hiển thị liên tục**, giúp:

* tăng **brand awareness**
* tăng **nhận diện thương hiệu trên internet**

---

## 5. Hiển thị trên nhiều thiết bị

Bảng giá có thể mở trên:

* TV
* màn hình LED
* laptop
* tablet
* điện thoại

Và hoạt động giống **bảng giá điện tử chuyên nghiệp**.

---

# Các chức năng chính

## 1. Đăng ký tiệm vàng

Chủ tiệm có thể tạo tài khoản bằng:

* Email
* Mật khẩu

Thông tin đăng ký:

* Tên tiệm
* Email
* Mật khẩu
* Số điện thoại
* Logo tiệm

Sau khi đăng ký, hệ thống sẽ:

* tạo **ID tiệm**
* sinh **URL bảng giá**

Ví dụ:

```
Tên tiệm: Hiệu Vàng Cước
URL: /hieu-vang-cuoc
```

---

# 2. Quản lý bảng giá vàng

Chủ tiệm có thể:

* thêm loại vàng
* chỉnh sửa giá
* xoá loại vàng

Ví dụ:

| Loại vàng | Giá mua    | Giá bán    |
| --------- | ---------- | ---------- |
| SJC       | 78,000,000 | 79,000,000 |
| 9999      | 76,000,000 | 77,000,000 |
| 18K       | 55,000,000 | 57,000,000 |

Sau khi nhấn **Lưu**, hệ thống sẽ cập nhật ngay.

---

# 3. Cập nhật giá theo thời gian thực

Hệ thống sử dụng **Realtime Database**.

Khi giá được thay đổi:

1. dữ liệu được ghi vào database
2. mọi thiết bị đang mở bảng giá nhận sự kiện
3. bảng giá tự động cập nhật

➡ Không cần refresh trang.

---

# 4. Trang bảng giá công khai

Mỗi tiệm có một trang bảng giá riêng:

```
/ten-tiem
```

Trang này hiển thị:

* logo tiệm
* tên tiệm
* số điện thoại
* bảng giá vàng
* thời gian cập nhật gần nhất

Thiết kế bảng lớn để:

* dễ đọc
* phù hợp hiển thị trên TV

---

# 5. Upload logo tiệm vàng

Chủ tiệm có thể:

* tải lên logo
* thay đổi logo bất cứ lúc nào

Logo sẽ hiển thị trên bảng giá giúp:

* tăng nhận diện thương hiệu
* tạo sự chuyên nghiệp.

---

# 6. Lịch sử cập nhật giá

Hệ thống lưu lại mỗi lần thay đổi giá:

* thời gian cập nhật
* giá cũ
* giá mới

Điều này giúp:

* theo dõi biến động giá
* tra cứu lịch sử giá

---

# Kiến trúc công nghệ

## Frontend

* Next.js 14
* React
* TailwindCSS

## Backend / Cloud

* Firebase Realtime Database
* Firebase Authentication
* Firebase Storage

## Deploy

* Vercel

---

# Kiến trúc hệ thống

```
User (Chủ tiệm)
        │
        │ chỉnh giá
        ▼
Next.js Web App
        │
        ▼
Firebase Realtime Database
        │
        ▼
TV / Màn hình / Điện thoại
(tự động cập nhật)
```

---

# Tính năng nổi bật

* Multi-tenant (nhiều tiệm vàng)
* Real-time update
* URL riêng cho mỗi tiệm
* Upload logo
* Quản lý bảng giá linh hoạt
* Công khai hoặc riêng tư bảng giá
* Lịch sử cập nhật giá

---

# Khả năng mở rộng

Trong tương lai hệ thống có thể phát triển thêm:

* biểu đồ giá vàng
* nhiều theme bảng giá
* API giá vàng
* quảng cáo trên bảng giá
* kết nối nhiều chi nhánh tiệm vàng

---

# Ý nghĩa thực tế

Hệ thống giúp các tiệm vàng:

* **chuyển đổi số trong quản lý bảng giá**
* **giảm thao tác thủ công**
* **tăng tính chuyên nghiệp**
* **tăng khả năng tiếp cận khách hàng online**

Đây có thể phát triển thành **nền tảng SaaS cung cấp bảng giá vàng cho nhiều tiệm vàng trên toàn quốc**.
