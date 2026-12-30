import React from "react";
import { RightArrowIcon } from "../../assets/icons";
import { Flex, Spacer, Heading, useColorModeValue } from "@chakra-ui/react";

const GuideButton = ({ text, guidePath, onClick }) => {
  return (
    <Flex
      align="center"
      color="red"
      paddingY={5}
      cursor="pointer"
      onClick={() => onClick(guidePath)}
      paddingX={4}
    >
      <Heading
        fontSize={{ sm: "1rem", md: "1.125rem", lg: "1.25rem" }}
        w="100%"
        color={useColorModeValue("black", "#f3f3f3")}
        fontWeight="mormal"
        fontFamily="Syne"
        userSelect="none"
      >
        {text}
      </Heading>
      <Spacer />
      <RightArrowIcon
        width={16}
        stroke={useColorModeValue("black", "#f3f3f3")}
      />
    </Flex>
  );
};

export default GuideButton;
