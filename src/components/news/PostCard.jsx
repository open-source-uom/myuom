import {
  AccordionButton,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  Box,
  Button,
  Flex,
  Text,
  useColorModeValue,
} from "@chakra-ui/react";
import i18n from "../../i18n";

const formatDate = (iso) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");

// A post from uom.gr: its title & date, opening to its text and the files
// it links to (those stay on uom.gr)
export default function PostCard({ post }) {
  const border = useColorModeValue("#0050e0", "#f3f3f3");
  return (
    <Box w="100%" borderRadius="20" overflow="hidden" border="2px" borderColor={border}>
      <AccordionItem border="none">
        <AccordionButton _hover={{ bg: "transparent" }} gap={3} textAlign="left" fontFamily="Syne">
          <Flex direction="column" w="100%">
            <Text fontSize="sm" opacity={0.7}>
              {formatDate(post.date)}
            </Text>
            <Text fontWeight="bold" fontSize={{ sm: "0.875rem", md: "1rem", lg: "1.125rem" }}>
              {post.title}
            </Text>
          </Flex>
          <AccordionIcon />
        </AccordionButton>
        <AccordionPanel pb={5} fontFamily="Syne">
          {post.body ? (
            <Flex direction="column" gap={2}>
              {post.body.text.map((line, index) => (
                <Text key={index}>{line}</Text>
              ))}
              {[...post.body.files, ...post.body.links].length > 0 && (
                <Flex wrap="wrap" gap={2} pt={2}>
                  {[...post.body.files, ...post.body.links].map((file) => (
                    <Button
                      key={file.url}
                      as="a"
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      size="sm"
                      variant="outline"
                      borderColor={border}
                      whiteSpace="normal"
                      height="auto"
                      py={2}
                    >
                      {file.title}
                    </Button>
                  ))}
                </Flex>
              )}
            </Flex>
          ) : (
            // Its text comes with one of the next updates, until then it's on uom.gr
            <Button as="a" href={post.url} target="_blank" rel="noreferrer" size="sm" variant="outline" borderColor={border}>
              {i18n.t("read_on_uom")}
            </Button>
          )}
        </AccordionPanel>
      </AccordionItem>
    </Box>
  );
}
