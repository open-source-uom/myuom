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

import { Button, Flex, Heading, Text, useColorModeValue } from "@chakra-ui/react";
import { useState } from "react";
import { useDepName, useScheduleData, useScrollToTopOnLoad } from "../hooks";
import PdfViewer from "../components/schedule/PdfViewer";
import DataState from "../components/DataState";
import { useUomData } from "../hooks/useUomData";
import i18n from "../i18n";

function Files({ files }) {
  const [selected, setSelected] = useState(0);
  const active = useColorModeValue("#0050e0", "#f3f3f3");
  const activeText = useColorModeValue("white", "black");

  return (
    <>
      {files.length > 1 && (
        <Flex wrap="wrap" gap={2} w="100%">
          {files.map((file, index) => (
            <Button
              key={file.file}
              size="sm"
              whiteSpace="normal"
              height="auto"
              py={2}
              textAlign="left"
              fontFamily="Syne"
              border="2px"
              borderColor={active}
              bg={index === selected ? active : "transparent"}
              color={index === selected ? activeText : "inherit"}
              _hover={{}}
              onClick={() => setSelected(index)}
            >
              {file.title}
            </Button>
          ))}
        </Flex>
      )}
      {files.length === 1 && (
        <Text alignSelf="start" fontFamily="Syne" fontWeight="semibold">
          {files[0].title}
        </Text>
      )}
      <PdfViewer url={files[selected].file} />
    </>
  );
}

// The schedules are copied from each department's page on uom.gr by the
// scraper and published with schedules.json, so they open right here
export default function SchedulePage({ examsProp }) {
  useScrollToTopOnLoad();
  const { depCode, depName } = useDepName();
  const scheduleData = useScheduleData(depCode);
  const { loading, failed } = useUomData("schedules");
  const kind = examsProp ? "exam" : "semester";
  const files = scheduleData?.[kind]?.files ?? [];

  return (
    <Flex direction="column" alignItems="center" px={{ sm: "1rem", lg: 0 }}>
      <Flex direction="column" alignItems="center" gap={4} w={{ sm: "100%", lg: "80%", "2xl": "65%" }}>
        <Heading fontFamily="Syne" textAlign="center" mt="1rem" fontSize={{ sm: 22, md: 26, lg: 30 }}>
          {i18n.t(examsProp ? "exams_schedule" : "course_schedule")}
        </Heading>
        {depName && <Text fontFamily="Syne">{depName}</Text>}
        <DataState loading={loading} failed={failed} />
        {loading || failed ? null : !depCode ? (
          <Text fontFamily="Syne">{i18n.t("error_description")}</Text>
        ) : files.length ? (
          <Files files={files} key={`${depCode}-${kind}`} />
        ) : (
          <Text fontFamily="Syne" textAlign="center">
            {i18n.t("no_schedule_yet")}
          </Text>
        )}
      </Flex>
    </Flex>
  );
}
