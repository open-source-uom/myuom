import { useUomData } from "./useUomData";

// Scraped from each department's home page on uom.gr
export const useNews = (depCode) => useUomData("news").data?.departments[depCode]?.posts ?? [];
