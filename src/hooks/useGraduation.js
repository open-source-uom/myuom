import { useUomData } from "./useUomData";

// Scraped from each department's graduation page on uom.gr
export const useGraduation = (depCode) => useUomData("graduation").data?.departments[depCode] ?? null;
