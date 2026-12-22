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

import { Box } from "@chakra-ui/react";
import {
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  useColorModeValue,
} from "@chakra-ui/react";
import { Accordion, VStack } from "@chakra-ui/react";
import ServicesCard from "../components/ServicesCard";
import ClubCard from "../components/clubs/ClubCard";
import DataState from "../components/DataState";
import { useUomData } from "../hooks/useUomData";
import { useScrollToTopOnLoad, useServices } from "../hooks"
export default function ServicesPage() {
  const services = useServices();
  const clubs = useUomData("clubs");
  useScrollToTopOnLoad();

  return (
    <Box>
      <Tabs
        fontFamily="Syne"
        variant="enclosed"
        colorScheme={useColorModeValue("#0050e0", "#f3f3f3")}
      >
        <TabList flex="1">
          {services.map((service) => {
            return <Tab key={service.tabName}>{service.tabName}</Tab>;
          })}
        </TabList>
        <TabPanels>
          {services.map(({ tabName, services, isClubs }) => {
            // Clubs are scraped from uom.gr (clubs.json) and open right here
            if (isClubs)
              return (
                <TabPanel key={tabName}>
                  <Accordion allowToggle display="flex" justifyContent="center">
                    <VStack w={{ sm: "100%", md: "90%", lg: "80%", "2xl": "60%", "3xl": "50%" }}>
                      <DataState loading={clubs.loading} failed={clubs.failed} />
                      {(clubs.data?.clubs ?? []).map((club) => (
                        <ClubCard club={club} key={club.url} />
                      ))}
                    </VStack>
                  </Accordion>
                </TabPanel>
              );
            return (
              <TabPanel key={tabName}>
                {services.map((service) => {
                  return <ServicesCard srv={service} key={service.url} />;
                })}
              </TabPanel>
            );
          })}
        </TabPanels>
      </Tabs>
    </Box>
  );
}
