# Source Site Photos

A Codex skill for choosing real photographs for websites. Compare the same photo behind a headline on desktop and mobile, adjust the crop and keep the photographer and source link with your selection.

## Photo comparisons

I recreated Instagram’s feed in **Dayframe** and YouTube’s video grid in **ViewTube**. **VibePlay** is my game hub.

<p align="center">
  <a href="docs/screenshots/dayframe-mobile.webp"><img src="docs/screenshots/dayframe-mobile.webp" width="31%" alt="Dayframe phone feed with a rowboat on Lago di Braies"></a>&nbsp;
  <a href="docs/screenshots/viewtube-mobile.webp"><img src="docs/screenshots/viewtube-mobile.webp" width="31%" alt="ViewTube phone feed with a mountain behind the title Altitude"></a>&nbsp;
  <a href="docs/screenshots/vibeplay-mobile.webp"><img src="docs/screenshots/vibeplay-mobile.webp" width="31%" alt="VibePlay phone cover with a biplane between the Cloud Courier title and Play now button"></a>
</p>

Dayframe keeps the caption off the lake. ViewTube sets the title against a dark ridge. VibePlay uses the open sky above the plane for the game title and the space below for the Play button.

[Desktop views](docs/comparison.md) · [VibePlay redesign](docs/comparison.md#vibeplay) · [Credits](docs/credits.md)

## Install in Codex

Ask Codex to install the [skill folder](skills/source-site-photos) from GitHub.

```text
Use $skill-installer to install https://github.com/Iknowitsimpossible/source-site-photos/tree/main/skills/source-site-photos
```

In your next turn, type `$source-site-photos` to select the skill. For a manual installation, extract `source-site-photos.zip` from [Releases](https://github.com/Iknowitsimpossible/source-site-photos/releases) into `~/.agents/skills/`. Keep the folder intact so the script can find its HTML template.

## Try it

```text
Use $source-site-photos to find six real photos for a café homepage.
Compare them with the headline “Sunday coffee” on desktop and phone.
Show me the best two crops and their source pages before editing the site.
```

The skill starts with approved project photos. It can also search online when network access is available. It checks the subject, framing, consistency and usage rights before choosing a photo. If no image fits, it flags the missing shot instead of generating a replacement.

## Compare photos without Codex

The optional tool needs **Node.js 22 or newer**. It uses built-in modules. From a checkout of this repository, run the following command to search the WordPress Photo Directory without an API key.

```bash
node skills/source-site-photos/scripts/shortlist.mjs "latte" --out work/latte --headline "Sunday coffee"
```

Open `work/latte/index.html`. Click a photo to adjust its focal point. Switch between **Desktop**, **Phone** and **Original** to check the framing. Choose **Pick** on your favorites and **Save picks** to export `photo-picks.json` with the source details and CSS positions.

The output folder must be new or empty. It contains the offline review page and `photos.json`. Keep both private, especially when reviewing unpublished photos. Online searches send your query to the selected provider. Use `--folder` for a local review without network access.

| Source | How to use it |
| --- | --- |
| Approved files | Pass `--folder path/to/photos` in place of the search term. The tool reads JPG, PNG, WebP and AVIF files. |
| [WordPress Photo Directory](https://wordpress.org/photos/license/) | The default online source offers CC0 photographs. |
| [Pexels](https://www.pexels.com/api/documentation/) | Add `--source pexels` and supply `PEXELS_API_KEY` through the environment. Keep the key out of code and chat. |
| [Unsplash](https://unsplash.com/license) | The skill can use browser search. The command-line tool has no Unsplash integration. |

Use `--wide 16:9 --phone 4:5` to set crop ratios or `--count 8` to change the number of candidates. Review each source page and its terms before publishing. Use the full-resolution assets for the site and keep the previews for comparison.

## Development

Run the offline tests from the repository root.

```bash
node --test
```
