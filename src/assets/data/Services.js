import i18n from "../../i18n";
export const servicesData = [
    {
        tabName: i18n.t("offices"),
        index: 1,
        services: [
            {
                title: i18n.t("liaison_office"),
                url: "https://www.uom.gr/career-office",
                englishUrl: "https://www.uom.gr/en/career-office",
                imgUrl:
                    "https://www.uom.gr/assets/site/public/nodes/11869/13503-GrafeioDiasyndesis-2.jpg",
            },
            {
                title: i18n.t("internship_office"),
                url: "http://practice.uom.gr/",
                englishUrl: "http://practice.uom.gr/?q=en/node/82",
                imgUrl:
                    "https://www.uom.gr/assets/site/public/nodes/8621/7799-praktikiaskisikyriafoto-4.jpg",
            },
            {
                title: i18n.t("alumni_office"),
                url: "https://www.uom.gr/apofitoi",
                englishUrl: "https://www.uom.gr/en/alumni",
                imgUrl:
                    "https://www.uom.gr/assets/site/content/alumni/ALUMNI_LOGO_GR.PNG",
            },
            {
                title: i18n.t("erasmus_office"),
                url: "https://www.uom.gr/erasmus-office",
                englishUrl: "https://www.uom.gr/en/erasmus-office",
                imgUrl:
                    "https://www.uom.gr/assets/site/public/nodes/4228/2644-erasmus-header-2.jpg",
            },
            {
                title: i18n.t("physical_education_office"),
                url: "https://www.uom.gr/gym-office",
                englishUrl: "https://www.uom.gr/en/gym-office",
                imgUrl: "https://pbs.twimg.com/media/C5WlRPKWcAIJ90T.jpg",
            },
            {
                title: i18n.t("environmental_management_office"),
                url: "https://www.uom.gr/emas",
                englishUrl: "https://www.uom.gr/en/emas",
                imgUrl:
                    "https://1.bp.blogspot.com/-t4PMium6v6g/X2x6Sz0aAFI/AAAAAAAAD4A/bJNjlS_kYr4lXGQdQBAD4mMdmrWEJ0qjgCNcBGAsYHQ/s2048/Logo%2B%25CE%25A0%25CE%25B5%25CF%2581%25CE%25B9%25CE%25B2%25CE%25B1%25CE%25BB%25CE%25BB%25CE%25BF%25CE%25BD%25CF%2584%25CE%25B9%25CE%25BA%25CE%25AE%25CF%2582.png",
            },
        ],
    },
    {
        tabName: i18n.t("student_clubs"),
        index: 2,
        // Scraped from uom.gr (clubs.json), see ServicesPage
        isClubs: true,
        services: [],
    },
    {
        tabName: i18n.t("other_services"),
        index: 3,
        services: [
            {
                title: i18n.t("ethics_research_committee"),
                url: "https://www.uom.gr/ethics",
                englishUrl: "https://www.uom.gr/en/ethics",
                imgUrl: "https://www.uom.gr/assets/site/public/nodes/4013/10348-7.png",
            },
            {
                title: i18n.t("student_advocate"),
                url: "https://www.uom.gr/synhgoros-toy-foithth",
                imgUrl:
                    "https://foititisonline.gr/wp-content/uploads/2018/08/sinigoros-tou-foititi-3.jpg",
            },
            {
                title: i18n.t("gender_eq_committee"),
                url: "https://eif.uom.gr/",
                englishUrl: "https://www.uom.gr/en/eif",
                imgUrl:
                    "https://www.uom.gr/assets/site/public/nodes/8310/9033-EIFLOGO.jpg",
            },
            {
                title: i18n.t("student_consulting_support_center"),
                url: "https://www.uom.gr/student-support",
                englishUrl: "https://www.uom.gr/en/student-support",
                imgUrl: "https://www.uom.gr/site/images/logo.png",
            },
            {
                title: i18n.t("accessibility_unit"),
                url: "https://www.uom.gr/epitroph-isotimhs-prosbashs-atomon-me-anaphria-kai-atomon-me-eidikes-ekpaideytikes-anages",
                englishUrl: "https://www.uom.gr/en/committee-for-equal-access-of-persons-with-disabilities-and-persons-with-special-educational-needs",
                imgUrl:
                    "https://www.uom.gr/site/images/logo.png",
            },
            {
                title: i18n.t("uni_publications"),
                url: "https://www.uom.gr/uompress",
                englishUrl: "https://www.uom.gr/en/uompress",
                imgUrl: "https://www.uom.gr/site/images/logo.png",
            },
        ],
    },
];