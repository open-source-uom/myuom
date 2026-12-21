import esn from "../clubs/esn.png";
import financeClub from "../clubs/finance-club.jpg";
import opensource from "../clubs/opensource.jpg";
import tedx from "../clubs/tedx.jpg";

// Logos uom.gr doesn't have for some clubs, mostly the ones whose link on
// uom.gr/foithtika goes to their own site. By that link. When uom.gr has a
// logo for the club, it wins over these.
export default {
  "https://opensource.uom.gr/": { logo: opensource },
  "https://www.tedxuniversityofmacedonia.com/el/": { logo: tedx },
  "http://uom.esngreece.gr/": { logo: esn },
  "https://www.uom.gr/finance-club-uom": { logo: financeClub },
};
