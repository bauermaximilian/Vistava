// SPDX-License-Identifier: GPL-3.0-or-later

import { pack } from '7zip-min';
import { existsSync, rmSync } from "fs";

const linuxBinariesPath = "dist/linux-unpacked";

let extensionIdentifier = (process.env["npm_package_name"] ?? "").trim();
let extensionVersion = (process.env["npm_package_version"] ?? "").trim();
let outputPath = `../${extensionIdentifier}-linux-${extensionVersion}.zip`;

process.chdir(linuxBinariesPath);

if (existsSync(outputPath)) {
   console.info(`Found existing archive - overwriting...`);
   rmSync(outputPath);
} else {
   console.info(`Creating new archive...`);
}

await pack(".", outputPath);

console.info("Archive created successfully.");