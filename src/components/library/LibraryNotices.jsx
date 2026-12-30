import { Flex, Image, Text, useColorModeValue } from "@chakra-ui/react";
import { useUomData } from "../../hooks/useUomData";
import i18n from "../../i18n";

// The library posts changes to its hours (holidays, exams, summer) as news on
// lib.uom.gr, often as a poster. Scraped from there (library.json)
export default function LibraryNotices() {
  const border = useColorModeValue("#0050e0", "#f3f3f3");
  const library = useUomData("library").data;
  if (!library?.notices.length) return null;

  return (
    <Flex direction="column" gap={3} w="100%" fontFamily="Syne">
      <Text fontWeight="bold" fontSize={{ sm: "1.125rem", md: "1.25rem", lg: "1.375rem" }}>
        {i18n.t("library_hours_notices")}
      </Text>
      {library.notices.map((notice) => (
        <Flex key={notice.id} direction="column" gap={2} border="2px" borderColor={border} borderRadius="20" p={4}>
          <Text fontWeight="bold">{notice.title}</Text>
          {notice.text.map((line, index) => (
            <Text key={index}>{line}</Text>
          ))}
          {notice.images.map((src) => (
            <Image key={src} src={src} alt={notice.title} maxW="420px" w="100%" alignSelf="center" borderRadius="12px" />
          ))}
        </Flex>
      ))}
    </Flex>
  );
}
