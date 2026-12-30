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

import { SearchIcon } from "@chakra-ui/icons";
import {
  Input,
  InputGroup,
  InputLeftElement,
  Text,
  VStack,
  useColorModeValue,
} from "@chakra-ui/react";
import { Fragment, useState } from "react";
import {
  useDepName,
  useProfessors,
  useScrollToTopOnLoad,
  useSecretary,
  useSecretariat,
} from "../../hooks";
import i18n from "../../i18n.js";
import ProfComponent from "./ProfCard.jsx";
import DataState from "../DataState.jsx";
import { useUomData } from "../../hooks/useUomData";
import SecrCard from "./SecrCard.jsx";

const formatString = (string) =>
  string
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}| /gu, "");

function profsFilter(prof, searchTerm) {
  const formattedFirstName = formatString(prof.fname);
  const formattedLastName = formatString(prof.lname);
  const formattedSearchTerm = formatString(searchTerm);
  const searchTermCorrespondsToProfName =
    formattedFirstName
      .concat(formattedLastName)
      .includes(formattedSearchTerm) ||
    formattedLastName.concat(formattedFirstName).includes(formattedSearchTerm);
  if (searchTermCorrespondsToProfName) return true;
  if (prof.email.includes(searchTerm)) return true;
}

function searchProfessorsOfDepartment(searchTerm, profArray) {
  if (!searchTerm) return profArray;
  return profArray.filter((prof) => profsFilter(prof, searchTerm));
}
export default function ProfList() {
  useScrollToTopOnLoad();
  const { depName, depCode } = useDepName();
  const [searchTerm, setSearchTerm] = useState("");
  const secretary = useSecretary(depName);
  const secretariat = useSecretariat(depCode);
  const profArray = useProfessors(depCode);
  const { loading, failed } = useUomData("staff");
  const filteredArray = searchProfessorsOfDepartment(searchTerm, profArray);
  const byRank = [];
  for (const prof of filteredArray) {
    const group = byRank.find((g) => g.rank === prof.rank);
    if (group) group.profs.push(prof);
    else byRank.push({ rank: prof.rank, profs: [prof] });
  }
  return (
    <VStack>
      {/* <input type="text" onChange={onTextChangeHandler} /> */}
      {secretary && <SecrCard data={secretary} lines={secretariat?.lines} key={secretary.tel} />}
      <InputGroup w="100%" mb="1rem">
        <InputLeftElement
          pointerEvents="none"
          children={
            <SearchIcon color={useColorModeValue("black", "#f3f3f3")} />
          }
        />
        <Input
          fontFamily="Syne"
          type="text"
          placeholder={i18n.t("searchProf")}
          onChange={(e) => setSearchTerm(e.target.value)}
          borderRadius={"2rem"}
          focusBorderColor="initial"
          color={useColorModeValue("black", "#f3f3f3")}
        />
      </InputGroup>

      <DataState loading={loading} failed={failed} />
      {loading || failed ? null : filteredArray.length ? (
        byRank.map(({ rank, profs }) => (
          <Fragment key={rank}>
            <Text
              alignSelf="start"
              fontFamily="Syne"
              fontWeight="bold"
              fontSize={{ sm: "1.125rem", md: "1.25rem", lg: "1.375rem" }}
              pt="0.5rem"
            >
              {rank}
            </Text>
            {profs.map((prof) => (
              <ProfComponent prof={prof} key={prof.id} />
            ))}
          </Fragment>
        ))
      ) : (
        <Text as="h1" fontFamily="Syne">
          {i18n.t("noResults")}
        </Text>
      )}
    </VStack>
  );
}
