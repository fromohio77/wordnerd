import { useWindowDimensions, View } from "react-native";
import { AddForm } from "@/components/AddForm";
import { RealSentences } from "@/components/RealSentences";
import { Recommendations } from "@/components/Recommendations";
import { ReviewCarousel } from "@/components/ReviewCarousel";
import { Box, H2 } from "@/components/ui";

export default function Home() {
  const { width } = useWindowDimensions();
  const two = width >= 1100;
  return (
    <View>
      <ReviewCarousel />
      <View style={{ flexDirection: two ? "row" : "column", gap: 20, alignItems: "flex-start" }}>
        <View style={{ flex: 1, width: "100%" }}><Recommendations /></View>
        <View style={{ flex: 1, width: "100%" }}>
          <View style={{ gap: 20 }}>
            <Box>
              <H2>새로운 단어/표현 추가</H2>
              <AddForm />
            </Box>
            <RealSentences />
          </View>
        </View>
      </View>
    </View>
  );
}
