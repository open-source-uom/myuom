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

import { Accordion, Flex, Text } from "@chakra-ui/react";
import PostCard from "../components/news/PostCard";
import DataState from "../components/DataState";
import { useUomData } from "../hooks/useUomData";
import { useDepName, useNews, useScrollToTopOnLoad } from "../hooks";
import i18n from "../i18n";

// The department's newest posts, scraped from its page on uom.gr (news.json)
export default function AnnouncementsPage() {
  useScrollToTopOnLoad();
  const { depCode, depName } = useDepName();
  const posts = useNews(depCode);
  const { loading, failed } = useUomData("news");

  return (
    <Flex direction="column" alignItems="center" px={{ sm: "1rem", lg: 0 }}>
      <Flex direction="column" alignItems="center" gap={3} w={{ sm: "100%", lg: "65%", xl: "60%" }}>
        {depName && <Text fontFamily="Syne">{depName}</Text>}
        <DataState loading={loading} failed={failed} />
        {!depCode ? (
          <Text fontFamily="Syne">{i18n.t("error_description")}</Text>
        ) : loading || failed ? null : !posts.length ? (
          // A department's posts come in on its turn of the hourly update
          <Text fontFamily="Syne" textAlign="center">
            {i18n.t("nothing_yet")}
          </Text>
        ) : (
          <Accordion allowToggle w="100%" display="flex" flexDirection="column" gap={3}>
            {posts.map((post) => (
              <PostCard post={post} key={post.id} />
            ))}
          </Accordion>
        )}
      </Flex>
    </Flex>
  );
}
