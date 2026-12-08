# Personal-Website

Grant Van Gerpen's research website. It's plain HTML and CSS plus two small scripts (the precess-or-wobble toy and the movie player), with no build step and no framework. It's hosted free on GitHub Pages.

## What's in here

| File | What it is |
|---|---|
| `index.html` | All the words on the page, grouped by section |
| `style.css` | Colors, fonts and layout |
| `cv.pdf` | The CV the site links to |
| `images/` | Masthead image (a wide version, and a tall one for phones), headshot and research figures (WebP plus a JPG or PNG fallback, and a larger WebP that opens when a figure is clicked), the ray-tracer schematic (SVG), link-preview image, home-screen icon |
| `media/` | Research movies (H.264 MP4, a few MB each) and their poster frames |
| `posters/` | Conference posters as PDFs, linked from Talks and Posters |
| `wobble.js` | The interactive precess-or-wobble toy in the M87* section. Its settings (period, amplitude, wobble strength) are constants near the top |
| `favicon.svg` | Browser tab icon |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |
| `_archive/` | Earlier versions of the site. Listed in `.gitignore`, so it never gets published |
| `tools/` | Local helper scripts, such as `render_hero.py`, which drew the masthead image. Also listed in `.gitignore` |

## Preview on your Mac

Open `index.html` in a browser. For a more exact preview, run a local server:

```bash
cd ~/Desktop/Personal-Website && python3 -m http.server 8000
```

Then go to http://localhost:8000. macOS may ask whether Python can read your Desktop folder. Allow it, or skip the server and open the file directly.

## Common edits

- **Words:** edit `index.html`. Each section starts with a comment naming it, such as `About` or `Publications`.
- **CV:** replace `cv.pdf` with the new export. Keep the file name.
- **When a paper is submitted:** in the Publications list in `index.html`, change its "In preparation for ..." text to "Submitted to ...", and its "Expected ..." date to the month you submitted it. Also update the sentence about the paper at the end of its research section.
- **When a paper is on arXiv:** add a link such as `<a href="https://arxiv.org/abs/XXXX.XXXXX">arXiv:XXXX.XXXXX</a>` to its status line under Publications, and change an "Expected ..." date to the posting date. Also update the sentence about the paper at the end of its research section.
- **Ray-tracer schematic:** it's drawn by `tools/make_raytracer_svg.py`. Edit the script, then run `python3 tools/make_raytracer_svg.py .` from this folder; it rewrites `images/raytracer.svg` and the copy inside `index.html`.
- **Masthead image:** replace `images/hero-wide-*` (5:2, three widths) and `images/hero-tall-*` (4:5, shown on phones, two widths), and `images/og-image.jpg` (1200 × 630, the link preview). Then update the caption under it and the alt text in `index.html`. The current image is the Figure 1 snapshot of the M87 paper (MAD run, t = 227,500 r_g/c), drawn by `tools/render_hero.py`; the commands are at the top of that script.
- **Profile card:** on wide screens it sits inside the top image at the top left, and the content below is one centered column; on phones it overlaps the image's bottom edge. The `.masthead-inner` and `.profile` rules in `style.css` set its position, and `--masthead-height` sets the image's height. On wide screens, the `max-width` of `.masthead-inner` sets how close the card and the section menu come to the sides. The previous layout, with the card in a left column, is in `_archive/v4-card-left-column/`.
- **Research figures:** each research figure in `index.html` is a `<figure>` whose image links to a larger version. Point the image and the link at the new files, and update the caption and alt text. Two come from the M87 paper: the 3D renders (`images/disk-renders-*`) are a web version of its Figure 8, and the results plot (`images/pa-timeseries-*`) of its Figure 4. `tools/make_disk_renders.py` and `tools/make_pa_figure.py` draw them from the paper repo's data; run them from this folder.
- **Movies:** the time-dilation section has two, in `media/`, at 960 × 540. Only the one most in view plays, muted and on a loop (the small script at the bottom of `index.html`). To swap one, compress the new file and make its poster frame under the same names, keeping each movie under about 10 MB. Movie A plays at 40% of its original speed: `setpts=2.5*PTS` slows it, and `-r 24` (the original 60 frames per second divided by 2.5) keeps every frame. Leave both out to keep the original speed:
  ```bash
  ffmpeg -i NEW.mp4 -vf "setpts=2.5*PTS,scale=960:-2" -r 24 -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -an media/time-dilation-bhl.mp4
  ffmpeg -ss 30 -i media/time-dilation-bhl.mp4 -frames:v 1 -q:v 3 media/time-dilation-bhl-poster.jpg
  ```
- **Talks, posters and honors:** add a row to the matching list in `index.html`. Each row is the venue or honor, then the date in a `<span class="when">`. To share a poster, put its PDF in `posters/` and link the entry's title to it. If it has a DOI, add it as a row under the venue. The KITP poster does both. The Software and Computing section has a short entry for each code you've built (a name, a tag, then a description), followed by rows for machines, languages and tools.
- **Section menu:** the white pill at the top right of the image (across its top on phones), in `<nav class="site-nav">`. Each link points to a section's `id`, so a new section needs an `id` and a link there; keep it to about five links so it fits on a phone.
- **Search and link previews:** the `<head>` of `index.html` has the link-preview tags and a short block for search engines (name, Georgia Tech, ORCID, LinkedIn). When your GitHub has public code, add `"https://github.com/gvangerpen"` to its `sameAs` list and put the GitHub link back in the profile card (it's in `_archive/v4-card-left-column/index.html`). Update them if those details change, or if the site moves to a custom domain.
- **Headshot:** replace `images/headshot.webp` and `images/headshot.jpg` with a square crop, 450 × 450 pixels.

## Publish an update

The site is the public GitHub repo [gvangerpen/gvangerpen.github.io](https://github.com/gvangerpen/gvangerpen.github.io). GitHub Pages serves its `main` branch at https://gvangerpen.github.io. After an edit, run:

```bash
cd ~/Desktop/Personal-Website
git add -A
git commit -m "Describe the change"
git push
```

The live site updates about a minute later. If your browser still shows the old version, reload the page or open it in a private window.

Everything in this folder is public except what `.gitignore` lists, and so is every earlier version. Deleting a file later doesn't remove it from the repo's history, so look over a file before you commit it, especially a new `cv.pdf`. Private to-dos for the site are in `TODO.md`, which `.gitignore` keeps on this Mac.

## On another computer

Install the GitHub command-line tool and sign in (choose GitHub.com and HTTPS). Then tell git who you are and download the repo:

```bash
brew install gh
gh auth login
git config --global user.name "Grant Van Gerpen"
git config --global user.email "251513900+gvangerpen@users.noreply.github.com"
gh repo clone gvangerpen/gvangerpen.github.io
```

The `_archive/` and `tools/` folders and `TODO.md` stay on this Mac.
