// Writes public/third-party-licenses.txt: the license notices for third-party
// code and fonts that the site sends to browsers. MIT, Apache-2.0 and the SIL
// Open Font License ask that these notices go with every copy, and the minified
// build strips them, so the site serves them from this file instead.
// Usage: npm run licenses (rerun after upgrading next, tailwindcss or the fonts).
//
// PACKAGES lists what the browser bundle contains, found by building with
// productionBrowserSourceMaps and collecting the node_modules paths in the
// maps. Server-only packages (Supabase, sharp) are left out: they never reach
// the browser. Recorded voice audio is not covered here.
//
// Next.js also serves a prebuilt legacy polyfill bundle to every page through a
// <script noModule> tag (next/dist/build/polyfills/polyfill-nomodule.js). Its
// source maps do not list what it contains, so POLYFILLS names the libraries
// found inside it by their banners and error strings. Their packages are not
// installed, so their license texts are kept in scripts/third-party-licenses.
// Check that file again after upgrading next.

import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const nodeModules = join(root, "node_modules");
const vendoredLicenses = join(root, "scripts", "third-party-licenses");
const output = join(root, "public", "third-party-licenses.txt");

function readText(path) {
  return readFileSync(path, "utf8").replace(/\r\n/g, "\n").trim();
}

function packageVersion(dir) {
  return JSON.parse(readFileSync(join(nodeModules, dir, "package.json"), "utf8")).version;
}

const nextVersion = packageVersion("next");
const bundledWithNext = `bundled with Next.js ${nextVersion}`;

// name: shown in the file. dir: under node_modules. license: path of the
// license text under node_modules. version: from dir's package.json unless given.
const PACKAGES = [
  { name: "Next.js", dir: "next", license: "next/license.md", url: "https://github.com/vercel/next.js" },
  {
    name: "React",
    license: "next/dist/compiled/react/LICENSE",
    version: bundledWithNext,
    url: "https://github.com/facebook/react",
  },
  {
    name: "React DOM",
    license: "next/dist/compiled/react-dom/LICENSE",
    version: bundledWithNext,
    url: "https://github.com/facebook/react",
  },
  {
    name: "react-server-dom-turbopack",
    license: "next/dist/compiled/react-server-dom-turbopack/LICENSE",
    version: bundledWithNext,
    url: "https://github.com/facebook/react",
  },
  {
    name: "scheduler",
    license: "next/dist/compiled/scheduler/LICENSE",
    version: bundledWithNext,
    url: "https://github.com/facebook/react",
  },
  {
    name: "process (browser shim)",
    license: "next/dist/compiled/process/LICENSE",
    version: bundledWithNext,
    url: "https://github.com/defunctzombie/node-process",
  },
  { name: "@swc/helpers", dir: "@swc/helpers", license: "@swc/helpers/LICENSE", url: "https://github.com/swc-project/swc" },
  {
    name: "Tailwind CSS (base styles)",
    dir: "tailwindcss",
    license: "tailwindcss/LICENSE",
    url: "https://github.com/tailwindlabs/tailwindcss",
  },
];

// Inside Next.js's polyfill-nomodule.js. license: file under scripts/third-party-licenses.
const POLYFILLS = [
  {
    name: "core-js",
    version: `3.38.1, ${bundledWithNext}`,
    license: "core-js-LICENSE.txt",
    url: "https://github.com/zloirock/core-js",
  },
  {
    name: "whatwg-fetch",
    version: bundledWithNext,
    license: "whatwg-fetch-LICENSE.txt",
    url: "https://github.com/JakeChampion/fetch",
  },
  {
    name: "object-assign",
    version: bundledWithNext,
    license: "object-assign-LICENSE.txt",
    url: "https://github.com/sindresorhus/object-assign",
  },
];

// Served from /_next/static/media through next/font (app/layout.tsx).
const FONTS = [
  { name: "Andika", license: "andika-OFL.txt", url: "https://github.com/silnrsi/font-andika" },
  {
    name: "Zen Kaku Gothic Antique",
    license: "zen-kaku-gothic-antique-OFL.txt",
    url: "https://github.com/googlefonts/zen-kakugothic",
  },
  { name: "Geist Mono", license: "geist-mono-OFL.txt", url: "https://github.com/vercel/geist-font" },
];

const rule = "=".repeat(78);
const sections = [];

for (const pkg of PACKAGES) {
  const version = pkg.version ?? packageVersion(pkg.dir);
  sections.push(
    [rule, `${pkg.name} (${version})`, pkg.url, rule, "", readText(join(nodeModules, pkg.license))].join("\n")
  );
}

for (const pkg of POLYFILLS) {
  sections.push(
    [rule, `${pkg.name} (${pkg.version})`, pkg.url, rule, "", readText(join(vendoredLicenses, pkg.license))].join("\n")
  );
}

for (const font of FONTS) {
  sections.push(
    [rule, `${font.name} (font)`, font.url, rule, "", readText(join(vendoredLicenses, font.license))].join("\n")
  );
}

const header = [
  "ATLAS: third-party software notices",
  "",
  "This site sends the following open-source software and fonts to your",
  "browser. Their licenses and copyright notices are reproduced below.",
  "This file is generated by scripts/generate-third-party-licenses.mjs.",
].join("\n");

writeFileSync(output, `${header}\n\n${sections.join("\n\n\n")}\n`);
console.log(`Wrote ${output} (${PACKAGES.length + POLYFILLS.length} packages, ${FONTS.length} fonts)`);
