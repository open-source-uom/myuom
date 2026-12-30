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

import { Box, Image, Text, Accordion } from "@chakra-ui/react";
import membersData from "../assets/data/projectMembers";
import ProjectMembersCard from "../components/ProjectMembersCard";
import ContributorsCard from "../components/ContributorsCard";
import UoMLogo from "../assets/myUOMLogo.png";
import { SocialIcon } from "react-social-icons";
import i18n from "../i18n";
import { useEffect, useState } from "react";
import { useSocialMediaURLs } from "../hooks";
function AboutSettingsPage() {
  const SOCIAL_MEDIA_URLS = useSocialMediaURLs();
  const [contributors, setContributors] = useState([]);

    useEffect(() => {
        fetch('https://api.github.com/repos/open-source-uom/myuom/contributors')
            .then(response => response.json())
            .then(data => {
                const contributorsData = data.map(contributor => ({
                    name: contributor.login,
                    github: contributor.html_url,
                    img: contributor.avatar_url,
                    contributions: contributor.contributions
                }));
                setContributors(contributorsData);
            })
            .catch(console.error);
    }, []);
  return (
    <Box
      align="center"
      marginTop="1em"
      fontFamily="Syne"
      fontSize={{ sm: "0.747rem", md: "1rem", lg: "1.625rem", xl: "2rem" }}
    >
      <Image src={UoMLogo} width="200px" height="200px" />
      <Text marginTop="1em" marginBottom="2rem" fontSize={{ sm: "1.625rem", md: "1.875rem", lg: "2.125rem", xl: "2.375rem" }}>
        {i18n.t("about_title")}
        <br />
        {i18n.t("about_version")}
      </Text>
      <Text fontSize={{ sm: "1.0625rem", md: "1.3125rem", lg: "1.625rem", xl: "1.875rem" }}>
        @2025 OpenSourceUoM Team
        <br />
        All rights reserved.
        <br />
        <br />
      </Text>
      <Text fontSize={{ sm: "1.0625rem", md: "1.3125rem", lg: "1.625rem", xl: "1.875rem" }}>
        {i18n.t("about_find_us_on_socials")}
      </Text>
      <Box paddingTop="10px">
        <SocialIcon
          url={SOCIAL_MEDIA_URLS.facebook}
          style={{ marginRight: "0.5rem" }}
        />
        <SocialIcon
          url={SOCIAL_MEDIA_URLS.instagram}
          style={{ marginRight: "0.5rem" }}
        />
        <SocialIcon
          url={SOCIAL_MEDIA_URLS.youtube}
          style={{ marginRight: "0.5rem" }}
        />
        <SocialIcon
          url={SOCIAL_MEDIA_URLS.twitter}
          style={{ marginRight: "0.5rem" }}
        />
        <SocialIcon
          url={SOCIAL_MEDIA_URLS.LinkedIn}
          style={{ marginRight: "0.5rem" }}
        />
        <SocialIcon
          url={SOCIAL_MEDIA_URLS.github}
          style={{ marginRight: "0.5rem" }}
        />
        <SocialIcon
          url={SOCIAL_MEDIA_URLS.discord}
          style={{ marginRight: "0.5rem" }}
        />
      </Box>
      <Text
        fontSize={{ sm: "0.9375rem", md: "1.125rem", lg: "1.4375rem", xl: "1.6875rem" }}
        textAlign="center"
        mt="2rem"
        mx="2rem"
      >
        {i18n.t("about_project_members_title")}
      </Text>
      <Accordion allowToggle mt="1rem">
        {membersData.map((data) => (
          <ProjectMembersCard data={data} key={data.name} />
        ))}
      </Accordion>
      <Text
        fontSize={{ sm: "0.9375rem", md: "1.125rem", lg: "1.4375rem", xl: "1.6875rem" }}
        textAlign="center"
        mt="2rem"
        mx="2rem"
      >
        {i18n.t("about_project_contributor_title")}
      </Text>
      <Accordion allowToggle mt="1rem">
        {contributors.map((data) => (
            data.name === "dependabot[bot]" ? null : <ContributorsCard data={data} key={data.name} />
        ))}
      </Accordion>
    </Box>
  );
}

export default AboutSettingsPage;
