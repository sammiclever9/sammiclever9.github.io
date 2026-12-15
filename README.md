# Samuel Bediako’s data portfolio

The portfolio runs on GitHub Pages at [sammiclever9.github.io](https://sammiclever9.github.io/). It uses HTML, CSS, and JavaScript with no package installation or build step.

## Update the profile or add a project

1. Open the [portfolio editor](https://sammiclever9.github.io/edit.html).
2. Edit the profile, choose a photo, or select **Add project**. The editor saves your draft in the current browser. **Preview draft** opens the portfolio with those local changes.
3. Select **Copy JSON**. Open the [GitHub content editor](https://github.com/sammiclever9/sammiclever9.github.io/edit/main/portfolio.json), replace the contents with your copy, and commit to `main`.
4. Open the live site after the Pages deployment finishes. The published site reads `portfolio.json` and updates its filters, project list, and inquiry topics from that file.

You can also edit `portfolio.json` directly in GitHub. The photo field accepts a compatible image path and the browser editor can embed a resized WebP in the JSON. The results slideshow includes every project in the order listed, using the key finding when there is no chart. Hover to pause the rotation, or use the Pause and navigation buttons on a touch screen.

## Public contact

Use the email and phone number you want visible on the public website. A configured email opens a draft in the visitor’s email app. A configured phone number adds a click-to-call link. Visitors can also copy a project inquiry and use the LinkedIn link. The site does not store or send form submissions.

## Preview locally

```sh
python -m http.server 8000
```

Open `http://localhost:8000` for the portfolio or `http://localhost:8000/edit.html` for the editor. Run the command from the repository root so JavaScript can load the content file.

Dashboard images come from the linked project releases. The self-hosted Manrope font is distributed under the [SIL Open Font License](assets/manrope-OFL.txt).
