# Third-party notices

ZipMelt for Android includes the following software. The full licence texts are in the `licenses` folder.

## HatchZip

In-place extraction engine, shipped as `libhatchzip.so`.
Copyright (c) 2026 Yash Bavadiya. https://github.com/xevrion/hatchzip
Licensed under the MIT licence or the Apache License 2.0, at your option.
Its RAR support includes UnRAR under the UnRAR licence.
Licence texts: `licenses/hatchzip/LICENSE-MIT`, `LICENSE-APACHE`, `LICENSE-UNRAR`.

## 7-Zip 26.06

The `7zz` program by Igor Pavlov, shipped as `lib7zz.so` and run as a separate program. Built from the unmodified source package `7z2606-src.tar.xz` (sha256 a4e374c8f864f51df48c2cfd0e1413ec3b2ea030deae852d6a655402ebb61ac4) with the Android NDK.
https://www.7-zip.org — the source code is available there.
Licence: GNU LGPL 2.1 or later for most of the code, BSD 3-clause and BSD 2-clause for some parts, and the unRAR licence restriction for the RAR decoder (the RAR code may not be used to re-create the RAR compression algorithm).
Licence texts: `licenses/7-zip/License.txt`, `copying.txt`, `unRarLicense.txt`, build notes in `README.md`.

## UnRAR 7.3.2

Built from the official, unmodified UnRAR source (unrarsrc 7.3.2) from https://www.rarlab.com.
Licence: UnRAR licence. Licence text: `licenses/unrar/LICENSE`.
