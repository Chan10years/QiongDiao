# Island UI Fonts

Downloaded on 2026-09-28. Both families are distributed under SIL OFL 1.1;
the original copyright notices and licenses are included in each directory.

| Family               | Use                                               | Official source                                          |
| -------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| Douyin Sans Bold     | Page titles, section titles, primary actions      | https://github.com/bytedance/fonts/tree/main/DouyinSans  |
| Noto Sans SC 400-700 | Body text, forms, numbers, dialogs, notifications | https://github.com/google/fonts/tree/main/ofl/notosanssc |

Douyin Sans is the unmodified upstream TTF. Noto Sans SC is the official Google
Fonts WOFF2 delivery, retaining its Unicode ranges and variable weight range.
All files are served locally; the browser only loads subsets needed by the
visible text. System sans-serif fonts cover any glyphs unavailable upstream.

To refresh from upstream, run `./scripts/sync-island-fonts.ps1` from PowerShell,
then review the downloaded licenses and rendered UI before committing.
The refresh script requires network access; builds and page views do not.
