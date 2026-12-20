import { apiUrl, useUomData } from "./useUomData";

// Scraped from each department's schedule pages on uom.gr, the files are
// copies published next to schedules.json
export const useScheduleData = (depCode) => {
  const { data } = useUomData("schedules");
  const department = data?.departments[depCode];
  if (!department) return null;
  const withUrls = (kind) =>
    department[kind] && { ...department[kind], files: department[kind].files.map((f) => ({ ...f, file: apiUrl(f.file) })) };
  return { semester: withUrls("semester"), exam: withUrls("exam") };
};
