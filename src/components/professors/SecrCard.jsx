/*
  MIT License

  Copyright (c) 2025 Open Source  UOM

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.

  Made by Open Source UoM (https://opensource.uom.gr)

  Project members:
    -Apostolidis
    -Davios
    -Iosifidis
    -Konstantinidis
    -Mpakalis
    -Nasis
    -Omiliades
    -Patsouras
    -Fakidis

*/

import {
  AccordionItem,
  AccordionButton,
  AccordionIcon,
  AccordionPanel,
  Box,
  Button,
  useDisclosure,
  Image,
  Text,
  useColorModeValue,
  Flex,
} from "@chakra-ui/react";
import { useTranslation } from 'react-i18next';
// import { EmailIcon } from "@chakra-ui/icons";
import i18n from "../../i18n";
// Splits a line around emails so they can be tapped
const EMAIL = /([\w.-]+@[\w-]+(?:\.[\w-]+)+)/;

export default function SecrCard({ data, lines }) {

  const { isOpen, onOpen, onClose } = useDisclosure();
  return (
    <Box
      w="100%"
      borderRadius="20"
      overflow="hidden"
      border="2px"
      borderColor={useColorModeValue("#0050e0", "#f3f3f3")}
      mb="1rem"
    >
      <AccordionItem border="none" w="100%">
        <Flex>
          <AccordionButton
            display="flex"
            direction="row"
            alignItems="center"
            justifyContent="start"
            _hover={{ bg: "transparent" }}
            w="100%"
            h="100%"
            outline="none"
            textAlign="left"
            bgColor="transparent"
            color={useColorModeValue("black", "white")}
            fontFamily="Syne"
            border="none"
            alt="profPic"
            overflow="hidden"
            gap={3}
          >
            <Text
              w="100%"
              display="flex"
              direction="row"
              alignItems="center"
              justifyContent="start"
              fontWeight="bold"
              fontSize={{ sm: "0.875rem", md: "1rem", lg: "1.125rem" }}
            >
              {i18n.t("grammateia")} {data.name}
            </Text>
            <AccordionIcon />
          </AccordionButton>
        </Flex>
        <AccordionPanel bgColor="transparent" pb={5} textAlign="center">
          <Flex direction="column" alignItems="start" fontFamily="Syne" gap={1} textAlign="left">
            {lines ? (
              // As the secretariat writes it on its page on uom.gr
              lines.map((line, index) => (
                <Text key={index}>
                  {line.split(EMAIL).map((part, i) =>
                    EMAIL.test(part) ? (
                      <Text as="a" href={`mailto:${part}`} key={i} textDecoration="underline">
                        {part}
                      </Text>
                    ) : (
                      part
                    )
                  )}
                </Text>
              ))
            ) : (
              <>
                <Text as="span" fontWeight="bold">
                  {i18n.t("tilefono")}&nbsp;
                  <Text fontWeight="normal" as="span">
                    {data.tel}
                  </Text>
                </Text>
                <Text as="span" fontWeight="bold">
                  {i18n.t("email")}&nbsp;
                  <Text fontWeight="normal" as="span">
                    {data.email}
                  </Text>
                </Text>
              </>
            )}
          </Flex>
        </AccordionPanel>
      </AccordionItem>
    </Box>
  );
}
