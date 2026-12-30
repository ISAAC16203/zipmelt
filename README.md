<div align="center">

# ZipMelt

### Unzip big files on a nearly full phone.

ZipMelt deletes the archive **while** it extracts, so you only need room for the files.

**[⬇ Download ZipMelt.apk](https://github.com/ISAAC16203/zipmelt/releases/latest/download/ZipMelt.apk)** · Android 7.0+ · free

[![ZipMelt website](https://img.shields.io/badge/Website-isaac16203.github.io%2Fzipmelt-F0997B?logo=googlechrome&logoColor=white)](https://isaac16203.github.io/zipmelt/) [![Support ZipMelt on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20ZipMelt-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/isaac5353)

<img src="docs/promo.gif" alt="ZipMelt in 20 seconds: a normal unzip needs room for both, ZipMelt shrinks the archive as files come out" width="720">

</div>

| Normal unzip | ZipMelt (Save space) |
|---|---|
| 20 GB game download → 22 GB game: **needs 42 GB free** ❌ | Same download: **needs a little over 22 GB** ✅ |

**Open with ZipMelt:** tap an archive in any file manager and pick ZipMelt. It extracts next to the archive by default.

**Copy, cut and paste:** move files and folders right in ZipMelt, also to a memory card. In **Browse**, tap the three dots next to a file.

Made for PC-games-on-Android players (Winlator, GameHub and similar), where games come as big ZIP, 7z or RAR downloads.

## See it in the app

Real screen recordings, no editing tricks.

<table>
<tr>
<td align="center" width="50%"><b>Extract and save space</b><br><img src="docs/app_extract.gif" alt="Extracting with Save space: the archive is erased as files come out" width="320"></td>
<td align="center" width="50%"><b>Stop any time, continue later</b><br><img src="docs/app_stop_anytime.gif" alt="Stopping an extraction and continuing where it left off" width="320"></td>
</tr>
<tr>
<td align="center"><b>Make archives (ZIP / 7z, password)</b><br><img src="docs/app_make_archive.gif" alt="Creating a 7z archive with a password" width="320"></td>
<td align="center"><b>Browse files, see sizes</b><br><img src="docs/app_file_menu.gif" alt="File menu with information about files and folders" width="320"></td>
</tr>
</table>

▶ **Videos:** [full app tour, 2½ min (MP4)](docs/app_tour.mp4) · [20-second promo (MP4)](docs/ZipMelt_promo.mp4)

## Install

1. Download **[ZipMelt.apk](https://github.com/ISAAC16203/zipmelt/releases/latest/download/ZipMelt.apk)** on your phone.
2. Open it and allow installing from your browser or file manager (Android asks once).
3. Play Protect may warn because it isn't from the Play Store. That's normal for GitHub apps.

<details>
<summary><b>What to expect for each format</b></summary>

| Archive | Save space |
|---|---|
| ZIP, tar, .tar.gz / .tar.bz2 / .tar.xz / .tar.zst | Shrinks file by file. Extra space needed: about the size of the largest single file. |
| 7z | Shrinks one compressed block at a time. A 7z made with 7-Zip's default "solid" setting is a single block, so it can't shrink until the end and needs room for both. |
| Split archives (.7z.001, .part1.rar, .zip + .z01) | Each part is deleted as soon as it's finished. |

Before it starts, ZipMelt checks whether the extraction will fit and tells you which mode fits. It always keeps 200 MB free. If the app is stopped or the phone restarts, you can continue where it left off. Want to keep the original? Choose **Keep archive**.

</details>

<details>
<summary><b>More features</b></summary>

- Opens CAB, ISO, WIM, DMG, VHD and other disk images, LZH, ARJ, cpio, .deb, RPM, ZIPX and more through 7-Zip
- Password-protected archives
- Create archives (optionally erasing the originals)
- Finds the archives on your phone and shows how full your storage is

</details>

## Feedback

Found a bug or an archive that doesn't work? [Open an issue](https://github.com/ISAAC16203/zipmelt/issues) with the archive type, its size and your phone's free space.

## Support ZipMelt

ZipMelt is free. If it saved you some space, you can buy me a coffee on **[Ko-fi](https://ko-fi.com/isaac5353)**. It helps me keep improving it.

## Credits and licences

ZipMelt's in-place extraction is the [HatchZip](https://github.com/xevrion/hatchzip) engine by Yash Bavadiya (MIT or Apache-2.0). It also includes [7-Zip](https://www.7-zip.org) 26.06 by Igor Pavlov (GNU LGPL 2.1+, with the unRAR restriction; source at 7-zip.org) and [UnRAR](https://www.rarlab.com) 7.3.2 (UnRAR licence). See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the [licenses](licenses) folder.
