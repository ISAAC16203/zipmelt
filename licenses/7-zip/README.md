# 7-Zip

`android/app/src/main/jniLibs/<abi>/lib7zz.so` is the `7zz` program from
7-Zip 26.06 (https://www.7-zip.org, Igor Pavlov), built from the unmodified
source package `7z2606-src.tar.xz`
(sha256 a4e374c8f864f51df48c2cfd0e1413ec3b2ea030deae852d6a655402ebb61ac4)
with `native/7zip/build.sh` and the Android NDK.

ZipMelt runs it as a separate program to open CAB, ISO, ARJ, LZH, WIM, DMG,
VHD and other disk images, cpio, ar/.deb, RPM, XAR, CHM, .Z, .lzma, .zst,
ZIPX and split .z01 ZIPs.

Licence: GNU LGPL 2.1 or later for most of the code, BSD 3-clause and BSD
2-clause for some parts, and the unRAR licence restriction for the RAR
decoder (the RAR code may not be used to re-create the RAR compression
algorithm). See `License.txt`. The source is available from 7-zip.org.
