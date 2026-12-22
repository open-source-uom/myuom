import { useUomData } from "./useUomData";

// Scraped from each department's secretariat page on uom.gr
export const useSecretariat = (depCode) => useUomData("secretariats").data?.departments[depCode] ?? null;
