import type { Metadata } from "next";
import { ref, get } from "firebase/database";
import { db } from "@/lib/firebase";
import type { ShopData } from "@/lib/types";

type Props = {
  params: { slug: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = params;
  const baseUrl = "https://giavangvietnam.vercel.app";

  try {
    const slugSnap = await get(ref(db, `slugs/${slug}`));
    if (!slugSnap.exists()) {
      return { title: "Không tìm thấy tiệm" };
    }

    const uid = slugSnap.val() as string;
    const shopSnap = await get(ref(db, `shops/${uid}`));
    if (!shopSnap.exists()) {
      return { title: "Không tìm thấy tiệm" };
    }

    const data = shopSnap.val() as ShopData;
    const shopName = data.shopInfo?.name || "Tiệm Vàng";
    const title = `Giá Vàng ${shopName}`;
    const description = `Bảng giá vàng trực tuyến ${shopName}. Cập nhật giá vàng 9999, vàng 98, vàng tây liên tục theo thời gian thực.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${baseUrl}/${slug}`,
        siteName: "Giá Vàng Việt Nam",
        locale: "vi_VN",
        type: "website",
      },
      alternates: {
        canonical: `${baseUrl}/${slug}`,
      },
    };
  } catch {
    return {
      title: `Giá Vàng | ${slug}`,
      description: "Bảng giá vàng trực tuyến cập nhật liên tục.",
    };
  }
}

export default function SlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
