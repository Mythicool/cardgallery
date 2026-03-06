# Pulse Vault Gallery

A cinematic gallery site for local Pokemon and One Piece card sales.

## Update Data Through Spreadsheet

Option A (local CSV):
1. Open `data/cards.csv` in Excel or Google Sheets.
2. Add/edit rows. Keep headers unchanged.
3. Save/export as CSV to the same path (`data/cards.csv`).
4. Refresh the site.

Option B (hosted Google Sheet CSV, no redeploy needed for data updates):
1. Publish your Google Sheet tab as CSV.
2. Put the published CSV URL in `data/source.json` under `csv_url`.
3. Keep `data/cards.csv` as fallback if remote CSV is unavailable.

Required columns:
`id,name,franchise,set,card_number,rarity,condition,price,status,location,image_url,note`

Allowed values:
- `franchise`: `pokemon` or `one-piece`
- `status`: `available`, `reserved`, `sold`

## Local Preview

Open `index.html` with a local server (recommended):

```powershell
python -m http.server 8080
```

Then visit `http://localhost:8080`.

## Netlify Deploy

```powershell
npx netlify status
npx netlify init
npx netlify deploy --prod
```

The site publishes from the project root (`.`) as configured in `netlify.toml`.

