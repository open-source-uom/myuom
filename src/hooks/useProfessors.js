import { useTranslation } from "react-i18next";
import offices from "../assets/data/professors/offices";
import { useUomData } from "./useUomData";

// staff.json is scraped from each department's staff page on uom.gr,
// offices aren't listed there so they come from offices.js
export const useProfessors = (depCode) => {
  const { i18n } = useTranslation();
  const { data } = useUomData("staff");
  const lang = i18n.language?.startsWith("en") ? "en" : "el";
  const members = data?.departments[depCode]?.members ?? [];

  return members.map((member) => {
    const place = offices[member.email?.split("@")[0]] ?? {};
    return {
      id: member.slug,
      fname: member.name[lang].first,
      lname: member.name[lang].last,
      rank: member.rank?.[lang] ?? "",
      roles: member.roles.map((role) => role[lang]),
      tel: member.phone ?? "",
      email: member.email ?? "",
      imgUrl: member.photo,
      building: place.building ?? null,
      office: place.office ?? null,
    };
  });
};
