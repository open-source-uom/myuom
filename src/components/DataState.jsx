import { Spinner, Text } from "@chakra-ui/react";
import i18n from "../i18n";

// For data fetched from the uom.gr data on GitHub Pages: a spinner the first
// time it loads, a note if it couldn't be loaded and we have nothing to show
export default function DataState({ loading, failed }) {
  if (loading) return <Spinner my={8} />;
  if (failed)
    return (
      <Text fontFamily="Syne" textAlign="center" my={8}>
        {i18n.t("data_failed")}
      </Text>
    );
  return null;
}
