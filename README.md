<!-- Improved compatibility of back to top link: See: https://github.com/othneildrew/Best-README-Template/pull/73 -->

<a name="readme-top"></a>

<!--
*** Thanks for checking out the Best-README-Template. If you have a suggestion
*** that would make this better, please fork the repo and create a pull request
*** or simply open an issue with the tag "enhancement".
*** Don't forget to give the project a star!
*** Thanks again! Now go create something AMAZING! :D
-->

<!-- PROJECT SHIELDS -->
<!--
*** I'm using markdown "reference style" links for readability.
*** Reference links are enclosed in brackets [ ] instead of parentheses ( ).
*** See the bottom of this document for the declaration of the reference variables
*** for contributors-url, forks-url, etc. This is an optional, concise syntax you may use.
*** https://www.markdownguide.org/basic-syntax/#reference-style-links
-->

[![Forks][forks-shield]](https://github.com/Open-Source-UoM/MyUoM/fork)
[![Stargazers][stars-shield]](https://github.com/Open-Source-UoM/MyUoM/stargazers)
[![Issues][issues-shield]](https://github.com/Open-Source-UoM/MyUoM/issues)
[![MIT License][license-shield]](https://github.com/Open-Source-UoM/MyUoM/blob/main/LICENSE)
[![LinkedIn][linkedin-shield]](https://www.linkedin.com/company/80766091)

<!-- PROJECT LOGO -->
<br />
<div align="center">
    <img src="src/assets/myUOMLogo.png" alt="Logo" width="80" height="80">
  <h3 align="center">myUoM</h3>

  <p align="center">
    The official University of Macedonia Student application
    <br />
    <a href="https://github.com/Open-Source-UoM/MyUoM"><strong>Explore the docs »</strong></a>
    <br />
    <br />
    <a href="https://my.uom.gr/">View the Project</a>
    ·
    <a href="https://github.com/Open-Source-UoM/MyUoM/issues/new">Report Bug</a>
    ·
    <a href="github.com/Open-Source-UoM/MyUoM/issues/82">Request Feature</a>
  </p>
</div>

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#built-with">Built With</a></li>
      </ul>
    </li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
  </ol>
</details>

<!-- ABOUT THE PROJECT -->

## About The Project

The myUoM app is a project of the Open Software Team of Applied Informatics, University of Macedonia (https://opensource.uom.gr).
It was designed to facilitate students' daily interactions with the university.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

- [![React][react.js]][react-url]

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Data from uom.gr

The restaurant menu, academic staff, secretariats, schedules, announcements, graduation, clubs & the library's notices come straight from uom.gr, nobody types them in.
`npm run scrape` reads them and writes plain JSON (and copies of the schedule PDFs). The `Update uom.gr data` workflow publishes them on the `gh-pages` branch, which GitHub Pages serves at https://open-source-uom.github.io/myuom/api/, and the app fetches them from there, so they update without deploying the app:

| File | What's in it | Read from |
| --- | --- | --- |
| `api/restaurant.json` | menu of the week (dishes in Greek & English), opening hours | the weekly menu PDF of Student Care |
| `api/staff.json` | academic, lab & special teaching staff (ΕΔΙΠ, ΕΕΠ) per department, names in Greek & English | each department's staff pages |
| `api/schedules.json` | newest course & exam schedules per department | each department's schedule pages |
| `api/news.json` | each department's 10 newest posts, with their text & files | each department's home page & the posts |
| `api/secretariats.json` | each secretariat's hours, phones & email, as written on its page | each department's secretariat page |
| `api/graduation.json` | each department's newest posts about graduation, or its page about it | each department's graduation page |
| `api/library.json` | the library's notices about its opening hours | the news on lib.uom.gr |
| `api/clubs.json` | student clubs & teams, what they do (Greek & English) & how to reach them | the Δικτυώσου list on uom.gr/foithtika & each club's page |

The workflow runs once a day and only pushes to `gh-pages` when something changed (Pages has to be turned on once in the repo settings: deploy from the `gh-pages` branch).
uom.gr blocks clients that ask for too much in a few minutes, so a run asks only for what's due (`scripts/uom/due.js`): the menu & news every day, and schedules, graduation, secretariats, clubs & staff every week. It waits 8 seconds between requests (`UOM_DELAY_MS`), asks for 25 things at most (`UOM_MAX_REQUESTS`, the daily things first, whatever is left waits for the next day), reads a post's text only once and stops the moment it's blocked, keeping the last data it had. After a block it leaves uom.gr alone for 12 hours (`UOM_BACKOFF_HOURS`, remembered in `api/state.json`), since asking again only keeps the block going; `--now`, or "now" when running the workflow by hand, tries anyway.
To work on it locally, `npm run scrape` writes to `public/api` (or wherever `UOM_OUT` says), and `VITE_UOM_API=/api` in `.env.local` makes `npm run dev` read that instead of GitHub Pages.
To refresh specific departments by hand: `npm run scrape -- staff schedules --dep=dai,eco`.
Files attached to posts aren't copied, they're linked on uom.gr.

`npm test` runs every reader on pages & a menu PDF saved from uom.gr (`scripts/uom/test/fixtures`) and checks what comes out, without going online. When uom.gr changes a page and a reader stops making sense of it, save the new page over the old one, see which test fails and fix the reader.

The dishes are put in English with the [`translate`](https://www.npmjs.com/package/translate) package (Google by default, `TRANSLATE_ENGINE` & `TRANSLATE_KEY` for DeepL, Libre or Yandex). Only new dishes get sent, and the ones it gets wrong are fixed by hand in `scripts/uom/menu-en-fixes.js`.

Some things aren't on uom.gr in a form we can read, so they're still kept by hand: the days the restaurant is closed (`src/assets/data/RestaurantSchedule.js`), staff offices (`src/assets/data/professors/offices.js`) and the logos & descriptions of clubs uom.gr has none for (`src/assets/data/StudentClubs.js`).

#### Running the update

uom.gr's firewall turns GitHub's own machines away from the very first request (tried twice on a fork), so the workflow runs on a self-hosted runner instead: any machine that's always on, on a connection uom.gr lets through. A club or university server, a Raspberry Pi, a PC at home. Not a cloud server, those get turned away the same way.

1. The machine needs git 2.42 or newer, bash (Git for Windows comes with it) and about 1 GB of disk. Node is set up by the workflow itself, and the workflow keeps `node_modules` & its `gh-pages` checkout between runs, reinstalling only when `package-lock.json` changes, so a run writes very little (fine for a Pi's SD card).
2. Settings > Actions > Runners > New self-hosted runner (needs admin on the repo) and run the commands GitHub shows there. When `config` asks for labels add `uom-scraper`, it's the label the workflow asks for. Then install it as a service so it starts with the machine (`sudo ./svc.sh install` & `sudo ./svc.sh start` on Linux, `--runasservice` when configuring on Windows).
3. Run `Update uom.gr data` once by hand from the Actions tab to check it, the daily runs take it from there.

The repo is public, so the runner must never run code from someone else's pull request:

- Settings > Actions > General > Approval for running fork pull request workflows: "Require approval for all external contributors".
- Only this workflow asks for `uom-scraper`. Look at any PR that touches `.github/workflows` before approving its run.
- Run the runner as a plain user, not admin or root, ideally on a machine that's only for this.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- CONTRIBUTING -->

## Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

If you have a suggestion that would make this better, please fork the repo and create a pull request. You can also simply open an issue with the tag "enhancement".
Don't forget to give the project a star! Thanks again!

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- LICENSE -->

## License

Distributed under the MIT License. See [`LICENSE`](https://github.com/Open-Source-UoM/MyUoM/blob/main/LICENSE) for more information.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- CONTACT -->

## Contact

Open Source UoM - [@opensource_uom](https://twitter.com/opensource_uom) - linux-team@uom.edu.gr - https://opensource.uom.gr/

Project Link: [https://github.com/Open-Source-UoM/MyUoM](https://github.com/Open-Source-UoM/MyUoM)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Thanks to all the Contributors ❤️

<img src="https://contrib.rocks/image?repo=Open-Source-UoM/MyUoM" />

<!-- MARKDOWN LINKS & IMAGES -->
<!-- https://www.markdownguide.org/basic-syntax/#reference-style-links -->
[contributors-shield]: https://img.shields.io/gitlab/contributors/opensourceuom/myUoM?style=for-the-badge
[forks-shield]: https://img.shields.io/gitlab/forks/opensourceuom/myUoM?style=for-the-badge
[stars-shield]: https://img.shields.io/gitlab/stars/opensourceuom/myUoM?style=for-the-badge
[issues-shield]: https://img.shields.io/gitlab/issues/open/opensourceuom/myUoM?style=for-the-badge
[license-shield]: https://img.shields.io/gitlab/license/opensourceuom/myUoM?style=for-the-badge
[linkedin-shield]: https://img.shields.io/badge/-LinkedIn-black.svg?style=for-the-badge&logo=linkedin&colorB=555
[react.js]: https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[react-url]: https://reactjs.org/
