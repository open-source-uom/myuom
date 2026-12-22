import debateClub from "../clubs/debate-club.png";
import esn from "../clubs/esn.png";
import financeClub from "../clubs/finance-club.jpg";
import ieeeSb from "../clubs/ieee-sb.png";
import legein from "../clubs/legein.jpg";
import opensource from "../clubs/opensource.jpg";
import syllogosFoititon from "../clubs/syllogos-foititon.png";
import tedx from "../clubs/tedx.jpg";

// What uom.gr doesn't have for some clubs, mostly the ones whose link on
// uom.gr/foithtika goes to their own site. By that link. When uom.gr has a
// logo or a description for the club, it wins over these.
export default {
  "https://opensource.uom.gr/": {
    logo: opensource,
    description: {
      el: ["Η OpenSourceUoM είναι μια ομάδα που στοχεύει στη διάδοση και την προώθηση του Ελεύθερου Λογισμικού."],
      en: ["OpenSourceUoM is a group that aims to publicise and promote Free Software."],
    },
    links: ["https://github.com/open-source-uom"],
  },
  "https://www.tedxuniversityofmacedonia.com/el/": { logo: tedx },
  "http://uom.esngreece.gr/": { logo: esn },
  "https://www.uom.gr/finance-club-uom": { logo: financeClub },
  "https://www.uom.gr/ieee-student-branch": { logo: ieeeSb },
  "https://www.uom.gr/rhtorikos-omilos-legein": { logo: legein },
  "https://www.uom.gr/uom-debate-club": { logo: debateClub },
  "https://www.uom.gr/syllogos-foithton-20669": { logo: syllogosFoititon },
};
