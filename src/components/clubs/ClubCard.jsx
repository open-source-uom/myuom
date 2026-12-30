import {
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Box,
  Button,
  Flex,
  Image,
  Avatar,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import STUDENT_CLUBS from "../../assets/data/StudentClubs";

const linkName = (url) => {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const known = { "facebook.com": "Facebook", "instagram.com": "Instagram", "linkedin.com": "LinkedIn", "x.com": "X", "twitter.com": "X", "youtube.com": "YouTube", "tiktok.com": "TikTok", "discord.gg": "Discord", "github.com": "GitHub" };
  return known[host] ?? host;
};

// What a club does & how to reach it, read from its page on uom.gr, with what
// StudentClubs.js keeps by hand for clubs uom.gr doesn't have it for
export default function ClubCard({ club }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("en") ? "en" : "el";
  const border = useColorModeValue("#0050e0", "#f3f3f3");
  const text = useColorModeValue("black", "white");
  const byHand = STUDENT_CLUBS[club.url] ?? {};
  const logo = club.logo ?? byHand.logo;
  const descriptions = club.description.el.length ? club.description : byHand.description ?? club.description;
  const description = descriptions[lang].length ? descriptions[lang] : descriptions.el;
  const links = [...new Set([...club.links, ...(byHand.links ?? [])])];

  return (
    <Box w="100%" borderRadius="20" overflow="hidden" border="2px" borderColor={border}>
      <AccordionItem border="none" w="100%">
        <AccordionButton _hover={{ bg: "transparent" }} gap={3} fontFamily="Syne" color={text} textAlign="left">
          <Image
            src={logo}
            fallback={<Avatar name={club.name} width="60px" height="60px" flexShrink={0} />}
            width="60px"
            height="60px"
            objectFit="contain"
            borderRadius="full"
            bg="white"
          />
          <Text w="100%" fontWeight="bold" fontSize={{ sm: "0.875rem", md: "1rem", lg: "1.125rem" }}>
            {club.name}
          </Text>
          <AccordionIcon />
        </AccordionButton>
        <AccordionPanel pb={5} fontFamily="Syne">
          <Flex direction="column" gap={3}>
            {description.map((paragraph, index) => (
              <Text key={index}>{paragraph}</Text>
            ))}
            {club.emails.map((email) => (
              <Text key={email} as="span" fontWeight="bold">
                {t("email")}&nbsp;
                <Text as="a" href={`mailto:${email}`} fontWeight="normal">
                  {email}
                </Text>
              </Text>
            ))}
            {links.length > 0 && (
              <Flex wrap="wrap" gap={2}>
                {links.map((url) => (
                  <Button key={url} as="a" href={url} target="_blank" rel="noreferrer" size="sm" variant="outline" borderColor={border}>
                    {linkName(url)}
                  </Button>
                ))}
              </Flex>
            )}
          </Flex>
        </AccordionPanel>
      </AccordionItem>
    </Box>
  );
}
