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

import { Accordion, Button, Flex, Text, useColorModeValue } from "@chakra-ui/react";
import PostCard from "../components/news/PostCard";
import DataState from "../components/DataState";
import { useUomData } from "../hooks/useUomData";
import { useDepName, useGraduation, useScrollToTopOnLoad } from "../hooks";
import i18n from "../i18n";

// Some departments post about graduation as news, others keep a page about
// it, scraped from uom.gr (graduation.json)
export default function GraduationPage() {
  useScrollToTopOnLoad();
  const { depCode, depName } = useDepName();
  const graduation = useGraduation(depCode);
  const { loading, failed } = useUomData("graduation");
  const border = useColorModeValue("#0050e0", "#f3f3f3");

  return (
    <Flex direction="column" alignItems="center" px={{ sm: "1rem", lg: 0 }}>
      <Flex direction="column" alignItems="center" gap={3} w={{ sm: "100%", lg: "65%", xl: "60%" }}>
        {depName && <Text fontFamily="Syne">{depName}</Text>}
        {!depCode && <Text fontFamily="Syne">{i18n.t("graduation_description")}</Text>}
        <DataState loading={loading} failed={failed} />
        {depCode && !loading && !failed && !graduation?.posts.length && !graduation?.page && (
          // A department's page comes in on its turn of the hourly update
          <Text fontFamily="Syne" textAlign="center">
            {i18n.t("nothing_yet")}
          </Text>
        )}
        {graduation?.posts.length > 0 && (
          <Accordion allowToggle w="100%" display="flex" flexDirection="column" gap={3}>
            {graduation.posts.map((post) => (
              <PostCard post={post} key={post.id} />
            ))}
          </Accordion>
        )}
        {graduation?.page && (
          <Flex direction="column" gap={2} w="100%" fontFamily="Syne" border="2px" borderColor={border} borderRadius="20" p={5}>
            {graduation.page.title && <Text fontWeight="bold">{graduation.page.title}</Text>}
            {graduation.page.text.map((line, index) => (
              <Text key={index}>{line}</Text>
            ))}
            {[...graduation.page.files, ...graduation.page.links].length > 0 && (
              <Flex wrap="wrap" gap={2} pt={2}>
                {[...graduation.page.files, ...graduation.page.links].map((file) => (
                  <Button key={file.url} as="a" href={file.url} target="_blank" rel="noreferrer" size="sm" variant="outline" borderColor={border} whiteSpace="normal" height="auto" py={2}>
                    {file.title}
                  </Button>
                ))}
              </Flex>
            )}
          </Flex>
        )}
      </Flex>
    </Flex>
  );
}
