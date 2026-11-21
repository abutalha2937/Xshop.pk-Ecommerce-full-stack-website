import type { Metadata } from "next";
import HomeSections from "@/components/homepage/HomeSections";

export const metadata: Metadata = {
  title: "XSHOP.PK | Pakistan's Premier Mobile Stands, Audio & Smart Tech Store",
};

export default function HomePage() {
  return <HomeSections />;
}
